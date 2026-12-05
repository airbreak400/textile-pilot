import { useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type ColumnDef } from '@tanstack/react-table';
import { format } from 'date-fns';
import { AlertCircle, CheckCircle2, Plus } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toast } from 'sonner';
import { z } from 'zod';
import { api } from '../api';
import { DataTable } from '../components/data-table/DataTable';
import { AICommandPanel, NumberTicker, SpotlightCard } from '../components/ui/magic';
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
import type { CashResponse } from '../types';

const paymentSchema = z.object({
  order: z.coerce.number().min(1),
  amount: z.coerce.number().positive('Enter positive USD amount'),
  label: z.string().min(2),
  due_date: z.string().min(10),
  paid_today: z.boolean(),
});
type PaymentFormValues = z.infer<typeof paymentSchema>;

type CashOrderRow = CashResponse['orders'][number];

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
      amount: 4200,
      label: 'Export Milestone Invoice',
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
      toast.success('Overdue invoice reconciled & marked paid');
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
      toast.success('Payment recorded');
      reset();
      setShowPayModal(false);
    },
  });

  const orderColumns = useMemo<ColumnDef<CashOrderRow>[]>(
    () => [
      {
        accessorKey: 'order_number',
        header: t(lang, 'orderCol'),
        cell: ({ row }) => (
          <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
            {row.original.order_number}
          </span>
        ),
      },
      {
        accessorKey: 'client_name',
        header: t(lang, 'buyerCol'),
        cell: ({ row }) => (
          <div>
            <div className="font-semibold text-slate-900 dark:text-slate-100">
              {row.original.client_name}
            </div>
            <div className="text-[11px] text-slate-400">{row.original.product_name}</div>
          </div>
        ),
      },
      {
        accessorKey: 'revenue',
        header: t(lang, 'revenueCol'),
        cell: ({ row }) => <span className="font-mono">{formatUsd(row.original.revenue)}</span>,
      },
      {
        accessorKey: 'estimated_cost',
        header: t(lang, 'estCostCol'),
        cell: ({ row }) => (
          <span className="font-mono text-slate-500">{formatUsd(row.original.estimated_cost)}</span>
        ),
      },
      {
        accessorKey: 'margin_pct',
        header: t(lang, 'grossMarginCol'),
        cell: ({ row }) => (
          <Badge variant={row.original.margin_pct >= 22 ? 'emerald' : 'amber'}>
            {formatUsd(row.original.margin)} ({row.original.margin_pct}%)
          </Badge>
        ),
      },
      {
        accessorKey: 'payment_status',
        header: t(lang, 'paymentCol'),
        cell: ({ row }) => {
          const st = row.original.payment_status;
          const v =
            st === 'paid'
              ? 'emerald'
              : st === 'overdue'
              ? 'rose'
              : st === 'partial'
              ? 'amber'
              : 'default';
          return <Badge variant={v}>{paymentStatusLabel(lang, st)}</Badge>;
        },
      },
    ],
    [lang]
  );

  if (cashQuery.isLoading || !cashQuery.data) {
    return <div className="h-64 rounded-2xl bg-slate-200/70 dark:bg-slate-800/60 animate-pulse" />;
  }

  const data = cashQuery.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            {t(lang, 'cashTitle')}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t(lang, 'cashSubtitle')}
          </p>
        </div>
        <Button variant="primary" onClick={() => setShowPayModal(true)}>
          <Plus className="w-3.5 h-3.5" />
          {t(lang, 'recordPayment')}
        </Button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <SpotlightCard>
          <div className="text-xs text-slate-500">{t(lang, 'inflow30d')}</div>
          <div className="mt-1 text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
            <NumberTicker value={data.summary.inflow_30d} prefix="+$" />
          </div>
        </SpotlightCard>
        <SpotlightCard>
          <div className="text-xs text-slate-500">{t(lang, 'outflow30d')}</div>
          <div className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">
            <NumberTicker value={data.summary.outflow_30d} prefix="-$" />
          </div>
        </SpotlightCard>
        <SpotlightCard>
          <div className="text-xs text-slate-500">{t(lang, 'overdueReceivables')}</div>
          <div
            className={`mt-1 text-2xl font-extrabold ${
              data.summary.overdue_receivables > 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-slate-900 dark:text-white'
            }`}
          >
            <NumberTicker value={data.summary.overdue_receivables} prefix="$" />
          </div>
        </SpotlightCard>
        <SpotlightCard>
          <div className="text-xs text-slate-500">{t(lang, 'cashTiedUp')}</div>
          <div className="mt-1 text-2xl font-extrabold text-indigo-600 dark:text-indigo-400">
            <NumberTicker value={data.summary.cash_tied_up} prefix="$" />
          </div>
        </SpotlightCard>
      </div>

      {/* Overdue Invoices + AI Brief */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <SpotlightCard className="h-full space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {t(lang, 'cashChartTitle')}
            </h3>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.cashflow_30d_chart.map((b) => ({
                    ...b,
                    displayLabel: pickLang(lang, {
                      en: b.label,
                      uz: b.label_uz,
                      ru: b.label_ru,
                    }),
                  }))}
                  margin={{ top: 8, right: 8, left: -14, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis dataKey="displayLabel" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      border: '1px solid rgba(148,163,184,0.25)',
                      background: '#0f172a',
                      color: '#f8fafc',
                      fontSize: 12,
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="inflow" name={t(lang, 'inflowLabel')} fill="#10b981" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="outflow" name={t(lang, 'outflowLabel')} fill="#64748b" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </SpotlightCard>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <AICommandPanel title={t(lang, 'aiCashTitle')} badge={t(lang, 'aiCashBadge')}>
            {pickLang(lang, {
              en: data.ai_summary.en,
              uz: data.ai_summary.uz,
              ru: data.ai_summary.ru,
            })}
          </AICommandPanel>

          {data.overdue_invoices.length > 0 && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4 dark:border-rose-500/30 dark:bg-rose-950/20 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase text-rose-600 dark:text-rose-400">
                <AlertCircle className="w-4 h-4" />
                {t(lang, 'overdueInvoices')} ({data.overdue_invoices.length})
              </div>
              {data.overdue_invoices.map((inv) => (
                <div
                  key={inv.payment_id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-3 border border-rose-100 dark:bg-[#0D1324] dark:border-slate-800"
                >
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      {inv.client_name} · {formatUsd(inv.amount)}
                    </div>
                    <div className="text-[11px] text-rose-500">
                      {inv.order_number} · {inv.days_overdue} {t(lang, 'daysOverdue')} ({t(lang, 'due')}{' '}
                      {formatShortDate(inv.due_date)})
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="emerald"
                    onClick={() => markPaidMutation.mutate(inv.payment_id)}
                    disabled={markPaidMutation.isPending}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {t(lang, 'markPaidToday')}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Order Unit Economics DataTable */}
      <DataTable
        data={data.orders}
        columns={orderColumns}
        fuseKeys={['order_number', 'client_name', 'product_name', 'payment_status']}
        searchPlaceholder={t(lang, 'cashSearchPlaceholder')}
        onRowClick={(row) => navigate(`/orders/${row.order_id}`)}
      />

      {/* Record Payment Modal */}
      <ModalDialog
        open={showPayModal}
        onOpenChange={setShowPayModal}
        title={t(lang, 'recordPayment')}
        description={t(lang, 'recordPaymentDesc')}
      >
        <form
          onSubmit={handleSubmit((vals) => createPaymentMutation.mutate(vals))}
          className="space-y-3.5 text-xs"
        >
          <div>
            <label className="block font-semibold mb-1">{t(lang, 'orderCol')}</label>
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
              <label className="block font-semibold mb-1">{t(lang, 'amountUsd')}</label>
              <Input type="number" step="0.01" {...register('amount')} />
            </div>
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'dueDate')}</label>
              <Input type="date" {...register('due_date')} />
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1">{t(lang, 'invoiceLabel')}</label>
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
