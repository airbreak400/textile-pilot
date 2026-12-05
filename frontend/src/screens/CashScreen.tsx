import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Check, Plus } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { api } from '../api';
import {
  Badge,
  Button,
  Input,
  ModalDialog,
  SelectField,
} from '../components/ui/primitives';
import { useAppPreferences } from '../context/AppPreferencesContext';
import { paymentStatusLabel, pickLang, t } from '../i18n';
import { formatShortDate, formatUsd } from '../lib/utils';

const paymentSchema = z.object({
  order: z.coerce.number().min(1),
  amount: z.coerce.number().positive(),
  label: z.string().min(2),
  due_date: z.string().min(10),
  paid_today: z.boolean(),
});
type PaymentFormValues = z.infer<typeof paymentSchema>;

export function CashScreen() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { lang } = useAppPreferences();
  const [showPayModal, setShowPayModal] = useState(false);

  const cashQuery = useQuery({
    queryKey: ['cash'],
    queryFn: () => api.getCash(),
  });

  const { register, handleSubmit, reset } = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentSchema) as any,
    defaultValues: {
      order: 1,
      amount: 3500,
      label: 'Milestone',
      due_date: format(new Date(), 'yyyy-MM-dd'),
      paid_today: true,
    },
  });

  const markPaidMutation = useMutation({
    mutationFn: (paymentId: number) =>
      api.updatePayment(paymentId, { paid_date: format(new Date(), 'yyyy-MM-dd') }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cash'] });
      queryClient.invalidateQueries({ queryKey: ['digest'] });
      toast.success(t(lang, 'markPaidToday'));
    },
  });

  const createPaymentMutation = useMutation({
    mutationFn: (vals: PaymentFormValues) =>
      api.createPayment({
        order: vals.order,
        amount: vals.amount,
        label: vals.label,
        due_date: vals.due_date,
        paid_date: vals.paid_today ? format(new Date(), 'yyyy-MM-dd') : null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cash'] });
      queryClient.invalidateQueries({ queryKey: ['digest'] });
      toast.success(t(lang, 'save'));
      reset();
      setShowPayModal(false);
    },
  });

  if (cashQuery.isLoading || !cashQuery.data) {
    return <div className="h-48 rounded-xl bg-slate-100 dark:bg-slate-900 animate-pulse" />;
  }

  const data = cashQuery.data;
  const maxBar = Math.max(
    1000,
    ...data.cashflow_30d_chart.flatMap((b) => [b.inflow, b.outflow])
  );

  return (
    <div className="space-y-8 min-w-0">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          {t(lang, 'cashTitle')}
        </h2>
        <Button variant="primary" onClick={() => setShowPayModal(true)}>
          <Plus className="w-3.5 h-3.5" />
          {t(lang, 'recordPayment')}
        </Button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200/80 p-4 dark:border-slate-800">
          <div className="text-xs text-slate-400">{t(lang, 'inflow30d')}</div>
          <div className="mt-1 font-mono text-xl font-semibold text-emerald-600 dark:text-emerald-400">
            +{formatUsd(data.summary.inflow_30d)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200/80 p-4 dark:border-slate-800">
          <div className="text-xs text-slate-400">{t(lang, 'outflow30d')}</div>
          <div className="mt-1 font-mono text-xl font-semibold">
            -{formatUsd(data.summary.outflow_30d)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200/80 p-4 dark:border-slate-800">
          <div className="text-xs text-slate-400">{t(lang, 'overdueReceivables')}</div>
          <div
            className={`mt-1 font-mono text-xl font-semibold ${
              data.summary.overdue_receivables > 0 ? 'text-rose-600 dark:text-rose-400' : ''
            }`}
          >
            {formatUsd(data.summary.overdue_receivables)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200/80 p-4 dark:border-slate-800">
          <div className="text-xs text-slate-400">{t(lang, 'cashTiedUp')}</div>
          <div className="mt-1 font-mono text-xl font-semibold">
            {formatUsd(data.summary.cash_tied_up)}
          </div>
        </div>
      </div>

      <p className="text-xs text-slate-500 dark:text-slate-400 max-w-3xl leading-relaxed">
        {pickLang(lang, {
          en: data.ai_summary.en,
          uz: data.ai_summary.uz,
          ru: data.ai_summary.ru,
        })}
      </p>

      {/* Overdue Invoices */}
      {data.overdue_invoices.length > 0 && (
        <div className="rounded-xl border border-rose-200 bg-rose-50/40 p-4 dark:border-rose-900/50 dark:bg-rose-950/20 space-y-2.5">
          <div className="text-xs font-medium text-rose-600 dark:text-rose-400">
            {t(lang, 'overdueInvoices')}
          </div>
          {data.overdue_invoices.map((inv) => (
            <div key={inv.payment_id} className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <span className="font-medium text-slate-900 dark:text-white">
                  {inv.client_name} · {formatUsd(inv.amount)}
                </span>
                <span className="ml-2 text-slate-500">
                  {inv.order_number} · {inv.days_overdue}
                  {t(lang, 'daysOverdue')} ({formatShortDate(inv.due_date)})
                </span>
              </div>
              <Button
                size="sm"
                variant="emerald"
                onClick={() => markPaidMutation.mutate(inv.payment_id)}
              >
                <Check className="w-3.5 h-3.5" />
                {t(lang, 'markPaidToday')}
              </Button>
            </div>
          ))}
        </div>
      )}

      {/* Clean Minimalist 30d Bars */}
      <section className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          {t(lang, 'cashChartTitle')}
        </h3>
        <div className="grid sm:grid-cols-4 gap-3">
          {data.cashflow_30d_chart.map((b, i) => (
            <div
              key={i}
              className="rounded-xl border border-slate-200/80 p-3.5 dark:border-slate-800 space-y-2.5 text-xs"
            >
              <div className="font-medium text-slate-700 dark:text-slate-300">
                {pickLang(lang, { en: b.label, uz: b.label_uz, ru: b.label_ru })}
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-400">{t(lang, 'inflowLabel')}</span>
                  <span className="font-mono text-emerald-600">{formatUsd(b.inflow)}</span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-500"
                    style={{ width: `${(b.inflow / maxBar) * 100}%` }}
                  />
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-400">{t(lang, 'outflowLabel')}</span>
                  <span className="font-mono text-slate-600 dark:text-slate-400">
                    {formatUsd(b.outflow)}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-slate-400"
                    style={{ width: `${(b.outflow / maxBar) * 100}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Order Margins Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-100 text-slate-400 dark:border-slate-800">
              <th className="px-4 py-2.5 font-medium">{t(lang, 'orderCol')}</th>
              <th className="px-4 py-2.5 font-medium">{t(lang, 'buyerCol')}</th>
              <th className="px-4 py-2.5 font-medium">{t(lang, 'revenueCol')}</th>
              <th className="px-4 py-2.5 font-medium">{t(lang, 'estCostCol')}</th>
              <th className="px-4 py-2.5 font-medium">{t(lang, 'grossMarginCol')}</th>
              <th className="px-4 py-2.5 font-medium">{t(lang, 'paymentCol')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {data.orders.map((o) => {
              const v =
                o.payment_status === 'paid'
                  ? 'emerald'
                  : o.payment_status === 'overdue'
                  ? 'rose'
                  : o.payment_status === 'partial'
                  ? 'amber'
                  : 'default';
              return (
                <tr
                  key={o.order_id}
                  onClick={() => navigate(`/orders/${o.order_id}`)}
                  className="hover:bg-slate-50/80 dark:hover:bg-slate-900/50 cursor-pointer"
                >
                  <td className="px-4 py-3 font-mono font-medium">{o.order_number}</td>
                  <td className="px-4 py-3">{o.client_name}</td>
                  <td className="px-4 py-3 font-mono">{formatUsd(o.revenue)}</td>
                  <td className="px-4 py-3 font-mono text-slate-400">
                    {formatUsd(o.estimated_cost)}
                  </td>
                  <td className="px-4 py-3 font-mono">
                    {formatUsd(o.margin)} ({o.margin_pct}%)
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={v}>{paymentStatusLabel(lang, o.payment_status)}</Badge>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ModalDialog
        open={showPayModal}
        onOpenChange={setShowPayModal}
        title={t(lang, 'recordPayment')}
      >
        <form
          onSubmit={handleSubmit((vals) => createPaymentMutation.mutate(vals))}
          className="space-y-3 text-xs"
        >
          <div>
            <label className="block text-slate-500 mb-1">{t(lang, 'orderCol')}</label>
            <SelectField {...register('order')}>
              {data.orders.map((o) => (
                <option key={o.order_id} value={o.order_id}>
                  {o.order_number} — {o.client_name}
                </option>
              ))}
            </SelectField>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-500 mb-1">{t(lang, 'amountUsd')}</label>
              <Input type="number" step="0.01" {...register('amount')} />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">{t(lang, 'dueDate')}</label>
              <Input type="date" {...register('due_date')} />
            </div>
          </div>
          <div>
            <label className="block text-slate-500 mb-1">{t(lang, 'invoiceLabel')}</label>
            <Input {...register('label')} />
          </div>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" {...register('paid_today')} className="rounded" />
            <span>{t(lang, 'receivedToday')}</span>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setShowPayModal(false)}>
              {t(lang, 'cancel')}
            </Button>
            <Button type="submit" variant="primary" disabled={createPaymentMutation.isPending}>
              {t(lang, 'savePayment')}
            </Button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
