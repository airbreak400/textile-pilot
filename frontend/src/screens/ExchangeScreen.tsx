import { useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Fuse from 'fuse.js';
import { MapPin, Plus, Search, Sparkles, Zap } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { api } from '../api';
import { SupplyChainMap } from '../components/maps/SupplyChainMap';
import { MediaStudioUploader } from '../components/media/MediaStudioUploader';
import { EmblaCardCarousel } from '../components/media/ProductCarousels';
import { BorderBeam, SpotlightCard } from '../components/ui/magic';
import {
  Badge,
  Button,
  Input,
  ModalDialog,
  PillTabs,
  SelectField,
} from '../components/ui/primitives';
import { useAppPreferences } from '../context/AppPreferencesContext';
import { listingKindLabel, listingStatusLabel, pickLang, t } from '../i18n';
import { formatUsd } from '../lib/utils';
import type { Listing } from '../types';

const listingSchema = z.object({
  kind: z.enum(['material', 'remnant', 'capacity']),
  item_name: z.string().min(3, 'Enter item or machine line name'),
  color: z.string().optional(),
  grade: z.string().min(1),
  qty: z.coerce.number().positive(),
  unit: z.string().min(1),
  price: z.coerce.number().positive(),
  location: z.string().min(2),
  description: z.string().min(4),
});
type ListingFormValues = z.infer<typeof listingSchema>;

export function ExchangeScreen() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { lang, factory } = useAppPreferences();

  const [kindTab, setKindTab] = useState<'all' | 'material' | 'remnant' | 'capacity'>('all');
  const [search, setSearch] = useState('');
  const [showPublish, setShowPublish] = useState(false);
  const [uploadedPhotos, setUploadedPhotos] = useState<string[]>([]);
  const [reserveTarget, setReserveTarget] = useState<Listing | null>(null);
  const [reserveQty, setReserveQty] = useState('');
  const [reserveMsg, setReserveMsg] = useState('Same-day truck pickup from Namangan.');

  const listingsQuery = useQuery({
    queryKey: ['listings'],
    queryFn: () => api.getListings(),
  });

  const matchesQuery = useQuery({
    queryKey: ['exchange-matches'],
    queryFn: () => api.getExchangeMatches(),
  });

  const { register, handleSubmit, reset } = useForm<ListingFormValues>({
    resolver: zodResolver(listingSchema) as any,
    defaultValues: {
      kind: 'remnant',
      item_name: 'Combed Cotton Interlock Roll Ends 30/1',
      color: 'Navy & Ecru',
      grade: 'Grade A-',
      qty: 220,
      unit: 'kg',
      price: 3.1,
      location: 'Namangan Industrial Zone',
      description: 'Clean export leftover rolls inspected on light table.',
    },
  });

  const publishMutation = useMutation({
    mutationFn: (vals: ListingFormValues) =>
      api.createListing({
        ...vals,
        photos: uploadedPhotos,
        latitude: factory?.latitude ?? 40.9983,
        longitude: factory?.longitude ?? 71.6726,
        status: 'open',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['listings'] });
      queryClient.invalidateQueries({ queryKey: ['exchange-matches'] });
      toast.success('Published B2B Exchange listing');
      setShowPublish(false);
      setUploadedPhotos([]);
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
      toast.success('Lot reserved & supplier notified');
      setReserveTarget(null);
    },
  });

  const filteredListings = useMemo(() => {
    let base = listingsQuery.data || [];
    if (kindTab !== 'all') {
      base = base.filter((l) => l.kind === kindTab);
    }
    if (!search.trim()) return base;
    const fuse = new Fuse(base, {
      keys: ['item_name', 'color', 'factory_name', 'location', 'description'],
      threshold: 0.34,
    });
    return fuse.search(search.trim()).map((r) => r.item);
  }, [listingsQuery.data, kindTab, search]);

  const mapPoints = useMemo(
    () =>
      filteredListings.map((lst) => ({
        id: lst.id,
        title: `${lst.factory_name} (${lst.distance_km} km)`,
        subtitle: `${lst.qty} ${lst.unit} · ${lst.item_name}`,
        badge: `${formatUsd(lst.price)}/${lst.unit} · ${lst.status.toUpperCase()}`,
        latitude: lst.latitude || 41.0011,
        longitude: lst.longitude || 71.2378,
        tone:
          lst.status === 'reserved'
            ? ('amber' as const)
            : lst.kind === 'capacity'
            ? ('indigo' as const)
            : ('emerald' as const),
        onSelect: () => {
          setReserveTarget(lst);
          setReserveQty(String(lst.qty));
        },
      })),
    [filteredListings]
  );

  const matches = matchesQuery.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            {t(lang, 'exchangeTitle')}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t(lang, 'exchangeSubtitle')}
          </p>
        </div>
        <Button variant="primary" onClick={() => setShowPublish(true)}>
          <Plus className="w-3.5 h-3.5" />
          {t(lang, 'publishListing')}
        </Button>
      </div>

      {/* Interactive MapLibre Supply Network Map + AI Matches */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <SupplyChainMap
            origin={{
              title: factory?.name || 'Nurafshon Trikotaj HQ',
              subtitle: 'Namangan Industrial Zone',
              latitude: factory?.latitude || 40.9983,
              longitude: factory?.longitude || 71.6726,
            }}
            points={mapPoints}
            heightClass="h-[340px]"
          />
        </div>

        <div className="lg:col-span-5 space-y-3">
          {/* Active Shortage Match Card */}
          {matches?.material_matches?.map((grp) => (
            <div
              key={grp.order_id}
              className="relative overflow-hidden rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4 dark:border-indigo-500/30 dark:bg-indigo-950/20 space-y-2.5"
            >
              <BorderBeam />
              <div className="relative z-10 space-y-2">
                <div className="flex items-center justify-between">
                  <Badge variant="rose">{t(lang, 'shortageOn')} {grp.order_number}</Badge>
                  <button
                    onClick={() => navigate(`/orders/${grp.order_id}`)}
                    className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer dark:text-indigo-400"
                  >
                    {t(lang, 'inspectOrder')} →
                  </button>
                </div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  {t(lang, 'needLabel')} {grp.shortage.shortage_qty} {grp.shortage.unit} {grp.shortage.color}{' '}
                  {grp.shortage.material_type}
                </div>
                {grp.candidates.slice(0, 1).map((cand) => (
                  <div
                    key={cand.listing_id}
                    className="rounded-xl bg-white p-3 border border-slate-200 dark:bg-[#0D1324] dark:border-slate-800 space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold">{cand.seller_factory}</span>
                      <span className="text-emerald-600 font-semibold">{cand.distance_km} km</span>
                    </div>
                    <Button
                      size="sm"
                      variant="emerald"
                      className="w-full"
                      onClick={() =>
                        reserveMutation.mutate({
                          listingId: cand.listing_id,
                          qty: cand.recommended_qty,
                          message: `Auto-match fill for ${grp.order_number}`,
                          apply_to_order: grp.order_id,
                        })
                      }
                    >
                      <Zap className="w-3.5 h-3.5" />
                      {t(lang, 'reserveAndUnblock')} ({cand.recommended_qty} {cand.unit})
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          ))}

          {/* Idle Capacity Monetization Suggestion */}
          {matches?.idle_capacity_suggestions?.slice(0, 1).map((sug) => (
            <SpotlightCard key={sug.skill} className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400">
                  <Sparkles className="w-3.5 h-3.5" />
                  {t(lang, 'monetizeIdle')}{' '}
                  {pickLang(lang, {
                    en: sug.skill_label_en,
                    uz: sug.skill_label_uz,
                    ru: sug.skill_label_ru,
                  })}
                </span>
                <Badge variant="emerald">+{formatUsd(sug.potential_revenue_usd)}</Badge>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {pickLang(lang, {
                  en: sug.pitch_en,
                  uz: sug.pitch_uz,
                  ru: sug.pitch_ru,
                })}
              </p>
              <Button
                size="sm"
                variant="secondary"
                onClick={() =>
                  publishMutation.mutate({
                    kind: 'capacity',
                    item_name: `${sug.skill_label_en} Spare Line Slot`,
                    color: '',
                    grade: 'OEKO-TEX / ISO 9001',
                    qty: sug.recommended_post_hours,
                    unit: 'hours',
                    price: sug.suggested_hourly_rate,
                    location: 'Namangan',
                    description: `${sug.idle_hours}h spare capacity available this week.`,
                  })
                }
              >
                {t(lang, 'postIdleCapacity')} ({sug.recommended_post_hours}{t(lang, 'hoursShort')})
              </Button>
            </SpotlightCard>
          ))}
        </div>
      </div>

      {/* Filters & Fuzzy Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PillTabs
          layoutId="exchange-kind-tabs"
          active={kindTab}
          onChange={setKindTab}
          tabs={[
            { id: 'all', label: t(lang, 'allLots'), count: (listingsQuery.data || []).length },
            { id: 'material', label: t(lang, 'kindMaterial') },
            { id: 'remnant', label: t(lang, 'kindRemnant') },
            { id: 'capacity', label: t(lang, 'kindCapacity') },
          ]}
        />
        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t(lang, 'exchangeSearchPlaceholder')}
            className="pl-8"
          />
        </div>
      </div>

      {/* Listings Grid with Embla Carousels */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filteredListings.map((lst) => (
          <SpotlightCard key={lst.id} className="flex flex-col justify-between gap-3 p-4">
            <div className="space-y-3">
              <EmblaCardCarousel images={lst.photos || []} alt={lst.item_name} />
              <div className="flex items-center justify-between gap-2">
                <Badge
                  variant={
                    lst.kind === 'material'
                      ? 'indigo'
                      : lst.kind === 'capacity'
                      ? 'purple'
                      : 'amber'
                  }
                >
                  {listingKindLabel(lang, lst.kind)}
                </Badge>
                <Badge variant={lst.status === 'open' ? 'emerald' : 'amber'}>
                  {listingStatusLabel(lang, lst.status)}
                </Badge>
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {lst.item_name}
                </h3>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {lst.factory_name} · {lst.color || lst.grade}
                </div>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                {lst.description}
              </p>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <div>
                <div className="font-mono text-sm font-extrabold text-slate-900 dark:text-white">
                  {formatUsd(lst.price)}/{lst.unit}
                </div>
                <div className="text-[11px] text-slate-400 flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-indigo-500" />
                  {lst.qty} {lst.unit} · {lst.distance_km} km
                </div>
              </div>
              {lst.status === 'open' && (
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => {
                    setReserveTarget(lst);
                    setReserveQty(String(lst.qty));
                  }}
                >
                  {t(lang, 'requestListing')}
                </Button>
              )}
            </div>
          </SpotlightCard>
        ))}
      </div>

      {/* Publish Listing Modal (Uppy + React Image Crop + RHF/Zod) */}
      <ModalDialog
        open={showPublish}
        onOpenChange={setShowPublish}
        title={t(lang, 'publishListing')}
        description={t(lang, 'publishListingDesc')}
        maxWidthClass="max-w-xl"
      >
        <form
          onSubmit={handleSubmit((vals) => publishMutation.mutate(vals))}
          className="space-y-3.5 text-xs"
        >
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'listingType')}</label>
              <SelectField {...register('kind')}>
                <option value="material">{t(lang, 'kindMaterial')}</option>
                <option value="remnant">{t(lang, 'kindRemnant')}</option>
                <option value="capacity">{t(lang, 'kindCapacity')}</option>
              </SelectField>
            </div>
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'gradeCert')}</label>
              <Input {...register('grade')} />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'itemLineName')}</label>
              <Input {...register('item_name')} />
            </div>
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'colorShade')}</label>
              <Input {...register('color')} />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'qty')}</label>
              <Input type="number" step="0.1" {...register('qty')} />
            </div>
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'unitLabel')}</label>
              <Input {...register('unit')} />
            </div>
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'priceUsd')}</label>
              <Input type="number" step="0.05" {...register('price')} />
            </div>
          </div>

          <div>
            <label className="block font-semibold mb-1">{t(lang, 'pickupLocation')}</label>
            <Input {...register('location')} />
          </div>

          <div>
            <label className="block font-semibold mb-1">{t(lang, 'techDescription')}</label>
            <Input {...register('description')} />
          </div>

          <div>
            <label className="block font-semibold mb-1">{t(lang, 'swatchPhotos')}</label>
            <MediaStudioUploader images={uploadedPhotos} onChange={setUploadedPhotos} />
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
        description={reserveTarget ? `${reserveTarget.factory_name} · ${reserveTarget.location}` : ''}
      >
        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold mb-1">
              {t(lang, 'qty')} ({reserveTarget?.unit || 'kg'})
            </label>
            <Input
              type="number"
              value={reserveQty}
              onChange={(e) => setReserveQty(e.target.value)}
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">{t(lang, 'dispatchMessage')}</label>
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
