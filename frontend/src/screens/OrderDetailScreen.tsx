import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Calculator,
  CheckCircle2,
  Clock,
  PauseCircle,
  PlayCircle,
  Repeat,
  Sparkles,
} from 'lucide-react';
import { api } from '../api';
import { pickLang, productLabel, riskLabel, stageNameLabel, stageStatusLabel, statusLabel, t } from '../i18n';
import type { Lang, MaterialMatchCandidate, Order, OrderStage } from '../types';

interface Props {
  lang: Lang;
  orderId: number;
  refreshKey: number;
  onBack: () => void;
  onGoExchange: () => void;
  onDataMutated: () => void;
}

export function OrderDetailScreen({
  lang,
  orderId,
  refreshKey,
  onBack,
  onGoExchange,
  onDataMutated,
}: Props) {
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatingStageId, setUpdatingStageId] = useState<number | null>(null);
  const [reservingListingId, setReservingListingId] = useState<number | null>(null);
  const [reserveSuccessMsg, setReserveSuccessMsg] = useState('');

  const loadOrder = async () => {
    setLoading(true);
    try {
      const data = await api.getOrder(orderId);
      setOrder(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrder();
  }, [orderId, refreshKey]);

  const handleStageStatusChange = async (
    stage: OrderStage,
    newStatus: OrderStage['status']
  ) => {
    let blockedReason = stage.blocked_reason;
    if (newStatus === 'blocked' && !blockedReason) {
      blockedReason =
        window.prompt(
          pickLang(lang, {
            en: 'Enter floor bottleneck / blocked reason:',
            uz: "To'xtash sababini kiriting:",
            ru: 'Укажите причину остановки этапа:',
          }),
          'Yarn tension / operator shortage'
        ) || 'Manual floor hold';
    }
    setUpdatingStageId(stage.id);
    try {
      await api.updateOrderStage(stage.id, {
        status: newStatus,
        blocked_reason: newStatus === 'blocked' ? blockedReason : '',
      });
      onDataMutated();
      await loadOrder();
    } finally {
      setUpdatingStageId(null);
    }
  };

  const handleReserveAndUnblock = async (cand: MaterialMatchCandidate) => {
    if (!order) return;
    setReservingListingId(cand.listing_id);
    try {
      await api.requestListing(cand.listing_id, {
        qty: cand.recommended_qty,
        message: `Urgent shortage fill for ${order.order_number} (${order.product_name}). Pickup today.`,
        apply_to_order: order.id,
      });
      setReserveSuccessMsg(
        pickLang(lang, {
          en: `Reserved ${cand.recommended_qty} ${cand.unit} from ${cand.seller_factory}. Warehouse stock updated and blocked stage resumed.`,
          uz: `${cand.recommended_qty} ${cand.unit} ${cand.item_name} ${cand.seller_factory} omboridan band qilindi va bosqich ochildi.`,
          ru: `Забронировано ${cand.recommended_qty} ${cand.unit} со склада ${cand.seller_factory}. Остатки пополнены, этап разблокирован.`,
        })
      );
      onDataMutated();
      await loadOrder();
    } finally {
      setReservingListingId(null);
    }
  };

  if (loading || !order) {
    return <div className="h-72 rounded-2xl bg-slate-200/60 animate-pulse" />;
  }

  const risk = order.risk;
  const shortage = risk?.material_shortage;
  const matchCandidates = order.exchange_matches?.[0]?.candidates || [];

  const fmtDate = (iso: string | null) => {
    if (!iso) return '—';
    const d = new Date(iso);
    return d.toLocaleString(lang === 'ru' ? 'ru-RU' : lang === 'uz' ? 'uz-UZ' : 'en-GB', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            {t(lang, 'backToOrders')}
          </button>
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-xl font-bold text-slate-900">{order.order_number}</h2>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                {statusLabel(lang, order.status)}
              </span>
              {risk && (
                <span
                  className={`px-3 py-0.5 rounded-full text-xs font-bold ${
                    risk.risk_level === 'high'
                      ? 'bg-rose-600 text-white'
                      : risk.risk_level === 'medium'
                        ? 'bg-amber-500 text-white'
                        : 'bg-emerald-600 text-white'
                  }`}
                >
                  {riskLabel(lang, risk.risk_level)}
                </span>
              )}
            </div>
            <p className="text-sm text-slate-500">
              {order.client_name} ({order.client_country}) •{' '}
              {productLabel(lang, order.product_name, order.product_name_uz)} •{' '}
              <strong>
                {order.qty.toLocaleString()} {order.unit}
              </strong>{' '}
              × ${order.unit_price} (${(order.qty * order.unit_price).toLocaleString()})
            </p>
          </div>
        </div>

        <div className="text-right">
          <div className="text-xs uppercase font-semibold text-slate-400">{t(lang, 'deadline')}</div>
          <div className="text-lg font-bold text-slate-900">{order.deadline}</div>
        </div>
      </div>

      {reserveSuccessMsg && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-300 p-4 text-sm text-emerald-900 font-medium flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          {reserveSuccessMsg}
        </div>
      )}

      {/* Top Row: Deterministic Delay-Risk Math + AI Explanation */}
      {risk && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Calculator className="w-4 h-4 text-indigo-600" />
              {t(lang, 'deterministicEngine')}
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="text-slate-500">Remaining Std Hours</div>
                <div className="text-lg font-bold text-slate-900 mt-0.5">{risk.remaining_hours} h</div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="text-slate-500">Factory Slip Factor</div>
                <div className="text-lg font-bold text-slate-900 mt-0.5">{risk.slip_factor}×</div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="text-slate-500">Projected Finish</div>
                <div className="text-sm font-bold text-slate-900 mt-1">{fmtDate(risk.projected_finish)}</div>
              </div>
              <div
                className={`rounded-xl p-3 ${
                  risk.buffer_hours < 0 ? 'bg-rose-50 text-rose-800' : 'bg-emerald-50 text-emerald-800'
                }`}
              >
                <div className="opacity-80">Schedule Buffer</div>
                <div className="text-lg font-bold mt-0.5">
                  {risk.buffer_days >= 0 ? `+${risk.buffer_days}` : risk.buffer_days} days ({risk.buffer_hours}h)
                </div>
              </div>
            </div>

            <p className="text-[11px] text-slate-400">
              Formula: projected_finish = now + (remaining_hours × slip_factor) ÷ daily_line_hours.
            </p>
          </div>

          <div className="lg:col-span-7 rounded-2xl bg-slate-900 text-white p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold">
                <Sparkles className="w-4 h-4 text-amber-400" />
                {t(lang, 'aiAdvisorAnalysis')}
              </div>
              <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300">
                Numbers verified in code
              </span>
            </div>

            {risk.ai && (
              <>
                <p className="text-sm text-slate-200 leading-relaxed bg-slate-800/80 rounded-xl p-3.5 border border-slate-700">
                  {pickLang(lang, {
                    en: risk.ai.cause_en,
                    uz: risk.ai.cause_uz,
                    ru: risk.ai.cause_ru,
                  })}
                </p>
                <div className="space-y-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    {pickLang(lang, {
                      en: 'Recommended Floor Actions',
                      uz: 'Tavsiya etilgan choralar',
                      ru: 'Рекомендуемые действия в цеху',
                    })}
                  </div>
                  <ul className="space-y-2">
                    {pickLang(lang, {
                      en: risk.ai.actions_en,
                      uz: risk.ai.actions_uz,
                      ru: risk.ai.actions_ru,
                    }).map((act, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-sm text-slate-100">
                        <span className="w-5 h-5 rounded-full bg-indigo-500/30 text-indigo-300 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                          {i + 1}
                        </span>
                        <span>{act}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Material Shortage + Instant Exchange AI Match Banner */}
      {shortage?.has_shortage && (
        <div className="rounded-2xl bg-amber-50 border border-amber-300 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-5 h-5 text-amber-600" />
              <div>
                <h3 className="text-sm font-bold text-amber-950">
                  {t(lang, 'materialShortageAlert')}: {shortage.shortage_qty} {shortage.unit}{' '}
                  {shortage.color} {shortage.material_type}
                </h3>
                <p className="text-xs text-amber-800">
                  Required: {shortage.required_qty} {shortage.unit} • Warehouse In-Stock:{' '}
                  {shortage.in_stock_qty} {shortage.unit}
                </p>
              </div>
            </div>
            <button
              onClick={onGoExchange}
              className="text-xs font-semibold text-amber-900 underline cursor-pointer"
            >
              Browse Full Exchange →
            </button>
          </div>

          {matchCandidates.length > 0 && (
            <div className="grid gap-3 md:grid-cols-2">
              {matchCandidates.map((cand) => (
                <div
                  key={cand.listing_id}
                  className="rounded-xl bg-white border border-amber-200 p-4 flex flex-col justify-between gap-3 shadow-xs"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                        {cand.match_score}% AI Match • {cand.distance_km} km away
                      </span>
                      <span className="text-sm font-bold text-slate-900">
                        ${cand.unit_price}/{cand.unit}
                      </span>
                    </div>
                    <div className="mt-2 font-bold text-sm text-slate-900">
                      {cand.item_name} ({cand.color}), {cand.available_qty} {cand.unit}
                    </div>
                    <div className="text-xs text-slate-500">
                      {cand.seller_factory} • {cand.location}
                    </div>
                    <p className="mt-2 text-xs text-slate-600">
                      {pickLang(lang, {
                        en: cand.reason_en,
                        uz: cand.reason_uz,
                        ru: cand.reason_ru,
                      })}
                    </p>
                  </div>

                  <button
                    disabled={reservingListingId === cand.listing_id}
                    onClick={() => handleReserveAndUnblock(cand)}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer disabled:opacity-50"
                  >
                    <Repeat className="w-3.5 h-3.5" />
                    {reservingListingId === cand.listing_id
                      ? 'Reserving...'
                      : `${t(lang, 'reserveFromExchange')} (${cand.recommended_qty} ${cand.unit} • ~$${cand.estimated_cost})`}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Stage Timeline (Planned vs Actual + Live Floor Status Controls) */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
        <h3 className="text-base font-bold text-slate-900">{t(lang, 'stageTimeline')}</h3>

        <div className="space-y-3">
          {order.stages.map((st) => {
            const borderCls =
              st.status === 'done'
                ? 'border-emerald-200 bg-emerald-50/30'
                : st.status === 'blocked'
                  ? 'border-rose-300 bg-rose-50/40'
                  : st.status === 'active'
                    ? 'border-indigo-300 bg-indigo-50/30'
                    : 'border-slate-200 bg-white';

            return (
              <div
                key={st.id}
                className={`rounded-xl border p-4 transition ${borderCls} flex flex-wrap items-center justify-between gap-4`}
              >
                <div className="space-y-1 min-w-[240px] flex-1">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-slate-900 text-white text-xs font-bold flex items-center justify-center">
                      {st.sequence}
                    </span>
                    <span className="font-bold text-slate-900">
                      {stageNameLabel(lang, st.name, st.name_uz)}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                      {st.required_skill.replace('_', ' ')}
                    </span>
                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                        st.status === 'done'
                          ? 'bg-emerald-100 text-emerald-800'
                          : st.status === 'blocked'
                            ? 'bg-rose-100 text-rose-800'
                            : st.status === 'active'
                              ? 'bg-indigo-100 text-indigo-800'
                              : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {stageStatusLabel(lang, st.status)} ({st.progress_pct}%)
                    </span>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-2 text-xs text-slate-500 pt-1">
                    <div>
                      <span className="font-medium text-slate-700">Planned:</span>{' '}
                      {fmtDate(st.planned_start)} → {fmtDate(st.planned_end)}
                    </div>
                    <div>
                      <span className="font-medium text-slate-700">Actual:</span>{' '}
                      {fmtDate(st.actual_start)} → {fmtDate(st.actual_end)}
                    </div>
                  </div>

                  {st.blocked_reason && (
                    <div className="text-xs font-semibold text-rose-700 pt-1">
                      ⚠ {st.blocked_reason}
                    </div>
                  )}
                </div>

                {/* Live Floor Status Controls */}
                <div className="flex items-center gap-1.5">
                  <button
                    disabled={updatingStageId === st.id}
                    onClick={() => handleStageStatusChange(st, 'pending')}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                      st.status === 'pending'
                        ? 'bg-slate-800 text-white border-slate-800'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5 inline mr-1" />
                    {t(lang, 'stagePending')}
                  </button>
                  <button
                    disabled={updatingStageId === st.id}
                    onClick={() => handleStageStatusChange(st, 'active')}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                      st.status === 'active'
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-indigo-50'
                    }`}
                  >
                    <PlayCircle className="w-3.5 h-3.5 inline mr-1" />
                    {t(lang, 'stageActive')}
                  </button>
                  <button
                    disabled={updatingStageId === st.id}
                    onClick={() => handleStageStatusChange(st, 'blocked')}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                      st.status === 'blocked'
                        ? 'bg-rose-600 text-white border-rose-600'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-rose-50'
                    }`}
                  >
                    <PauseCircle className="w-3.5 h-3.5 inline mr-1" />
                    {t(lang, 'stageBlocked')}
                  </button>
                  <button
                    disabled={updatingStageId === st.id}
                    onClick={() => handleStageStatusChange(st, 'done')}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                      st.status === 'done'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-emerald-50'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 inline mr-1" />
                    {t(lang, 'stageDone')}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Order Payments Summary */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
        <h3 className="text-base font-bold text-slate-900">
          {pickLang(lang, {
            en: 'Order Payment Milestones',
            uz: "To'lovlar jadvali",
            ru: 'График оплат по заказу',
          })}
        </h3>
        {order.payments.length === 0 ? (
          <p className="text-xs text-slate-500">
            No milestone invoices recorded yet (standard terms apply).
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {order.payments.map((p) => (
              <div
                key={p.id}
                className="rounded-xl border border-slate-200 p-3.5 flex items-center justify-between text-sm"
              >
                <div>
                  <div className="font-semibold text-slate-900">{p.label}</div>
                  <div className="text-xs text-slate-500">Due: {p.due_date}</div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-slate-900">${p.amount.toLocaleString()}</div>
                  <span
                    className={`text-xs font-semibold ${
                      p.paid_date ? 'text-emerald-600' : 'text-amber-600'
                    }`}
                  >
                    {p.paid_date ? `Paid ${p.paid_date}` : 'Unpaid'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
