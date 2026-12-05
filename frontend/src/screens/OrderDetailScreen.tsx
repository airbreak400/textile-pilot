import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertOctagon,
  ArrowLeft,
  CheckCircle2,
  Clock,
  MapPin,
  Repeat,
  ShieldCheck,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { api } from '../api';
import { AICommandPanel, BorderBeam, SpotlightCard } from '../components/ui/magic';
import { Badge, Button, ModalDialog, Input } from '../components/ui/primitives';
import { useAppPreferences } from '../context/AppPreferencesContext';
import {
  pickLang,
  productLabel,
  riskLabel,
  skillLabel,
  stageNameLabel,
  stageStatusLabel,
  statusLabel,
  t,
} from '../i18n';
import { formatDateTimeLabel, formatShortDate, formatUsd } from '../lib/utils';
import type { MaterialMatchCandidate, OrderStage } from '../types';

export function OrderDetailScreen() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { lang } = useAppPreferences();

  const numericId = Number(orderId);
  const [blockingStage, setBlockingStage] = useState<OrderStage | null>(null);
  const [blockReasonInput, setBlockReasonInput] = useState('Yarn tension / operator shortage');

  const orderQuery = useQuery({
    queryKey: ['order', numericId],
    queryFn: () => api.getOrder(numericId),
    enabled: Number.isFinite(numericId) && numericId > 0,
  });

  const stageMutation = useMutation({
    mutationFn: ({
      stageId,
      status,
      blocked_reason,
    }: {
      stageId: number;
      status: OrderStage['status'];
      blocked_reason?: string;
    }) => api.updateOrderStage(stageId, { status, blocked_reason }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['order', numericId] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['digest'] });
      queryClient.invalidateQueries({ queryKey: ['skill-gaps'] });
      toast.success('Production stage updated');
      setBlockingStage(null);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const reserveMutation = useMutation({
    mutationFn: (cand: MaterialMatchCandidate) =>
      api.requestListing(cand.listing_id, {
        qty: cand.recommended_qty,
        message: `Priority shortage fill for ${orderQuery.data?.order_number}`,
        apply_to_order: numericId,
      }),
    onSuccess: (_res, cand) => {
      queryClient.invalidateQueries({ queryKey: ['order', numericId] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['digest'] });
      queryClient.invalidateQueries({ queryKey: ['listings'] });
      queryClient.invalidateQueries({ queryKey: ['materials'] });
      toast.success(
        pickLang(lang, {
          en: `Reserved ${cand.recommended_qty} ${cand.unit} from ${cand.seller_factory} & unblocked Cutting!`,
          uz: `${cand.seller_factory} dan ${cand.recommended_qty} ${cand.unit} band qilindi va bosqich ochildi!`,
          ru: `Забронировано ${cand.recommended_qty} ${cand.unit} у ${cand.seller_factory}, этап разблокирован!`,
        })
      );
    },
    onError: (err: Error) => toast.error(err.message),
  });

  if (orderQuery.isLoading || !orderQuery.data) {
    return <div className="h-64 rounded-2xl bg-slate-200/70 dark:bg-slate-800/60 animate-pulse" />;
  }

  const order = orderQuery.data;
  const risk = order.risk;
  const shortage = risk?.material_shortage;
  const matchCandidates = order.exchange_matches?.[0]?.candidates || [];

  const riskVariant =
    risk?.risk_level === 'high' ? 'rose' : risk?.risk_level === 'medium' ? 'amber' : 'emerald';

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Summary Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={() => navigate('/orders')}>
            <ArrowLeft className="w-3.5 h-3.5" />
            {t(lang, 'backToOrders')}
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-mono text-xl font-extrabold text-slate-900 dark:text-white">
                {order.order_number}
              </h2>
              <Badge variant="indigo">{statusLabel(lang, order.status)}</Badge>
              <Badge variant={riskVariant}>{riskLabel(lang, risk?.risk_level)}</Badge>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {order.client_name} ({order.client_country}) ·{' '}
              {productLabel(lang, order.product_name, order.product_name_uz)} ·{' '}
              {order.qty.toLocaleString()} {order.unit} ({formatUsd(order.qty * Number(order.unit_price))})
            </p>
          </div>
        </div>

        <div className="text-right text-xs">
          <div className="text-slate-400">{t(lang, 'deadline')}</div>
          <div className="font-bold text-slate-900 dark:text-white">
            {formatShortDate(order.deadline)}
          </div>
        </div>
      </div>

      {/* Deterministic Math + Gemini Root Cause */}
      {risk && (
        <div className="grid gap-5 lg:grid-cols-12">
          <SpotlightCard className="lg:col-span-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Clock className="w-4 h-4 text-indigo-500" />
                {t(lang, 'deterministicMathTitle')}
              </h3>
              <span className="font-mono text-xs text-slate-400">
                slip_factor = {risk.slip_factor}x
              </span>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-900/80">
                <div className="text-[11px] text-slate-400">{t(lang, 'remainingRaw')}</div>
                <div className="mt-1 font-mono text-lg font-bold text-slate-900 dark:text-white">
                  {risk.remaining_hours}{t(lang, 'hoursShort')}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-900/80">
                <div className="text-[11px] text-slate-400">{t(lang, 'slipAdjusted')}</div>
                <div className="mt-1 font-mono text-lg font-bold text-indigo-600 dark:text-indigo-400">
                  {risk.adjusted_hours}{t(lang, 'hoursShort')}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-900/80">
                <div className="text-[11px] text-slate-400">{t(lang, 'netBuffer')}</div>
                <div
                  className={`mt-1 font-mono text-lg font-bold ${
                    risk.buffer_hours < 0 ? 'text-rose-600' : 'text-emerald-600'
                  }`}
                >
                  {risk.buffer_hours > 0 ? `+${risk.buffer_hours}${t(lang, 'hoursShort')}` : `${risk.buffer_hours}${t(lang, 'hoursShort')}`}
                </div>
              </div>
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between pt-1">
              <span>{t(lang, 'projectedFinish')}: {formatDateTimeLabel(risk.projected_finish)}</span>
              <span>{risk.working_days_needed} {t(lang, 'crewDaysNeeded')}</span>
            </div>
          </SpotlightCard>

          {risk.ai && (
            <AICommandPanel
              className="lg:col-span-6"
              title={t(lang, 'rootCauseTitle')}
              badge={`${t(lang, 'aiDelayBadge')} · ${riskLabel(lang, risk.risk_level).toUpperCase()}`}
            >
              <p className="text-slate-200 mb-3">
                {pickLang(lang, {
                  en: risk.ai.cause_en,
                  uz: risk.ai.cause_uz,
                  ru: risk.ai.cause_ru,
                })}
              </p>
              <ul className="space-y-1.5">
                {(
                  pickLang(lang, {
                    en: risk.ai.actions_en,
                    uz: risk.ai.actions_uz,
                    ru: risk.ai.actions_ru,
                  }) || []
                ).map((act, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-indigo-200">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{act}</span>
                  </li>
                ))}
              </ul>
            </AICommandPanel>
          )}
        </div>
      )}

      {/* Material Shortage + Instant B2B Exchange Match Unblocker */}
      {shortage?.has_shortage && (
        <div className="relative overflow-hidden rounded-2xl border border-rose-200 bg-rose-50/70 p-5 dark:border-rose-500/30 dark:bg-rose-950/20 space-y-4">
          <BorderBeam />
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <AlertOctagon className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-bold text-rose-900 dark:text-rose-200">
                  {t(lang, 'materialShortageAlert')}: {t(lang, 'shortOf')} {shortage.shortage_qty} {shortage.unit} ·{' '}
                  {shortage.color} {shortage.material_type}
                </h3>
                <p className="text-xs text-rose-700 dark:text-rose-300/80">
                  {t(lang, 'requiredLabel')}: {shortage.required_qty} {shortage.unit} · {t(lang, 'inWarehouseLabel')}:{' '}
                  {shortage.in_stock_qty} {shortage.unit}
                </p>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={() => navigate('/exchange')}>
              <Repeat className="w-3.5 h-3.5" />
              {t(lang, 'openFullExchange')}
            </Button>
          </div>

          {matchCandidates.length > 0 && (
            <div className="relative z-10 grid gap-3 md:grid-cols-2">
              {matchCandidates.map((cand) => (
                <div
                  key={cand.listing_id}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#0D1324] flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        {cand.seller_factory}
                      </span>
                      <Badge variant="emerald">{t(lang, 'matchLabel')} {cand.match_score}%</Badge>
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-300">
                      {cand.available_qty} {cand.unit} · {cand.color} {cand.item_name} (
                      {formatUsd(cand.unit_price)}/{cand.unit})
                    </div>
                    <div className="text-[11px] text-slate-400 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-indigo-500" />
                      {cand.distance_km} {t(lang, 'kmAway')} · {cand.location}
                    </div>
                  </div>

                  <Button
                    variant="emerald"
                    onClick={() => reserveMutation.mutate(cand)}
                    disabled={reserveMutation.isPending}
                  >
                    <ShieldCheck className="w-4 h-4" />
                    {t(lang, 'reserveAndUnblock')} ({cand.recommended_qty} {cand.unit} · {formatUsd(cand.estimated_cost)})
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Production Stages Interactive Stepper */}
      <section className="space-y-3">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
          {t(lang, 'stageTimeline')}
        </h3>
        <div className="space-y-2.5">
          {order.stages.map((stage) => {
            const stTone =
              stage.status === 'done'
                ? 'emerald'
                : stage.status === 'active'
                ? 'indigo'
                : stage.status === 'blocked'
                ? 'rose'
                : 'default';
            return (
              <motion.div
                key={stage.id}
                layout
                className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#0D1324] flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-400">
                      0{stage.sequence}
                    </span>
                    <span className="text-sm font-bold text-slate-900 dark:text-white">
                      {stageNameLabel(lang, stage.name, stage.name_uz)}
                    </span>
                    <Badge variant={stTone}>{stageStatusLabel(lang, stage.status)}</Badge>
                    <span className="text-[11px] text-slate-400 font-mono">
                      {t(lang, 'skillPrefix')}: {skillLabel(lang, stage.required_skill)}
                    </span>
                  </div>

                  {stage.blocked_reason && (
                    <div className="text-xs font-medium text-rose-600 dark:text-rose-400">
                      {t(lang, 'stageBlocked')}: {stage.blocked_reason}
                    </div>
                  )}

                  <div className="text-[11px] text-slate-400">
                    {t(lang, 'plannedLabel')}: {formatDateTimeLabel(stage.planned_start)} →{' '}
                    {formatDateTimeLabel(stage.planned_end)}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {(['pending', 'active', 'done', 'blocked'] as const).map((st) => (
                    <Button
                      key={st}
                      size="sm"
                      variant={stage.status === st ? 'secondary' : 'outline'}
                      disabled={stageMutation.isPending}
                      onClick={() => {
                        if (st === 'blocked') {
                          setBlockingStage(stage);
                        } else {
                          stageMutation.mutate({ stageId: stage.id, status: st, blocked_reason: '' });
                        }
                      }}
                    >
                      {stageStatusLabel(lang, st)}
                    </Button>
                  ))}
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Rich Notes Preview if present */}
      {order.notes && (
        <SpotlightCard>
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
            {t(lang, 'techPackNotes')}
          </div>
          <div
            className="rich-html text-xs text-slate-700 dark:text-slate-300"
            dangerouslySetInnerHTML={{ __html: order.notes }}
          />
        </SpotlightCard>
      )}

      {/* Block Stage Reason Dialog */}
      <ModalDialog
        open={Boolean(blockingStage)}
        onOpenChange={(o) => !o && setBlockingStage(null)}
        title={t(lang, 'flagBlockedTitle')}
        description={t(lang, 'flagBlockedDesc')}
      >
        <div className="space-y-3 text-xs">
          <Input
            value={blockReasonInput}
            onChange={(e) => setBlockReasonInput(e.target.value)}
            placeholder={t(lang, 'flagBlockedTitle')}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setBlockingStage(null)}>
              {t(lang, 'cancel')}
            </Button>
            <Button
              variant="danger"
              onClick={() =>
                blockingStage &&
                stageMutation.mutate({
                  stageId: blockingStage.id,
                  status: 'blocked',
                  blocked_reason: blockReasonInput,
                })
              }
            >
              {t(lang, 'confirmBlock')}
            </Button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}
