import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Plus, Sparkles, X } from 'lucide-react';
import { api } from '../api';
import { pickLang, t } from '../i18n';
import type { CashResponse, Lang } from '../types';

interface Props {
  lang: Lang;
  refreshKey: number;
  onSelectOrder: (orderId: number) => void;
  onDataMutated: () => void;
}

export function CashScreen({ lang, refreshKey, onSelectOrder, onDataMutated }: Props) {
  const [data, setData] = useState<CashResponse | null>(null);
  const [showPayModal, setShowPayModal] = useState(false);
  const [payForm, setPayForm] = useState({
    order: '',
    amount: '3500',
    label: 'Milestone Payment',
    due_date: new Date().toISOString().slice(0, 10),
    paid_today: true,
  });

  const load = async () => {
    const res = await api.getCash();
    setData(res);
    if (!payForm.order && res.orders[0]) {
      setPayForm((f) => ({ ...f, order: String(res.orders[0].order_id) }));
    }
  };

  useEffect(() => {
    load();
  }, [refreshKey]);

  const handleMarkOverduePaid = async (paymentId: number) => {
    await api.updatePayment(paymentId, {
      paid_date: new Date().toISOString().slice(0, 10),
    });
    onDataMutated();
    load();
  };

  const handleCreatePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const today = new Date().toISOString().slice(0, 10);
    await api.createPayment({
      order: Number(payForm.order),
      amount: Number(payForm.amount),
      label: payForm.label,
      due_date: payForm.due_date,
      paid_date: payForm.paid_today ? today : null,
    });
    setShowPayModal(false);
    onDataMutated();
    load();
  };

  if (!data) {
    return <div className="h-64 rounded-2xl bg-slate-200/60 animate-pulse" />;
  }

  const maxBucket = Math.max(
    1000,
    ...data.cashflow_30d_chart.flatMap((b) => [b.inflow, b.outflow])
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{t(lang, 'cashTitle')}</h2>
          <p className="text-sm text-slate-500">{t(lang, 'cashSub')}</p>
        </div>
        <button
          onClick={() => setShowPayModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {t(lang, 'recordPayment')}
        </button>
      </div>

      {/* AI One-Sentence CFO Risk Summary */}
      <div className="rounded-2xl bg-slate-900 text-white p-4 flex items-start gap-3">
        <Sparkles className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        <div className="text-sm leading-relaxed">
          <span className="font-bold text-amber-300 mr-2">AI Cash Risk Brief:</span>
          {pickLang(lang, {
            en: data.ai_summary.en,
            uz: data.ai_summary.uz,
            ru: data.ai_summary.ru,
          })}
        </div>
      </div>

      {/* 4 Cash Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs text-slate-500 font-semibold">{t(lang, 'inflow30d')}</div>
          <div className="text-2xl font-bold text-emerald-600 mt-1">
            +${data.summary.inflow_30d.toLocaleString()}
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs text-slate-500 font-semibold">{t(lang, 'outflow30d')}</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            -${data.summary.outflow_30d.toLocaleString()}
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-rose-200 p-4">
          <div className="text-xs text-rose-600 font-semibold">{t(lang, 'overdueReceivables')}</div>
          <div className="text-2xl font-bold text-rose-600 mt-1">
            ${data.summary.overdue_receivables.toLocaleString()}
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-amber-200 p-4">
          <div className="text-xs text-amber-700 font-semibold">{t(lang, 'cashTiedUp')}</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            ${data.summary.cash_tied_up.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Overdue Invoices Action Box + 30-Day Cashflow Chart */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-6 rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
          <h3 className="text-sm font-bold text-slate-900">30-Day Cash Inflow vs Production Outflow</h3>
          <div className="grid grid-cols-3 gap-4 pt-2 items-end h-48">
            {data.cashflow_30d_chart.map((b, idx) => {
              const inH = Math.max(8, Math.round((b.inflow / maxBucket) * 140));
              const outH = Math.max(8, Math.round((b.outflow / maxBucket) * 140));
              return (
                <div key={idx} className="flex flex-col items-center gap-2">
                  <div className="flex items-end gap-2 h-36">
                    <div className="flex flex-col items-center">
                      <span className="text-[10px] font-bold text-emerald-700 mb-1">
                        ${Math.round(b.inflow / 1000)}k
                      </span>
                      <div
                        style={{ height: `${inH}px` }}
                        className="w-8 rounded-t-lg bg-emerald-500 transition-all"
                      />
                    </div>
                    <div className="flex flex-col items-center">
                      <span className="text-[10px] font-bold text-slate-600 mb-1">
                        ${Math.round(b.outflow / 1000)}k
                      </span>
                      <div
                        style={{ height: `${outH}px` }}
                        className="w-8 rounded-t-lg bg-slate-700 transition-all"
                      />
                    </div>
                  </div>
                  <div className="text-xs font-semibold text-slate-600">
                    {pickLang(lang, {
                      en: b.label,
                      uz: b.label_uz,
                      ru: b.label_ru,
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-6 rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600" />
            {t(lang, 'overdueReceivables')} ({data.overdue_invoices.length})
          </h3>
          {data.overdue_invoices.length === 0 ? (
            <div className="rounded-xl bg-emerald-50 p-4 text-xs text-emerald-800 font-medium flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              All buyer invoices are current. Zero overdue receivables.
            </div>
          ) : (
            <div className="space-y-2.5">
              {data.overdue_invoices.map((inv) => (
                <div
                  key={inv.payment_id}
                  className="rounded-xl bg-rose-50/70 border border-rose-200 p-3.5 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-bold text-sm text-slate-900">
                      {inv.client_name} • ${inv.amount.toLocaleString()}
                    </div>
                    <div className="text-xs text-rose-700">
                      {inv.order_number} • Due {inv.due_date} ({inv.days_overdue} days overdue)
                    </div>
                  </div>
                  <button
                    onClick={() => handleMarkOverduePaid(inv.payment_id)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer shrink-0"
                  >
                    {t(lang, 'markPaidToday')}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Per-Order Margin & Cost Table */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">{t(lang, 'client')}</th>
              <th className="px-4 py-3">Revenue</th>
              <th className="px-4 py-3">Est. Cost (Mat + Labor)</th>
              <th className="px-4 py-3">Gross Margin</th>
              <th className="px-4 py-3">Payment Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.orders.map((o) => (
              <tr
                key={o.order_id}
                onClick={() => onSelectOrder(o.order_id)}
                className="hover:bg-slate-50 cursor-pointer"
              >
                <td className="px-4 py-3 font-semibold text-slate-900">{o.order_number}</td>
                <td className="px-4 py-3 text-slate-700">{o.client_name}</td>
                <td className="px-4 py-3 font-semibold">${o.revenue.toLocaleString()}</td>
                <td className="px-4 py-3 text-xs text-slate-600">
                  <strong className="text-slate-800">${o.estimated_cost.toLocaleString()}</strong>{' '}
                  (${o.material_cost.toLocaleString()} mat + ${o.labor_cost.toLocaleString()} labor)
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`font-bold ${
                      o.margin_pct >= 20 ? 'text-emerald-600' : 'text-amber-600'
                    }`}
                  >
                    ${o.margin.toLocaleString()} ({o.margin_pct}%)
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                      o.payment_status === 'paid'
                        ? 'bg-emerald-100 text-emerald-700'
                        : o.payment_status === 'overdue'
                          ? 'bg-rose-100 text-rose-700'
                          : o.payment_status === 'partial'
                            ? 'bg-indigo-100 text-indigo-700'
                            : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {o.payment_status.toUpperCase()} (${o.paid_amount.toLocaleString()} paid)
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showPayModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">{t(lang, 'recordPayment')}</h3>
              <button onClick={() => setShowPayModal(false)} className="text-slate-400 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreatePayment} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Order</label>
                <select
                  value={payForm.order}
                  onChange={(e) => setPayForm({ ...payForm, order: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                >
                  {data.orders.map((o) => (
                    <option key={o.order_id} value={o.order_id}>
                      {o.order_number} ({o.client_name})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Amount ($)</label>
                  <input
                    type="number"
                    value={payForm.amount}
                    onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Due Date</label>
                  <input
                    type="date"
                    value={payForm.due_date}
                    onChange={(e) => setPayForm({ ...payForm, due_date: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-700 pt-1">
                <input
                  type="checkbox"
                  checked={payForm.paid_today}
                  onChange={(e) => setPayForm({ ...payForm, paid_today: e.target.checked })}
                />
                Received today (mark paid immediately)
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPayModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-semibold cursor-pointer"
                >
                  Save Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
