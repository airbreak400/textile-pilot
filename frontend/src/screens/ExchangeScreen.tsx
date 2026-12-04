import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  MapPin,
  Plus,
  Sparkles,
  Zap,
  X,
} from 'lucide-react';
import { api } from '../api';
import { pickLang, t } from '../i18n';
import type { ExchangeMatchesResponse, Lang, Listing } from '../types';

interface Props {
  lang: Lang;
  refreshKey: number;
  onSelectOrder: (orderId: number) => void;
  onDataMutated: () => void;
}

export function ExchangeScreen({ lang, refreshKey, onSelectOrder, onDataMutated }: Props) {
  const [listings, setListings] = useState<Listing[]>([]);
  const [matches, setMatches] = useState<ExchangeMatchesResponse | null>(null);
  const [kindFilter, setKindFilter] = useState('');
  const [regionFilter, setRegionFilter] = useState('');
  const [search, setSearch] = useState('');

  const [showPublish, setShowPublish] = useState(false);
  const [requestTarget, setRequestTarget] = useState<Listing | null>(null);
  const [reqQty, setReqQty] = useState('');
  const [reqMsg, setReqMsg] = useState('Ready for pickup today from Namangan.');
  const [toast, setToast] = useState('');

  const [pubForm, setPubForm] = useState({
    kind: 'remnant' as Listing['kind'],
    item_name: 'Combed Cotton Interlock Roll Ends 30/1',
    color: 'Ecru / Navy',
    grade: 'Grade A-',
    qty: '220',
    unit: 'kg',
    price: '3.10',
    location: 'Namangan Industrial Zone',
    description: 'Clean leftover rolls from EU export batch.',
  });

  const load = async () => {
    const [lst, mt] = await Promise.all([
      api.getListings({ kind: kindFilter, region: regionFilter, search }),
      api.getExchangeMatches(),
    ]);
    setListings(lst);
    setMatches(mt);
  };

  useEffect(() => {
    load();
  }, [refreshKey, kindFilter, regionFilter]);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.createListing({
      ...pubForm,
      qty: Number(pubForm.qty),
      price: Number(pubForm.price),
      status: 'open',
    });
    setShowPublish(false);
    setToast(
      pickLang(lang, {
        en: 'Listing published to Exchange!',
        uz: "E'lon Birjaga joylandi!",
        ru: 'Лот опубликован на Бирже!',
      })
    );
    onDataMutated();
    load();
  };

  const handlePostIdleSuggestion = async (sug: ExchangeMatchesResponse['idle_capacity_suggestions'][0]) => {
    await api.createListing({
      kind: 'capacity',
      item_name: `${sug.skill_label_en} Spare Line Capacity`,
      grade: 'OEKO-TEX / ISO 9001',
      qty: sug.recommended_post_hours,
      unit: 'hours',
      price: sug.suggested_hourly_rate,
      location: 'Namangan',
      description: `AI-detected spare slot (${sug.idle_hours}h open this week).`,
      status: 'open',
    });
    setToast(
      pickLang(lang, {
        en: `Published ${sug.recommended_post_hours}h spare capacity listing!`,
        uz: `Bo'sh ${sug.recommended_post_hours} soat quvvat Birjaga chiqarildi!`,
        ru: `Опубликовано ${sug.recommended_post_hours} ч свободной мощности!`,
      })
    );
    onDataMutated();
    load();
  };

  const handleSendRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestTarget) return;
    await api.requestListing(requestTarget.id, {
      qty: Number(reqQty || requestTarget.qty),
      message: reqMsg,
    });
    setRequestTarget(null);
    setToast(
      pickLang(lang, {
        en: 'Request sent. Listing is now reserved.',
        uz: "So'rov yuborildi. E'lon band qilindi.",
        ru: 'Заявка отправлена. Лот переведен в статус «Бронь».',
      })
    );
    onDataMutated();
    load();
  };

  const handleStatusCycle = async (lst: Listing, nextStatus: Listing['status']) => {
    await api.updateListing(lst.id, { status: nextStatus });
    onDataMutated();
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{t(lang, 'exchangeTitle')}</h2>
          <p className="text-sm text-slate-500">{t(lang, 'exchangeSub')}</p>
        </div>
        <button
          onClick={() => setShowPublish(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {t(lang, 'publishListing')}
        </button>
      </div>

      {toast && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-300 p-3.5 text-xs font-semibold text-emerald-900 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" /> {toast}
          </span>
          <button onClick={() => setToast('')} className="text-emerald-700 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* AI Matchmaking Section: Material Shortage Matches + Idle Capacity Monetization */}
      {matches && (matches.material_matches.length > 0 || matches.idle_capacity_suggestions.length > 0) && (
        <div className="grid gap-4 lg:grid-cols-2">
          {matches.material_matches.map((mm) => {
            const top = mm.candidates[0];
            if (!top) return null;
            return (
              <div
                key={mm.order_id}
                className="rounded-2xl bg-slate-900 text-white p-5 space-y-3 border border-slate-800"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400">
                    <Sparkles className="w-4 h-4" /> AI Shortage Match ({top.match_score}%)
                  </span>
                  <button
                    onClick={() => onSelectOrder(mm.order_id)}
                    className="text-xs text-sky-400 hover:underline cursor-pointer"
                  >
                    Open {mm.order_number} →
                  </button>
                </div>
                <div className="text-sm font-bold">
                  {top.item_name} ({top.color}), {top.available_qty} {top.unit} at ${top.unit_price}/{top.unit}
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {pickLang(lang, {
                    en: top.reason_en,
                    uz: top.reason_uz,
                    ru: top.reason_ru,
                  })}
                </p>
                <button
                  onClick={() => onSelectOrder(mm.order_id)}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                >
                  Inspect & Unblock {mm.order_number}
                </button>
              </div>
            );
          })}

          {matches.idle_capacity_suggestions.map((ic, idx) => (
            <div
              key={idx}
              className="rounded-2xl bg-indigo-950 text-white p-5 space-y-3 border border-indigo-800"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300">
                  <Zap className="w-4 h-4" /> Idle Capacity Monetization
                </span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-900 text-indigo-200">
                  +${ic.potential_revenue_usd} est.
                </span>
              </div>
              <div className="text-sm font-bold">
                {pickLang(lang, {
                  en: ic.skill_label_en,
                  uz: ic.skill_label_uz,
                  ru: ic.skill_label_ru,
                })}{' '}
                ({ic.idle_hours}h idle this week)
              </div>
              <p className="text-xs text-indigo-200 leading-relaxed">
                {pickLang(lang, {
                  en: ic.pitch_en,
                  uz: ic.pitch_uz,
                  ru: ic.pitch_ru,
                })}
              </p>
              <button
                onClick={() => handlePostIdleSuggestion(ic)}
                className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold cursor-pointer"
              >
                {t(lang, 'postIdleCapacity')}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && load()}
          placeholder="Search yarn, interlock, fleece, overlock..."
          className="flex-1 min-w-[200px] max-w-sm px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm"
        />
        <select
          value={kindFilter}
          onChange={(e) => setKindFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm"
        >
          <option value="">All Listing Types</option>
          <option value="material">{t(lang, 'kindMaterial')}</option>
          <option value="remnant">{t(lang, 'kindRemnant')}</option>
          <option value="capacity">{t(lang, 'kindCapacity')}</option>
        </select>
        <select
          value={regionFilter}
          onChange={(e) => setRegionFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm"
        >
          <option value="">All Regions</option>
          <option value="Namangan">Namangan</option>
          <option value="Fergana">Fergana / Margilan</option>
          <option value="Andijan">Andijan</option>
        </select>
      </div>

      {/* Listings Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {listings.map((lst) => {
          const kindBadge =
            lst.kind === 'material'
              ? 'bg-indigo-50 text-indigo-700'
              : lst.kind === 'remnant'
                ? 'bg-amber-50 text-amber-800'
                : 'bg-purple-50 text-purple-700';

          const statusBadge =
            lst.status === 'open'
              ? 'bg-emerald-100 text-emerald-800'
              : lst.status === 'reserved'
                ? 'bg-amber-100 text-amber-800'
                : 'bg-slate-200 text-slate-600';

          return (
            <div
              key={lst.id}
              className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${kindBadge}`}>
                    {lst.kind.toUpperCase()}
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${statusBadge}`}>
                    {lst.status.toUpperCase()}
                  </span>
                </div>

                <h3 className="font-bold text-slate-900 text-base">
                  {lst.item_name} {lst.color ? `• ${lst.color}` : ''}
                </h3>

                <div className="text-xs text-slate-500 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {lst.factory_name} ({lst.location} • {lst.distance_km} km)
                </div>

                <p className="text-xs text-slate-600 line-clamp-2">{lst.description}</p>
              </div>

              <div className="space-y-3 pt-3 border-t border-slate-100">
                <div className="flex items-baseline justify-between">
                  <div>
                    <span className="text-lg font-bold text-slate-900">
                      ${lst.price}/{lst.unit}
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-slate-700">
                    Avail: {lst.qty} {lst.unit}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {lst.status === 'open' ? (
                    <button
                      onClick={() => {
                        setRequestTarget(lst);
                        setReqQty(String(lst.qty));
                      }}
                      className="flex-1 py-2 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-xs font-bold transition cursor-pointer"
                    >
                      {t(lang, 'requestListing')}
                    </button>
                  ) : lst.status === 'reserved' ? (
                    <button
                      onClick={() => handleStatusCycle(lst, 'closed')}
                      className="flex-1 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold cursor-pointer"
                    >
                      Mark Closed / Delivered
                    </button>
                  ) : (
                    <button
                      onClick={() => handleStatusCycle(lst, 'open')}
                      className="flex-1 py-2 rounded-xl bg-slate-100 text-slate-600 text-xs font-semibold cursor-pointer"
                    >
                      Reopen Listing
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Publish Listing Modal */}
      {showPublish && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">{t(lang, 'publishListing')}</h3>
              <button onClick={() => setShowPublish(false)} className="text-slate-400 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handlePublish} className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Kind</label>
                  <select
                    value={pubForm.kind}
                    onChange={(e) => setPubForm({ ...pubForm, kind: e.target.value as Listing['kind'] })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  >
                    <option value="material">Material</option>
                    <option value="remnant">Remnant</option>
                    <option value="capacity">Spare Capacity</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Color / Spec</label>
                  <input
                    value={pubForm.color}
                    onChange={(e) => setPubForm({ ...pubForm, color: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Material or Machine Type
                </label>
                <input
                  required
                  value={pubForm.item_name}
                  onChange={(e) => setPubForm({ ...pubForm, item_name: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Qty</label>
                  <input
                    type="number"
                    value={pubForm.qty}
                    onChange={(e) => setPubForm({ ...pubForm, qty: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Unit</label>
                  <input
                    value={pubForm.unit}
                    onChange={(e) => setPubForm({ ...pubForm, unit: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Price ($)</label>
                  <input
                    type="number"
                    step="0.05"
                    value={pubForm.price}
                    onChange={(e) => setPubForm({ ...pubForm, price: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPublish(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-semibold cursor-pointer"
                >
                  Publish
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Request / Reserve Listing Modal */}
      {requestTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">{t(lang, 'requestListing')}</h3>
              <button onClick={() => setRequestTarget(null)} className="text-slate-400 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="text-xs text-slate-600">
              <strong>{requestTarget.item_name}</strong> from {requestTarget.factory_name} ($
              {requestTarget.price}/{requestTarget.unit})
            </div>
            <form onSubmit={handleSendRequest} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Quantity ({requestTarget.unit})
                </label>
                <input
                  type="number"
                  value={reqQty}
                  onChange={(e) => setReqQty(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Message</label>
                <textarea
                  rows={2}
                  value={reqMsg}
                  onChange={(e) => setReqMsg(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRequestTarget(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-semibold cursor-pointer"
                >
                  Send Request & Reserve
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
