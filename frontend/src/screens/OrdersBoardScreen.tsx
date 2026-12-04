import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Boxes,
  Kanban,
  List,
  Plus,
  Search,
  Users,
  X,
} from 'lucide-react';
import { api } from '../api';
import { pickLang, productLabel, riskLabel, statusLabel, t } from '../i18n';
import type { Client, Lang, Material, Order, Product } from '../types';

interface Props {
  lang: Lang;
  refreshKey: number;
  onSelectOrder: (orderId: number) => void;
  onDataMutated: () => void;
}

export function OrdersBoardScreen({ lang, refreshKey, onSelectOrder, onDataMutated }: Props) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [loading, setLoading] = useState(true);

  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [riskFilter, setRiskFilter] = useState('');
  const [clientFilter, setClientFilter] = useState('');

  const [showNewOrder, setShowNewOrder] = useState(false);
  const [showCrmDrawer, setShowCrmDrawer] = useState(false);

  // New Order form state
  const [newOrderForm, setNewOrderForm] = useState({
    client: '',
    product: '',
    qty: '2000',
    unit_price: '4.90',
    order_date: new Date().toISOString().slice(0, 10),
    deadline: new Date(Date.now() + 12 * 86400000).toISOString().slice(0, 10),
    required_material_color: 'Navy',
    notes: '',
  });

  // New Material / Client quick forms
  const [matForm, setMatForm] = useState({
    type: 'Combed Cotton Interlock 30/1',
    color: 'Navy',
    qty: '200',
    unit: 'kg',
    cost_per_unit: '4.15',
    location: 'Warehouse A',
  });
  const [clientForm, setClientForm] = useState({
    name: '',
    country: 'Uzbekistan',
    contact: '',
    payment_terms_days: '20',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [ordList, cliList, prodList, matList] = await Promise.all([
        api.getOrders({
          search,
          status: statusFilter,
          risk_level: riskFilter,
          client: clientFilter,
        }),
        api.getClients(),
        api.getProducts(),
        api.getMaterials(),
      ]);
      setOrders(ordList);
      setClients(cliList);
      setProducts(prodList);
      setMaterials(matList);
      if (!newOrderForm.client && cliList[0]) {
        setNewOrderForm((f) => ({ ...f, client: String(cliList[0].id) }));
      }
      if (!newOrderForm.product && prodList[0]) {
        setNewOrderForm((f) => ({ ...f, product: String(prodList[0].id) }));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [refreshKey, statusFilter, riskFilter, clientFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadData();
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const created = await api.createOrder({
      client: Number(newOrderForm.client),
      product: Number(newOrderForm.product),
      qty: Number(newOrderForm.qty),
      unit_price: Number(newOrderForm.unit_price),
      order_date: newOrderForm.order_date,
      deadline: newOrderForm.deadline,
      required_material_color: newOrderForm.required_material_color,
      notes: newOrderForm.notes,
      status: 'new',
    });
    setShowNewOrder(false);
    onDataMutated();
    onSelectOrder(created.id);
  };

  const handleAddMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.createMaterial({
      type: matForm.type,
      color: matForm.color,
      grade: 'Grade A',
      qty: Number(matForm.qty),
      unit: matForm.unit,
      cost_per_unit: Number(matForm.cost_per_unit),
      location: matForm.location,
    });
    onDataMutated();
    loadData();
  };

  const handleAddClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientForm.name) return;
    await api.createClient({
      name: clientForm.name,
      country: clientForm.country,
      contact: clientForm.contact,
      payment_terms_days: Number(clientForm.payment_terms_days),
    });
    setClientForm({ name: '', country: 'Uzbekistan', contact: '', payment_terms_days: '20' });
    loadData();
  };

  const renderRiskBadge = (risk?: string) => {
    const cls =
      risk === 'high'
        ? 'bg-rose-100 text-rose-700 border-rose-200'
        : risk === 'medium'
          ? 'bg-amber-100 text-amber-800 border-amber-200'
          : 'bg-emerald-100 text-emerald-700 border-emerald-200';
    return (
      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${cls}`}>
        <span
          className={`w-1.5 h-1.5 rounded-full ${
            risk === 'high' ? 'bg-rose-600' : risk === 'medium' ? 'bg-amber-500' : 'bg-emerald-600'
          }`}
        />
        {riskLabel(lang, risk)}
      </span>
    );
  };

  // Group active orders by current stage category for Kanban
  const kanbanColumns = [
    {
      key: 'prep_cut',
      label: pickLang(lang, {
        en: 'Knitting & Cutting',
        uz: "To'quv va Bichish",
        ru: 'Вязание и Раскрой',
      }),
    },
    {
      key: 'sewing',
      label: pickLang(lang, {
        en: 'Sewing & Assembly',
        uz: "Tikuv va Yig'ish",
        ru: 'Пошив и Сборка',
      }),
    },
    {
      key: 'finish_qc',
      label: pickLang(lang, {
        en: 'Finishing & QC',
        uz: 'Pardozlash va Sifat',
        ru: 'Отделка и ОТК',
      }),
    },
    {
      key: 'shipped',
      label: pickLang(lang, {
        en: 'Shipped / Delivered',
        uz: "Jo'natildi / Tayyor",
        ru: 'Отгружено / Готово',
      }),
    },
  ];

  const getOrderKanbanBucket = (o: Order): string => {
    if (o.status === 'shipped' || o.status === 'delivered') return 'shipped';
    const current = o.stages.find((s) => s.status === 'blocked' || s.status === 'active') ||
      o.stages.find((s) => s.status === 'pending');
    if (!current) return 'shipped';
    if (current.required_skill === 'knitting' || current.required_skill === 'cutting') return 'prep_cut';
    if (current.required_skill === 'sewing') return 'sewing';
    return 'finish_qc';
  };

  return (
    <div className="space-y-5">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <form onSubmit={handleSearchSubmit} className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t(lang, 'searchPlaceholder')}
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:border-indigo-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm"
          >
            <option value="">{t(lang, 'allStatuses')}</option>
            <option value="new">{statusLabel(lang, 'new')}</option>
            <option value="in_production">{statusLabel(lang, 'in_production')}</option>
            <option value="shipped">{statusLabel(lang, 'shipped')}</option>
            <option value="delivered">{statusLabel(lang, 'delivered')}</option>
          </select>

          <select
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm"
          >
            <option value="">{t(lang, 'allRisks')}</option>
            <option value="high">{t(lang, 'riskHigh')}</option>
            <option value="medium">{t(lang, 'riskMedium')}</option>
            <option value="low">{t(lang, 'riskLow')}</option>
          </select>

          <select
            value={clientFilter}
            onChange={(e) => setClientFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm"
          >
            <option value="">{t(lang, 'allClients')}</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </form>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
            <button
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                viewMode === 'table' ? 'bg-slate-900 text-white' : 'text-slate-600'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              {t(lang, 'viewTable')}
            </button>
            <button
              onClick={() => setViewMode('kanban')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                viewMode === 'kanban' ? 'bg-slate-900 text-white' : 'text-slate-600'
              }`}
            >
              <Kanban className="w-3.5 h-3.5" />
              {t(lang, 'viewKanban')}
            </button>
          </div>

          <button
            onClick={() => setShowCrmDrawer(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            <Boxes className="w-4 h-4 text-indigo-600" />
            {t(lang, 'manageStock')}
          </button>

          <button
            onClick={() => setShowNewOrder(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-xs font-semibold text-white shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {t(lang, 'newOrder')}
          </button>
        </div>
      </div>

      {/* Orders Table or Kanban */}
      {loading ? (
        <div className="h-64 rounded-2xl bg-slate-200/60 animate-pulse" />
      ) : viewMode === 'table' ? (
        <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3.5">Order</th>
                <th className="px-4 py-3.5">{t(lang, 'client')}</th>
                <th className="px-4 py-3.5">{t(lang, 'product')}</th>
                <th className="px-4 py-3.5">{t(lang, 'stageProgress')}</th>
                <th className="px-4 py-3.5">{t(lang, 'deadline')}</th>
                <th className="px-4 py-3.5">AI Risk</th>
                <th className="px-4 py-3.5 text-right">{t(lang, 'actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.map((o) => {
                const doneCount = o.stages.filter((s) => s.status === 'done').length;
                const hasBlocked = o.stages.some((s) => s.status === 'blocked');
                return (
                  <tr
                    key={o.id}
                    onClick={() => onSelectOrder(o.id)}
                    className="hover:bg-indigo-50/40 cursor-pointer transition"
                  >
                    <td className="px-4 py-3.5 font-semibold text-slate-900 whitespace-nowrap">
                      <div>{o.order_number}</div>
                      <span className="text-xs font-normal text-slate-500">
                        {statusLabel(lang, o.status)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-slate-800">{o.client_name}</div>
                      <div className="text-xs text-slate-500">{o.client_country}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-slate-800">
                        {productLabel(lang, o.product_name, o.product_name_uz)}
                      </div>
                      <div className="text-xs text-slate-500">
                        {o.qty.toLocaleString()} {o.unit} × ${o.unit_price}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 min-w-[180px]">
                      <div className="flex items-center gap-1">
                        {o.stages.map((st) => (
                          <div
                            key={st.id}
                            title={`${st.name}: ${st.status}`}
                            className={`h-2 flex-1 rounded-full ${
                              st.status === 'done'
                                ? 'bg-emerald-500'
                                : st.status === 'blocked'
                                  ? 'bg-rose-500'
                                  : st.status === 'active'
                                    ? 'bg-indigo-500'
                                    : 'bg-slate-200'
                            }`}
                          />
                        ))}
                      </div>
                      <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
                        <span>
                          {doneCount}/{o.stages.length} stages
                        </span>
                        {hasBlocked && (
                          <span className="text-rose-600 font-semibold flex items-center gap-0.5">
                            <AlertCircle className="w-3 h-3" /> Blocked
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="font-medium text-slate-800">{o.deadline}</div>
                      {o.risk && o.status !== 'delivered' && o.status !== 'shipped' && (
                        <div
                          className={`text-xs font-medium ${
                            o.risk.buffer_days < 0 ? 'text-rose-600' : 'text-slate-500'
                          }`}
                        >
                          {o.risk.buffer_days >= 0 ? `+${o.risk.buffer_days}d` : `${o.risk.buffer_days}d`} buffer
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      {renderRiskBadge(o.risk?.risk_level)}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectOrder(o.id);
                        }}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-indigo-600 hover:text-white text-slate-700 transition cursor-pointer"
                      >
                        {t(lang, 'inspectOrder')}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {kanbanColumns.map((col) => {
            const colOrders = orders.filter((o) => getOrderKanbanBucket(o) === col.key);
            return (
              <div key={col.key} className="rounded-2xl bg-slate-100/80 border border-slate-200 p-3.5 space-y-3">
                <div className="flex items-center justify-between px-1">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    {col.label}
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-white text-slate-700 border border-slate-200">
                    {colOrders.length}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {colOrders.map((o) => (
                    <div
                      key={o.id}
                      onClick={() => onSelectOrder(o.id)}
                      className="rounded-xl bg-white p-3.5 border border-slate-200 shadow-xs hover:border-indigo-400 cursor-pointer transition space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-xs text-slate-900">{o.order_number}</span>
                        {renderRiskBadge(o.risk?.risk_level)}
                      </div>
                      <div className="text-sm font-semibold text-slate-800">
                        {productLabel(lang, o.product_name, o.product_name_uz)}
                      </div>
                      <div className="text-xs text-slate-500">
                        {o.client_name} • {o.qty.toLocaleString()} {o.unit}
                      </div>
                      <div className="pt-1 flex items-center justify-between text-xs border-t border-slate-100">
                        <span className="text-slate-500">Due {o.deadline}</span>
                        <span className="font-medium text-indigo-600">{o.risk?.active_stage}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* New Order Modal (auto-schedules stages backward from deadline) */}
      {showNewOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">{t(lang, 'newOrder')}</h3>
              <button onClick={() => setShowNewOrder(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-500">
              {pickLang(lang, {
                en: 'Creating an order auto-generates production stages scheduled backward from the deadline.',
                uz: 'Buyurtma yaratilganda barcha ishlab chiqarish bosqichlari muddatdan orqaga qarab avtomatik rejalashtiriladi.',
                ru: 'При создании заказа все этапы производства автоматически рассчитываются назад от даты дедлайна.',
              })}
            </p>
            <form onSubmit={handleCreateOrder} className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">{t(lang, 'client')}</label>
                  <select
                    value={newOrderForm.client}
                    onChange={(e) => setNewOrderForm({ ...newOrderForm, client: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                    required
                  >
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.country})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">{t(lang, 'product')}</label>
                  <select
                    value={newOrderForm.product}
                    onChange={(e) => setNewOrderForm({ ...newOrderForm, product: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                    required
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Qty (pcs)</label>
                  <input
                    type="number"
                    min={50}
                    value={newOrderForm.qty}
                    onChange={(e) => setNewOrderForm({ ...newOrderForm, qty: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Unit Price ($)</label>
                  <input
                    type="number"
                    step="0.05"
                    value={newOrderForm.unit_price}
                    onChange={(e) => setNewOrderForm({ ...newOrderForm, unit_price: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Shade / Color</label>
                  <input
                    type="text"
                    value={newOrderForm.required_material_color}
                    onChange={(e) =>
                      setNewOrderForm({ ...newOrderForm, required_material_color: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Order Date</label>
                  <input
                    type="date"
                    value={newOrderForm.order_date}
                    onChange={(e) => setNewOrderForm({ ...newOrderForm, order_date: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">{t(lang, 'deadline')}</label>
                  <input
                    type="date"
                    value={newOrderForm.deadline}
                    onChange={(e) => setNewOrderForm({ ...newOrderForm, deadline: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                    required
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowNewOrder(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700 cursor-pointer"
                >
                  Create & Auto-Schedule Stages
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CRM Warehouse Stock & Clients Drawer */}
      {showCrmDrawer && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex justify-end">
          <div className="bg-white w-full max-w-2xl h-full overflow-y-auto p-6 space-y-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Boxes className="w-5 h-5 text-indigo-600" />
                {t(lang, 'manageStock')}
              </h3>
              <button onClick={() => setShowCrmDrawer(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Materials Inventory */}
            <div className="space-y-3">
              <h4 className="text-sm font-bold text-slate-800">Warehouse Raw Materials ({materials.length})</h4>
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-3 py-2">Material</th>
                      <th className="px-3 py-2">Color</th>
                      <th className="px-3 py-2">Stock</th>
                      <th className="px-3 py-2">Cost</th>
                      <th className="px-3 py-2">Location</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {materials.map((m) => (
                      <tr key={m.id}>
                        <td className="px-3 py-2 font-medium text-slate-900">{m.type}</td>
                        <td className="px-3 py-2">{m.color}</td>
                        <td className="px-3 py-2 font-semibold">
                          {m.qty} {m.unit}
                        </td>
                        <td className="px-3 py-2">${m.cost_per_unit}</td>
                        <td className="px-3 py-2 text-slate-500">{m.location}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <form onSubmit={handleAddMaterial} className="grid grid-cols-5 gap-2 pt-1 text-xs">
                <input
                  placeholder="Material type"
                  value={matForm.type}
                  onChange={(e) => setMatForm({ ...matForm, type: e.target.value })}
                  className="col-span-2 rounded-lg border border-slate-200 px-2.5 py-1.5"
                />
                <input
                  placeholder="Color"
                  value={matForm.color}
                  onChange={(e) => setMatForm({ ...matForm, color: e.target.value })}
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5"
                />
                <input
                  type="number"
                  placeholder="Qty"
                  value={matForm.qty}
                  onChange={(e) => setMatForm({ ...matForm, qty: e.target.value })}
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-slate-900 text-white font-semibold px-3 py-1.5 cursor-pointer"
                >
                  + Stock
                </button>
              </form>
            </div>

            {/* Clients Directory */}
            <div className="space-y-3 pt-4 border-t border-slate-200">
              <h4 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-indigo-600" />
                Active Buyers & Clients ({clients.length})
              </h4>
              <div className="grid gap-2 sm:grid-cols-2">
                {clients.map((c) => (
                  <div key={c.id} className="rounded-xl border border-slate-200 p-3 text-xs">
                    <div className="font-bold text-slate-900">
                      {c.name} <span className="font-normal text-slate-500">({c.country})</span>
                    </div>
                    <div className="text-slate-500 mt-0.5">{c.contact}</div>
                    <div className="text-indigo-600 font-medium mt-1">Net {c.payment_terms_days} days</div>
                  </div>
                ))}
              </div>
              <form onSubmit={handleAddClient} className="grid grid-cols-4 gap-2 pt-1 text-xs">
                <input
                  placeholder="Buyer company"
                  value={clientForm.name}
                  onChange={(e) => setClientForm({ ...clientForm, name: e.target.value })}
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5"
                />
                <input
                  placeholder="Country"
                  value={clientForm.country}
                  onChange={(e) => setClientForm({ ...clientForm, country: e.target.value })}
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5"
                />
                <input
                  placeholder="Contact"
                  value={clientForm.contact}
                  onChange={(e) => setClientForm({ ...clientForm, contact: e.target.value })}
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 text-white font-semibold px-3 py-1.5 cursor-pointer"
                >
                  + Client
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
