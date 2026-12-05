import { useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Fuse from 'fuse.js';
import { Edit3, Eye, Layers, Plus, Search } from 'lucide-react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { api } from '../api';
import { RichTextEditor } from '../components/editor/RichTextEditor';
import { MediaStudioUploader } from '../components/media/MediaStudioUploader';
import {
  EmblaCardCarousel,
  SwiperLookbookGallery,
} from '../components/media/ProductCarousels';
import { SpotlightCard } from '../components/ui/magic';
import {
  Badge,
  Button,
  Input,
  ModalDialog,
  SelectField,
} from '../components/ui/primitives';
import { useAppPreferences } from '../context/AppPreferencesContext';
import {
  productCategoryLabel,
  productDescriptionHtml,
  productLabel,
  productSpecKeyLabel,
  t,
} from '../i18n';
import { formatUsd } from '../lib/utils';
import type { Product } from '../types';

const productSchema = z.object({
  sku: z.string().min(2, 'SKU required'),
  name: z.string().min(3, 'Product name required'),
  name_uz: z.string().optional(),
  category: z.enum(['knitwear', 'hosiery', 'workwear', 'home_textile', 'yarn', 'fabric']),
  default_material_type: z.string().min(2),
  gsm: z.coerce.number().min(80).max(800),
  moq: z.coerce.number().min(50),
  lead_time_days: z.coerce.number().min(3),
  estimated_material_unit_cost: z.coerce.number().positive(),
  target_export_price: z.coerce.number().positive(),
  rich_description: z.string().optional(),
});
type ProductFormValues = z.infer<typeof productSchema>;

export function ProductsScreen() {
  const queryClient = useQueryClient();
  const { lang } = useAppPreferences();

  const [search, setSearch] = useState('');
  const [inspectProduct, setInspectProduct] = useState<Product | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [studioGallery, setStudioGallery] = useState<string[]>([]);

  const productsQuery = useQuery({
    queryKey: ['products'],
    queryFn: api.getProducts,
  });

  const { register, control, handleSubmit, reset } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema) as any,
    defaultValues: {
      sku: 'NT-KNT-205',
      name: 'Organic French Terry Zip Sweatshirt',
      name_uz: 'Organik futer zamokli svitshot',
      category: 'knitwear',
      default_material_type: 'Combed Cotton French Terry 280gsm',
      gsm: 280,
      moq: 1200,
      lead_time_days: 18,
      estimated_material_unit_cost: 4.4,
      target_export_price: 6.85,
      rich_description:
        '<h3>GSP+ Export French Terry Zip Sweatshirt</h3><p>Pre-shrunk enzyme-washed diagonal French terry with YKK nickel-free zipper.</p>',
    },
  });

  const openNewProductModal = () => {
    setEditingProduct(null);
    setStudioGallery([]);
    reset({
      sku: `NT-NEW-${Math.floor(100 + Math.random() * 899)}`,
      name: 'Organic French Terry Sweatshirt',
      name_uz: 'Organik futer svitshot',
      category: 'knitwear',
      default_material_type: 'Combed French Terry 280gsm',
      gsm: 280,
      moq: 1200,
      lead_time_days: 17,
      estimated_material_unit_cost: 4.35,
      target_export_price: 6.9,
      rich_description:
        '<h3>Export Technical Specification</h3><ul><li>100% Combed Uzbek Ring-Spun Cotton</li><li>OEKO-TEX Standard 100 Class I certified dye house</li></ul>',
    });
    setShowEditor(true);
  };

  const openEditProductModal = (prod: Product) => {
    setEditingProduct(prod);
    setStudioGallery(prod.gallery || []);
    reset({
      sku: prod.sku || `SKU-${prod.id}`,
      name: prod.name,
      name_uz: prod.name_uz || '',
      category: (prod.category as any) || 'knitwear',
      default_material_type: prod.default_material_type || 'Combed Cotton',
      gsm: prod.gsm || 195,
      moq: prod.moq || 1000,
      lead_time_days: prod.lead_time_days || 16,
      estimated_material_unit_cost: Number(prod.estimated_material_unit_cost || 4.0),
      target_export_price: Number(prod.target_export_price || 5.2),
      rich_description: prod.rich_description || '',
    });
    setShowEditor(true);
  };

  const saveProductMutation = useMutation({
    mutationFn: (vals: ProductFormValues) => {
      const payload = {
        ...vals,
        gallery: studioGallery,
      };
      return editingProduct
        ? api.updateProduct(editingProduct.id, payload)
        : api.createProduct(payload);
    },
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast.success(
        editingProduct ? `Updated ${saved.name} studio catalog` : `Published new SKU ${saved.sku}`
      );
      setShowEditor(false);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const filteredProducts = useMemo(() => {
    const list = productsQuery.data || [];
    if (!search.trim()) return list;
    const fuse = new Fuse(list, {
      keys: ['sku', 'name', 'name_uz', 'category', 'default_material_type'],
      threshold: 0.34,
    });
    return fuse.search(search.trim()).map((r) => r.item);
  }, [productsQuery.data, search]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            {t(lang, 'navProducts')}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t(lang, 'productsSubtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t(lang, 'productsSearchPlaceholder')}
              className="pl-8"
            />
          </div>
          <Button variant="primary" onClick={openNewProductModal}>
            <Plus className="w-3.5 h-3.5" />
            {t(lang, 'newProductSku')}
          </Button>
        </div>
      </div>

      {/* Product Studio Grid */}
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {filteredProducts.map((prod) => (
          <SpotlightCard key={prod.id} className="flex flex-col justify-between gap-4 p-4">
            <div className="space-y-3">
              <EmblaCardCarousel images={prod.gallery || []} alt={prod.name} />

              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                  {prod.sku || `SKU-${prod.id}`}
                </span>
                <div className="flex items-center gap-1.5">
                  <Badge variant="indigo">{prod.gsm} GSM</Badge>
                  <Badge variant="default">{productCategoryLabel(lang, prod.category)}</Badge>
                </div>
              </div>

              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {productLabel(lang, prod.name, prod.name_uz)}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {prod.default_material_type} · MOQ {prod.moq?.toLocaleString() || 1000} {t(lang, 'pcs')}
                </p>
              </div>

              {prod.rich_description && (
                <div
                  className="rich-html text-xs text-slate-600 dark:text-slate-400 line-clamp-3"
                  dangerouslySetInnerHTML={{
                    __html: productDescriptionHtml(lang, prod.sku, prod.rich_description),
                  }}
                />
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <div>
                <div className="text-[10px] uppercase text-slate-400">{t(lang, 'targetFobPrice')}</div>
                <div className="font-mono text-base font-extrabold text-emerald-600 dark:text-emerald-400">
                  {formatUsd(prod.target_export_price)}
                  <span className="text-xs font-normal text-slate-400">/{prod.unit}</span>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <Button variant="outline" size="sm" onClick={() => setInspectProduct(prod)}>
                  <Eye className="w-3.5 h-3.5" />
                  {t(lang, 'lookbook')}
                </Button>
                <Button variant="secondary" size="sm" onClick={() => openEditProductModal(prod)}>
                  <Edit3 className="w-3.5 h-3.5" />
                  {t(lang, 'studioBtn')}
                </Button>
              </div>
            </div>
          </SpotlightCard>
        ))}
      </div>

      {/* Swiper Lookbook & Tech-Pack Inspector Modal */}
      <ModalDialog
        open={Boolean(inspectProduct)}
        onOpenChange={(o) => !o && setInspectProduct(null)}
        title={
          inspectProduct
            ? productLabel(lang, inspectProduct.name, inspectProduct.name_uz)
            : t(lang, 'lookbook')
        }
        description={
          inspectProduct
            ? `${inspectProduct.sku} · ${inspectProduct.gsm} GSM · ${t(lang, 'leadTime')} ${inspectProduct.lead_time_days}${t(lang, 'daysShort')}`
            : ''
        }
        maxWidthClass="max-w-2xl"
      >
        {inspectProduct && (
          <div className="space-y-4 text-xs">
            <SwiperLookbookGallery
              images={inspectProduct.gallery || []}
              alt={inspectProduct.name}
            />

            {inspectProduct.specs && Object.keys(inspectProduct.specs).length > 0 && (
              <div className="grid sm:grid-cols-2 gap-2.5">
                {Object.entries(inspectProduct.specs).map(([k, v]) => (
                  <div
                    key={k}
                    className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800"
                  >
                    <div className="text-[10px] font-bold uppercase text-slate-400">
                      {productSpecKeyLabel(lang, k)}
                    </div>
                    <div className="font-medium text-slate-800 dark:text-slate-200 mt-0.5">{v}</div>
                  </div>
                ))}
              </div>
            )}

            {inspectProduct.rich_description && (
              <div
                className="rich-html rounded-xl border border-slate-200 p-4 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                dangerouslySetInnerHTML={{
                  __html: productDescriptionHtml(
                    lang,
                    inspectProduct.sku,
                    inspectProduct.rich_description
                  ),
                }}
              />
            )}

            <div className="flex justify-end gap-2">
              <Button
                variant="primary"
                onClick={() => {
                  const p = inspectProduct;
                  setInspectProduct(null);
                  openEditProductModal(p);
                }}
              >
                <Layers className="w-3.5 h-3.5" />
                {t(lang, 'editImagesTechPack')}
              </Button>
            </div>
          </div>
        )}
      </ModalDialog>

      {/* Product Studio Editor Modal (Uppy + React Image Crop + Tiptap + RHF/Zod) */}
      <ModalDialog
        open={showEditor}
        onOpenChange={setShowEditor}
        title={
          editingProduct
            ? `${t(lang, 'editStudioSku')}: ${editingProduct.sku}`
            : t(lang, 'createNewSku')
        }
        description={t(lang, 'productEditorDesc')}
        maxWidthClass="max-w-2xl"
      >
        <form
          onSubmit={handleSubmit((vals) => saveProductMutation.mutate(vals))}
          className="space-y-3.5 text-xs"
        >
          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'skuCode')}</label>
              <Input {...register('sku')} />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold mb-1">{t(lang, 'productNameEn')}</label>
              <Input {...register('name')} />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'categoryLabel')}</label>
              <SelectField {...register('category')}>
                <option value="knitwear">{t(lang, 'catKnitwear')}</option>
                <option value="workwear">{t(lang, 'catWorkwear')}</option>
                <option value="hosiery">{t(lang, 'catHosiery')}</option>
                <option value="home_textile">{t(lang, 'catHomeTextile')}</option>
                <option value="fabric">{t(lang, 'catFabric')}</option>
                <option value="yarn">{t(lang, 'catYarn')}</option>
              </SelectField>
            </div>
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'defaultFabricYarn')}</label>
              <Input {...register('default_material_type')} />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            <div>
              <label className="block font-semibold mb-1">GSM</label>
              <Input type="number" {...register('gsm')} />
            </div>
            <div>
              <label className="block font-semibold mb-1">MOQ</label>
              <Input type="number" {...register('moq')} />
            </div>
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'leadDaysShort')}</label>
              <Input type="number" {...register('lead_time_days')} />
            </div>
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'matCostKg')}</label>
              <Input type="number" step="0.05" {...register('estimated_material_unit_cost')} />
            </div>
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'fobPc')}</label>
              <Input type="number" step="0.05" {...register('target_export_price')} />
            </div>
          </div>

          <div>
            <label className="block font-semibold mb-1">{t(lang, 'productGalleryLabel')}</label>
            <MediaStudioUploader images={studioGallery} onChange={setStudioGallery} />
          </div>

          <div>
            <label className="block font-semibold mb-1">{t(lang, 'richSpecLabel')}</label>
            <Controller
              name="rich_description"
              control={control}
              render={({ field }) => (
                <RichTextEditor value={field.value || ''} onChange={field.onChange} />
              )}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setShowEditor(false)}>
              {t(lang, 'cancel')}
            </Button>
            <Button type="submit" variant="primary" disabled={saveProductMutation.isPending}>
              {saveProductMutation.isPending ? t(lang, 'saving') : t(lang, 'saveSkuCatalog')}
            </Button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
