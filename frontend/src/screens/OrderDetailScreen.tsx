import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Check } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { api } from '../api';
import { Badge, Button, Input, ModalDialog } from '../components/ui/primitives';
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
  const [blockReasonInput, setBlockReasonInput] = useState('Floor hold');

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
      toast.success(t(lang, 'save'));
      setBlockingStage(null);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const reserveMutation = useMutation({
    mutationFn: (cand: MaterialMatchCandidate) =>
      api.requestListing(cand.listing_id, {
        qty: cand.recommended_qty,
        message: `Shortage fill for ${orderQuery.data?.order_number}`,
        apply_to_order: numericId,
      }),
    onSuccess: (_res, cand) => {
      queryClient.invalidateQueries({ queryKey: ['order', numericId] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['digest'] });
      queryClient.invalidateQueries({ queryKey: ['listings'] });
      queryClient.invalidateQueries({ queryKey: ['materials'] });
      toast.success(`${cand.recommended_qty} ${cand.unit} · ${cand.seller_factory}`);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  if (orderQuery.isLoading || !orderQuery.data) {
    return <div className="h-48 rounded-xl bg-slate-100 dark:bg-slate-900 animate-pulse" />;
  }

  const order = orderQuery.data;
  const risk = order.risk;
  const shortage = risk?.material_shortage;
  const matchCandidates = order.exchange_matches?.[0]?.candidates || [];
  const riskVariant =
    risk?.risk_level === 'high' ? 'rose' : risk?.risk_level === 'medium' ? 'amber' : 'emerald';

  return (
    <div className="space-y-8 min-w-0">
      {/* Clean Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => navigate('/orders')}
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {t(lang, 'backToOrders')}
          </button>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-mono text-lg font-semibold text-slate-900 dark:text-white">
              {order.order_number}
            </h2>
            <Badge variant="default">{statusLabel(lang, order.status)}</Badge>
            <Badge variant={riskVariant}>{riskLabel(lang, risk?.risk_level)}</Badge>
          </div>
          <p className="text-xs text-slate-500">
            {order.client_name} · {productLabel(lang, order.product_name, order.product_name_uz)} ·{' '}
            {order.qty.toLocaleString()} {order.unit} ({formatUsd(order.qty * Number(order.unit_price))})
          </p>
        </div>

        <div className="text-right text-xs">
          <div className="text-slate-400">{t(lang, 'deadline')}</div>
          <div className="font-medium text-slate-900 dark:text-white">
            {formatShortDate(order.deadline)}
          </div>
        </div>
      </div>

      {/* Deterministic Math + AI Root Cause */}
      {risk && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-6 rounded-xl border border-slate-200/80 p-4 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-900 dark:text-white">
                {t(lang, 'deterministicMathTitle')}
              </span>
              <span className="font-mono text-slate-400">×{risk.slip_factor}</span>
            </div>

            <div className="grid grid-cols-3 gap-3 text-xs">
              <div>
                <div className="text-slate-400">{t(lang, 'remainingRaw')}</div>
                <div className="mt-0.5 font-mono text-base font-semibold">
                  {risk.remaining_hours}
                  {t(lang, 'hoursShort')}
                </div>
              </div>
              <div>
                <div className="text-slate-400">{t(lang, 'slipAdjusted')}</div>
                <div className="mt-0.5 font-mono text-base font-semibold">
                  {risk.adjusted_hours}
                  {t(lang, 'hoursShort')}
                </div>
              </div>
              <div>
                <div className="text-slate-400">{t(lang, 'netBuffer')}</div>
                <div
                  className={`mt-0.5 font-mono text-base font-semibold ${
                    risk.buffer_hours < 0 ? 'text-rose-600' : 'text-emerald-600'
                  }`}
                >
                  {risk.buffer_hours > 0
                    ? `+${risk.buffer_hours}${t(lang, 'hoursShort')}`
                    : `${risk.buffer_hours}${t(lang, 'hoursShort')}`}
                </div>
              </div>
            </div>

            <div className="text-[11px] text-slate-400 flex justify-between pt-1 border-t border-slate-100 dark:border-slate-800">
              <span>
                {t(lang, 'projectedFinish')}: {formatDateTimeLabel(risk.projected_finish)}
              </span>
              <span>
                {risk.working_days_needed} {t(lang, 'crewDaysNeeded')}
              </span>
            </div>
          </div>

          {risk.ai && (
            <div className="lg:col-span-6 rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-900/50 space-y-2.5 text-xs">
              <div className="font-medium text-slate-900 dark:text-white">
                {t(lang, 'rootCauseTitle')}
              </div>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                {pickLang(lang, {
                  en: risk.ai.cause_en,
                  uz: risk.ai.cause_uz,
                  ru: risk.ai.cause_ru,
                })}
              </p>
              <ul className="space-y-1 text-slate-500 dark:text-slate-400">
                {(
                  pickLang(lang, {
                    en: risk.ai.actions_en,
                    uz: risk.ai.actions_uz,
                    ru: risk.ai.actions_ru,
                  }) || []
                ).map((act, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{act}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Material Shortage & Exchange Match */}
      {shortage?.has_shortage && (
        <div className="rounded-xl border border-rose-200 bg-rose-50/40 p-4 dark:border-rose-900/50 dark:bg-rose-950/20 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div>
              <span className="font-semibold text-rose-700 dark:text-rose-300">
                {t(lang, 'materialShortageAlert')}: {shortage.shortage_qty} {shortage.unit} ·{' '}
                {shortage.color} {shortage.material_type}
              </span>
              <span className="ml-2 text-slate-500">
                ({t(lang, 'inWarehouseLabel')}: {shortage.in_stock_qty} {shortage.unit})
              </span>
            </div>
            <Button variant="outline" size="sm" onClick={() => navigate('/exchange')}>
              {t(lang, 'openFullExchange')}
            </Button>
          </div>

          {matchCandidates.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2">
              {matchCandidates.map((cand) => (
                <div
                  key={cand.listing_id}
                  className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-950 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-medium text-slate-900 dark:text-white">
                      {cand.seller_factory} · {cand.distance_km} {t(lang, 'kmAway')}
                    </div>
                    <div className="text-slate-500">
                      {cand.available_qty} {cand.unit} · {formatUsd(cand.unit_price)}/{cand.unit}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="emerald"
                    onClick={() => reserveMutation.mutate(cand)}
                    disabled={reserveMutation.isPending}
                  >
                    {t(lang, 'reserveAndUnblock')}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Stages */}
      <section className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          {t(lang, 'stageTimeline')}
        </h3>
        <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 dark:divide-slate-800 dark:border-slate-800">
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
              <div
                key={stage.id}
                className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-0.5 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-slate-400">0{stage.sequence}</span>
                    <span className="font-medium text-slate-900 dark:text-white">
                      {stageNameLabel(lang, stage.name, stage.name_uz)}
                    </span>
                    <Badge variant={stTone}>{stageStatusLabel(lang, stage.status)}</Badge>
                    <span className="text-slate-400">{skillLabel(lang, stage.required_skill)}</span>
                  </div>
                  {stage.blocked_reason && (
                    <div className="text-rose-600 dark:text-rose-400">{stage.blocked_reason}</div>
                  )}
                  <div className="text-[11px] text-slate-400">
                    {formatDateTimeLabel(stage.planned_start)} →{' '}
                    {formatDateTimeLabel(stage.planned_end)}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  {(['pending', 'active', 'done', 'blocked'] as const).map((st) => (
                    <Button
                      key={st}
                      size="sm"
                      variant={stage.status === st ? 'primary' : 'outline'}
                      disabled={stageMutation.isPending}
                      onClick={() => {
                        if (st === 'blocked') {
                          setBlockingStage(stage);
                        } else {
                          stageMutation.mutate({
                            stageId: stage.id,
                            status: st,
                            blocked_reason: '',
                          });
                        }
                      }}
                    >
                      {stageStatusLabel(lang, st)}
                    </Button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {order.notes && (
        <div className="rounded-xl border border-slate-200/80 p-4 dark:border-slate-800 text-xs space-y-1">
          <div className="text-slate-400 font-medium">{t(lang, 'techPackNotes')}</div>
          <div
            className="rich-html text-slate-700 dark:text-slate-300"
            dangerouslySetInnerHTML={{ __html: order.notes }}
          />
        </div>
      )}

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
