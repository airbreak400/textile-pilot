import { useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Search } from 'lucide-react';
import { Controller, useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { api } from '../api';
import { RichTextEditor } from '../components/editor/RichTextEditor';
import {
  Badge,
  Button,
  Input,
  ModalDialog,
  SegmentedTabs,
  SelectField,
} from '../components/ui/primitives';
import { useAppPreferences } from '../context/AppPreferencesContext';
import { listingKindLabel, listingStatusLabel, pickLang, t } from '../i18n';
import { formatUsd } from '../lib/utils';
import type { Listing } from '../types';

const listingSchema = z.object({
  kind: z.enum(['material', 'remnant', 'capacity']),
  item_name: z.string().min(3),
  color: z.string().optional(),
  grade: z.string().min(1),
  qty: z.coerce.number().positive(),
  unit: z.string().min(1),
  price: z.coerce.number().positive(),
  location: z.string().min(2),
  description: z.string().min(2),
});
type ListingFormValues = z.infer<typeof listingSchema>;

export function ExchangeScreen() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { lang } = useAppPreferences();

  const [kindTab, setKindTab] = useState<'all' | 'material' | 'remnant' | 'capacity'>('all');
  const [search, setSearch] = useState('');
  const [showPublish, setShowPublish] = useState(false);
  const [reserveTarget, setReserveTarget] = useState<Listing | null>(null);
  const [reserveQty, setReserveQty] = useState('');
  const [reserveMsg, setReserveMsg] = useState('Same-day pickup from Namangan.');

  const listingsQuery = useQuery({
    queryKey: ['listings'],
    queryFn: () => api.getListings(),
  });

  const matchesQuery = useQuery({
    queryKey: ['exchange-matches'],
    queryFn: () => api.getExchangeMatches(),
  });

  const { register, control, handleSubmit, reset } = useForm<ListingFormValues>({
    resolver: zodResolver(listingSchema) as any,
    defaultValues: {
      kind: 'remnant',
      item_name: 'Combed Cotton Interlock Roll Ends 30/1',
      color: 'Navy & Ecru',
      grade: 'Grade A-',
      qty: 220,
      unit: 'kg',
      price: 3.1,
      location: 'Namangan',
      description: '<p>Clean leftover rolls from EU export batch.</p>',
    },
  });

  const publishMutation = useMutation({
    mutationFn: (vals: ListingFormValues) =>
      api.createListing({
        ...vals,
        status: 'open',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['listings'] });
      queryClient.invalidateQueries({ queryKey: ['exchange-matches'] });
      toast.success(t(lang, 'publishToExchange'));
      setShowPublish(false);
      reset();
    },
  });

  const reserveMutation = useMutation({
    mutationFn: ({
      listingId,
      qty,
      message,
      apply_to_order,
    }: {
      listingId: number;
      qty: number;
      message: string;
      apply_to_order?: number;
    }) => api.requestListing(listingId, { qty, message, apply_to_order }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['listings'] });
      queryClient.invalidateQueries({ queryKey: ['exchange-matches'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['digest'] });
      toast.success(t(lang, 'requestListing'));
      setReserveTarget(null);
    },
  });

  const filteredListings = useMemo(() => {
    let base = listingsQuery.data || [];
    if (kindTab !== 'all') {
      base = base.filter((l) => l.kind === kindTab);
    }
    const q = search.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (l) =>
        l.item_name.toLowerCase().includes(q) ||
        l.factory_name.toLowerCase().includes(q) ||
        l.location.toLowerCase().includes(q) ||
        l.color.toLowerCase().includes(q)
    );
  }, [listingsQuery.data, kindTab, search]);

  const matches = matchesQuery.data;

  return (
    <div className="space-y-8 min-w-0">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          {t(lang, 'exchangeTitle')}
        </h2>
        <Button variant="primary" onClick={() => setShowPublish(true)}>
          <Plus className="w-3.5 h-3.5" />
          {t(lang, 'publishListing')}
        </Button>
      </div>

      {/* Matches & Idle Suggestions */}
      {(Boolean(matches?.material_matches?.length) ||
        Boolean(matches?.idle_capacity_suggestions?.length)) && (
        <div className="grid gap-4 md:grid-cols-2">
          {matches?.material_matches?.slice(0, 1).map((grp) => (
            <div
              key={grp.order_id}
              className="rounded-xl border border-rose-200 bg-rose-50/40 p-4 dark:border-rose-900/50 dark:bg-rose-950/20 space-y-2.5 text-xs"
            >
              <div className="flex items-center justify-between">
                <span className="font-medium text-rose-700 dark:text-rose-300">
                  {t(lang, 'shortageOn')} {grp.order_number} · {grp.shortage.shortage_qty}{' '}
                  {grp.shortage.unit} {grp.shortage.color}
                </span>
                <button
                  onClick={() => navigate(`/orders/${grp.order_id}`)}
                  className="text-slate-500 hover:text-slate-900 underline cursor-pointer dark:hover:text-white"
                >
                  {t(lang, 'inspectOrder')}
                </button>
              </div>
              {grp.candidates.slice(0, 1).map((cand) => (
                <div
                  key={cand.listing_id}
                  className="flex items-center justify-between gap-2 pt-1"
                >
                  <span className="text-slate-600 dark:text-slate-300">
                    {cand.seller_factory} ({cand.distance_km} km)
                  </span>
                  <Button
                    size="sm"
                    variant="emerald"
                    onClick={() =>
                      reserveMutation.mutate({
                        listingId: cand.listing_id,
                        qty: cand.recommended_qty,
                        message: `Match fill for ${grp.order_number}`,
                        apply_to_order: grp.order_id,
                      })
                    }
                  >
                    {t(lang, 'reserveAndUnblock')}
                  </Button>
                </div>
              ))}
            </div>
          ))}

          {matches?.idle_capacity_suggestions?.slice(0, 1).map((sug) => (
            <div
              key={sug.skill}
              className="rounded-xl border border-slate-200/80 p-4 dark:border-slate-800 space-y-2 text-xs"
            >
              <div className="flex items-center justify-between">
                <span className="font-medium text-slate-900 dark:text-white">
                  {t(lang, 'monetizeIdle')}:{' '}
                  {pickLang(lang, {
                    en: sug.skill_label_en,
                    uz: sug.skill_label_uz,
                    ru: sug.skill_label_ru,
                  })}
                </span>
                <span className="font-mono text-emerald-600">
                  +{formatUsd(sug.potential_revenue_usd)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500 line-clamp-1">
                  {pickLang(lang, {
                    en: sug.pitch_en,
                    uz: sug.pitch_uz,
                    ru: sug.pitch_ru,
                  })}
                </span>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    publishMutation.mutate({
                      kind: 'capacity',
                      item_name: `${sug.skill_label_en} Line Slot`,
                      color: '',
                      grade: 'ISO 9001',
                      qty: sug.recommended_post_hours,
                      unit: 'hours',
                      price: sug.suggested_hourly_rate,
                      location: 'Namangan',
                      description: `${sug.idle_hours}h spare slot.`,
                    })
                  }
                >
                  {t(lang, 'postIdleCapacity')}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedTabs
          active={kindTab}
          onChange={setKindTab}
          tabs={[
            { id: 'all', label: t(lang, 'allLots') },
            { id: 'material', label: t(lang, 'kindMaterial') },
            { id: 'remnant', label: t(lang, 'kindRemnant') },
            { id: 'capacity', label: t(lang, 'kindCapacity') },
          ]}
        />
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t(lang, 'exchangeSearchPlaceholder')}
            className="pl-8"
          />
        </div>
      </div>

      {/* Minimalist Listings Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filteredListings.map((lst) => (
          <div
            key={lst.id}
            className="rounded-xl border border-slate-200/80 p-4 dark:border-slate-800 flex flex-col justify-between gap-4 text-xs"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Badge variant="default">{listingKindLabel(lang, lst.kind)}</Badge>
                <Badge variant={lst.status === 'open' ? 'emerald' : 'amber'}>
                  {listingStatusLabel(lang, lst.status)}
                </Badge>
              </div>
              <div>
                <h3 className="text-sm font-medium text-slate-900 dark:text-white">
                  {lst.item_name}
                </h3>
                <div className="text-slate-400">
                  {lst.factory_name} · {lst.distance_km} km
                </div>
              </div>
              <div
                className="rich-html text-slate-500 dark:text-slate-400 line-clamp-2"
                dangerouslySetInnerHTML={{ __html: lst.description }}
              />
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <span className="font-mono text-sm font-semibold text-slate-900 dark:text-white">
                  {formatUsd(lst.price)}/{lst.unit}
                </span>
                <span className="ml-2 text-slate-400">
                  {lst.qty} {lst.unit}
                </span>
              </div>
              {lst.status === 'open' && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setReserveTarget(lst);
                    setReserveQty(String(lst.qty));
                  }}
                >
                  {t(lang, 'requestListing')}
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Publish Listing Modal (React Hook Form + Zod + Tiptap) */}
      <ModalDialog
        open={showPublish}
        onOpenChange={setShowPublish}
        title={t(lang, 'publishListing')}
        maxWidthClass="max-w-lg"
      >
        <form
          onSubmit={handleSubmit((vals) => publishMutation.mutate(vals))}
          className="space-y-3 text-xs"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-500 mb-1">{t(lang, 'listingType')}</label>
              <SelectField {...register('kind')}>
                <option value="material">{t(lang, 'kindMaterial')}</option>
                <option value="remnant">{t(lang, 'kindRemnant')}</option>
                <option value="capacity">{t(lang, 'kindCapacity')}</option>
              </SelectField>
            </div>
            <div>
              <label className="block text-slate-500 mb-1">{t(lang, 'gradeCert')}</label>
              <Input {...register('grade')} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-500 mb-1">{t(lang, 'itemLineName')}</label>
              <Input {...register('item_name')} />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">{t(lang, 'colorShade')}</label>
              <Input {...register('color')} />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-500 mb-1">{t(lang, 'qty')}</label>
              <Input type="number" step="0.1" {...register('qty')} />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">{t(lang, 'unitLabel')}</label>
              <Input {...register('unit')} />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">{t(lang, 'priceUsd')}</label>
              <Input type="number" step="0.05" {...register('price')} />
            </div>
          </div>

          <div>
            <label className="block text-slate-500 mb-1">{t(lang, 'pickupLocation')}</label>
            <Input {...register('location')} />
          </div>

          <div>
            <label className="block text-slate-500 mb-1">{t(lang, 'techDescription')}</label>
            <Controller
              name="description"
              control={control}
              render={({ field }) => (
                <RichTextEditor value={field.value || ''} onChange={field.onChange} />
              )}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setShowPublish(false)}>
              {t(lang, 'cancel')}
            </Button>
            <Button type="submit" variant="primary" disabled={publishMutation.isPending}>
              {t(lang, 'publishToExchange')}
            </Button>
          </div>
        </form>
      </ModalDialog>

      {/* Reserve Modal */}
      <ModalDialog
        open={Boolean(reserveTarget)}
        onOpenChange={(o) => !o && setReserveTarget(null)}
        title={`${t(lang, 'reserveLot')}: ${reserveTarget?.item_name || ''}`}
      >
        <div className="space-y-3 text-xs">
          <div>
            <label className="block text-slate-500 mb-1">
              {t(lang, 'qty')} ({reserveTarget?.unit || 'kg'})
            </label>
            <Input
              type="number"
              value={reserveQty}
              onChange={(e) => setReserveQty(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-slate-500 mb-1">{t(lang, 'dispatchMessage')}</label>
            <Input value={reserveMsg} onChange={(e) => setReserveMsg(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setReserveTarget(null)}>
              {t(lang, 'cancel')}
            </Button>
            <Button
              variant="emerald"
              onClick={() =>
                reserveTarget &&
                reserveMutation.mutate({
                  listingId: reserveTarget.id,
                  qty: Number(reserveQty || reserveTarget.qty),
                  message: reserveMsg,
                })
              }
            >
              {t(lang, 'confirmReservation')}
            </Button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}
