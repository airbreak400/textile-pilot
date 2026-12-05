import { useMemo, useState } from 'react';
import {
  DndContext,
  type DragEndEvent,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { type EventClickArg, type EventDropArg } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import listPlugin from '@fullcalendar/list';
import FullCalendar from '@fullcalendar/react';
import timeGridPlugin from '@fullcalendar/timegrid';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { addDays, format } from 'date-fns';
import { Calendar, GripVertical, Kanban, List, Plus, Search, Warehouse } from 'lucide-react';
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
import { productLabel, riskLabel, stageNameLabel, statusLabel, t } from '../i18n';
import { daysUntilDate, formatShortDate, formatUsd } from '../lib/utils';
import type { Order } from '../types';

const orderSchema = z.object({
  client: z.coerce.number().min(1),
  product: z.coerce.number().min(1),
  qty: z.coerce.number().min(50),
  unit_price: z.coerce.number().positive(),
  order_date: z.string().min(10),
  deadline: z.string().min(10),
  required_material_color: z.string().min(1),
  notes: z.string().optional(),
});
type OrderFormValues = z.infer<typeof orderSchema>;

const clientSchema = z.object({
  name: z.string().min(2),
  country: z.string().min(2),
  contact: z.string().min(2),
  payment_terms_days: z.coerce.number().min(0),
});
type ClientFormValues = z.infer<typeof clientSchema>;

const KANBAN_COLUMNS: Order['status'][] = ['new', 'in_production', 'shipped', 'delivered'];

function DraggableOrderCard({
  order,
  lang,
  onClick,
}: {
  order: Order;
  lang: 'en' | 'uz' | 'ru';
  onClick: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `order-${order.id}`,
    data: { order },
  });

  const style = transform ? { transform: CSS.Translate.toString(transform) } : undefined;
  const doneCount = order.stages.filter((s) => s.status === 'done').length;
  const riskTone =
    order.risk?.risk_level === 'high'
      ? 'rose'
      : order.risk?.risk_level === 'medium'
      ? 'amber'
      : 'emerald';

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`rounded-xl border border-slate-200/90 bg-white p-3.5 transition dark:border-slate-800 dark:bg-slate-900 ${
        isDragging ? 'opacity-60 ring-1 ring-slate-400 z-30 shadow-lg' : 'hover:border-slate-300'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onClick}
          className="font-mono text-xs font-medium text-slate-900 hover:underline cursor-pointer dark:text-white"
        >
          {order.order_number}
        </button>
        <div className="flex items-center gap-1">
          <Badge variant={riskTone}>{riskLabel(lang, order.risk?.risk_level)}</Badge>
          <span
            {...listeners}
            {...attributes}
            className="p-0.5 text-slate-400 hover:text-slate-700 cursor-grab active:cursor-grabbing dark:hover:text-slate-200"
          >
            <GripVertical className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>

      <div onClick={onClick} className="mt-2 space-y-2 cursor-pointer">
        <div>
          <div className="text-xs font-medium text-slate-800 dark:text-slate-200">
            {order.client_name}
          </div>
          <div className="text-[11px] text-slate-400 truncate">
            {productLabel(lang, order.product_name, order.product_name_uz)}
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-400">
          <span>
            {doneCount}/{order.stages.length} {t(lang, 'stagesLabel')}
          </span>
          <span>{formatShortDate(order.deadline)}</span>
        </div>
      </div>
    </div>
  );
}

function KanbanColumn({
  status,
  title,
  orders,
  lang,
  onSelectOrder,
}: {
  status: Order['status'];
  title: string;
  orders: Order[];
  lang: 'en' | 'uz' | 'ru';
  onSelectOrder: (id: number) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });

  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col rounded-xl border p-2.5 min-h-[380px] transition-colors ${
        isOver
          ? 'border-slate-400 bg-slate-50 dark:border-slate-600 dark:bg-slate-900/80'
          : 'border-slate-200/70 bg-slate-50/50 dark:border-slate-800/80 dark:bg-slate-900/30'
      }`}
    >
      <div className="mb-2.5 flex items-center justify-between px-1">
        <span className="text-xs font-medium text-slate-700 dark:text-slate-300">{title}</span>
        <span className="text-[11px] font-mono text-slate-400">{orders.length}</span>
      </div>
      <div className="space-y-2 flex-1">
        {orders.map((ord) => (
          <DraggableOrderCard
            key={ord.id}
            order={ord}
            lang={lang}
            onClick={() => onSelectOrder(ord.id)}
          />
        ))}
      </div>
    </div>
  );
}

export function OrdersBoardScreen() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { lang } = useAppPreferences();

  const [viewMode, setViewMode] = useState<'table' | 'kanban' | 'calendar'>('table');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [riskFilter, setRiskFilter] = useState('');

  const [showNewOrder, setShowNewOrder] = useState(false);
  const [showStockModal, setShowStockModal] = useState(false);
  const [stockTab, setStockTab] = useState<'materials' | 'clients'>('materials');

  const [matType, setMatType] = useState('Combed Cotton Interlock 30/1');
  const [matColor, setMatColor] = useState('Navy');
  const [matQty, setMatQty] = useState('250');

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const ordersQuery = useQuery({
    queryKey: ['orders', statusFilter, riskFilter],
    queryFn: () => api.getOrders({ status: statusFilter, risk_level: riskFilter }),
  });
  const clientsQuery = useQuery({ queryKey: ['clients'], queryFn: api.getClients });
  const productsQuery = useQuery({ queryKey: ['products'], queryFn: api.getProducts });
  const materialsQuery = useQuery({ queryKey: ['materials'], queryFn: api.getMaterials });

  const orderForm = useForm<OrderFormValues>({
    resolver: zodResolver(orderSchema) as any,
    defaultValues: {
      client: 1,
      product: 1,
      qty: 2400,
      unit_price: 4.95,
      order_date: format(new Date(), 'yyyy-MM-dd'),
      deadline: format(addDays(new Date(), 14), 'yyyy-MM-dd'),
      required_material_color: 'Navy',
      notes: '',
    },
  });

  const clientForm = useForm<ClientFormValues>({
    resolver: zodResolver(clientSchema) as any,
    defaultValues: {
      name: '',
      country: 'Poland',
      contact: '',
      payment_terms_days: 20,
    },
  });

  const createOrderMutation = useMutation({
    mutationFn: (vals: OrderFormValues) => api.createOrder({ ...vals, status: 'new' }),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['digest'] });
      toast.success(created.order_number);
      setShowNewOrder(false);
      orderForm.reset();
      navigate(`/orders/${created.id}`);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateOrderMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Order> }) => api.updateOrder(id, data),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['digest'] });
      toast.success(updated.order_number);
    },
  });

  const addMaterialMutation = useMutation({
    mutationFn: () =>
      api.createMaterial({
        type: matType,
        color: matColor,
        grade: 'Grade A',
        qty: Number(matQty),
        unit: 'kg',
        cost_per_unit: 4.15,
        location: 'Warehouse A',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['materials'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['digest'] });
      toast.success(t(lang, 'save'));
    },
  });

  const addClientMutation = useMutation({
    mutationFn: (vals: ClientFormValues) => api.createClient(vals),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      toast.success(t(lang, 'save'));
      clientForm.reset();
    },
  });

  const filteredOrders = useMemo(() => {
    const list = ordersQuery.data || [];
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (o) =>
        o.order_number.toLowerCase().includes(q) ||
        o.client_name.toLowerCase().includes(q) ||
        o.product_name.toLowerCase().includes(q)
    );
  }, [ordersQuery.data, search]);

  const calendarEvents = useMemo(() => {
    const events: any[] = [];
    filteredOrders.forEach((ord) => {
      events.push({
        id: `dl-${ord.id}`,
        title: `${ord.order_number} · ${ord.client_name}`,
        start: ord.deadline,
        allDay: true,
        editable: true,
        backgroundColor:
          ord.risk?.risk_level === 'high'
            ? '#e11d48'
            : ord.risk?.risk_level === 'medium'
            ? '#d97706'
            : '#0f172a',
        extendedProps: { orderId: ord.id, isDeadline: true },
      });

      if (ord.status === 'new' || ord.status === 'in_production') {
        ord.stages.forEach((st) => {
          events.push({
            id: `st-${st.id}`,
            title: `${ord.order_number}: ${stageNameLabel(lang, st.name, st.name_uz)}`,
            start: st.planned_start,
            end: st.planned_end,
            editable: false,
            backgroundColor: st.status === 'blocked' ? '#f43f5e' : '#6366f1',
            extendedProps: { orderId: ord.id, isDeadline: false },
          });
        });
      }
    });
    return events;
  }, [filteredOrders, lang]);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;
    const draggedOrder = active.data.current?.order as Order | undefined;
    const nextStatus = over.id as Order['status'];
    if (draggedOrder && KANBAN_COLUMNS.includes(nextStatus) && draggedOrder.status !== nextStatus) {
      updateOrderMutation.mutate({ id: draggedOrder.id, data: { status: nextStatus } });
    }
  };

  const handleEventClick = (arg: EventClickArg) => {
    const orderId = arg.event.extendedProps?.orderId;
    if (orderId) navigate(`/orders/${orderId}`);
  };

  const handleEventDrop = (arg: EventDropArg) => {
    const { orderId, isDeadline } = arg.event.extendedProps || {};
    if (orderId && isDeadline && arg.event.startStr) {
      updateOrderMutation.mutate({
        id: orderId,
        data: { deadline: arg.event.startStr.slice(0, 10) },
      });
    }
  };

  return (
    <div className="space-y-6 min-w-0">
      {/* Clean Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          {t(lang, 'navOrders')}
        </h2>

        <div className="flex flex-wrap items-center gap-2">
          <SegmentedTabs
            active={viewMode}
            onChange={setViewMode}
            tabs={[
              { id: 'table', label: t(lang, 'viewTable'), icon: <List className="w-3.5 h-3.5" /> },
              {
                id: 'kanban',
                label: t(lang, 'viewKanban'),
                icon: <Kanban className="w-3.5 h-3.5" />,
              },
              {
                id: 'calendar',
                label: t(lang, 'navCalendar'),
                icon: <Calendar className="w-3.5 h-3.5" />,
              },
            ]}
          />
          <Button variant="outline" onClick={() => setShowStockModal(true)}>
            <Warehouse className="w-3.5 h-3.5" />
            {t(lang, 'warehouse')}
          </Button>
          <Button variant="primary" onClick={() => setShowNewOrder(true)}>
            <Plus className="w-3.5 h-3.5" />
            {t(lang, 'newOrder')}
          </Button>
        </div>
      </div>

      {/* Compact Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[180px] max-w-xs">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t(lang, 'ordersSearchPlaceholder')}
            className="pl-8"
          />
        </div>
        <SelectField
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-36"
        >
          <option value="">{t(lang, 'allStatuses')}</option>
          <option value="new">{t(lang, 'statusNew')}</option>
          <option value="in_production">{t(lang, 'statusInProduction')}</option>
          <option value="shipped">{t(lang, 'statusShipped')}</option>
          <option value="delivered">{t(lang, 'statusDelivered')}</option>
        </SelectField>
        <SelectField
          value={riskFilter}
          onChange={(e) => setRiskFilter(e.target.value)}
          className="w-32"
        >
          <option value="">{t(lang, 'allRisks')}</option>
          <option value="high">{t(lang, 'riskHigh')}</option>
          <option value="medium">{t(lang, 'riskMedium')}</option>
          <option value="low">{t(lang, 'riskLow')}</option>
        </SelectField>
      </div>

      {/* View 1: Minimalist Table */}
      {viewMode === 'table' && (
        <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-slate-400 dark:border-slate-800">
                <th className="px-4 py-2.5 font-medium">{t(lang, 'orderNumber')}</th>
                <th className="px-4 py-2.5 font-medium">{t(lang, 'client')}</th>
                <th className="px-4 py-2.5 font-medium">{t(lang, 'product')}</th>
                <th className="px-4 py-2.5 font-medium">{t(lang, 'stageProgress')}</th>
                <th className="px-4 py-2.5 font-medium">{t(lang, 'deadline')}</th>
                <th className="px-4 py-2.5 font-medium">{t(lang, 'risk')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {filteredOrders.map((ord) => {
                const done = ord.stages.filter((s) => s.status === 'done').length;
                const blocked = ord.stages.some((s) => s.status === 'blocked');
                const dLeft = daysUntilDate(ord.deadline);
                const rTone =
                  ord.risk?.risk_level === 'high'
                    ? 'rose'
                    : ord.risk?.risk_level === 'medium'
                    ? 'amber'
                    : 'emerald';

                return (
                  <tr
                    key={ord.id}
                    onClick={() => navigate(`/orders/${ord.id}`)}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-900/50 cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3 font-mono font-medium text-slate-900 dark:text-white">
                      {ord.order_number}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-800 dark:text-slate-200">
                        {ord.client_name}
                      </div>
                      <div className="text-[11px] text-slate-400">{ord.client_country}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-slate-700 dark:text-slate-300">
                        {productLabel(lang, ord.product_name, ord.product_name_uz)}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono">
                        {ord.qty.toLocaleString()} {ord.unit} ·{' '}
                        {formatUsd(ord.qty * Number(ord.unit_price))}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="w-24 space-y-1">
                        <div className="flex justify-between text-[11px] font-mono text-slate-500">
                          <span>
                            {done}/{ord.stages.length}
                          </span>
                          {blocked && (
                            <span className="text-rose-500">{t(lang, 'stageBlocked')}</span>
                          )}
                        </div>
                        <div className="h-1 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              blocked ? 'bg-rose-500' : 'bg-slate-900 dark:bg-slate-200'
                            }`}
                            style={{
                              width: `${ord.stages.length ? (done / ord.stages.length) * 100 : 0}%`,
                            }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-slate-700 dark:text-slate-300">
                        {formatShortDate(ord.deadline)}
                      </div>
                      {dLeft !== null && (
                        <div className="text-[11px] text-slate-400">
                          {dLeft < 0
                            ? `${Math.abs(dLeft)}${t(lang, 'daysAgo')}`
                            : `${t(lang, 'inDays')} ${dLeft}${t(lang, 'daysShort')}`}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={rTone}>{riskLabel(lang, ord.risk?.risk_level)}</Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* View 2: dnd-kit Kanban Board */}
      {viewMode === 'kanban' && (
        <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {KANBAN_COLUMNS.map((col) => (
              <KanbanColumn
                key={col}
                status={col}
                title={statusLabel(lang, col)}
                orders={filteredOrders.filter((o) => o.status === col)}
                lang={lang}
                onSelectOrder={(id) => navigate(`/orders/${id}`)}
              />
            ))}
          </div>
        </DndContext>
      )}

      {/* View 3: FullCalendar Production Schedule */}
      {viewMode === 'calendar' && (
        <div className="rounded-xl border border-slate-200/80 p-4 dark:border-slate-800">
          <FullCalendar
            key={lang}
            plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin, listPlugin]}
            initialView="dayGridMonth"
            locale={lang}
            buttonText={{
              today: t(lang, 'fcToday'),
              month: t(lang, 'fcMonth'),
              week: t(lang, 'fcWeek'),
              list: t(lang, 'fcList'),
            }}
            headerToolbar={{
              left: 'prev,next today',
              center: 'title',
              right: 'dayGridMonth,timeGridWeek,listWeek',
            }}
            events={calendarEvents}
            editable
            dayMaxEvents={3}
            height={580}
            eventClick={handleEventClick}
            eventDrop={handleEventDrop}
          />
        </div>
      )}

      {/* New Order Modal (React Hook Form + Zod + Tiptap) */}
      <ModalDialog
        open={showNewOrder}
        onOpenChange={setShowNewOrder}
        title={t(lang, 'newOrder')}
        description={t(lang, 'newOrderDesc')}
        maxWidthClass="max-w-lg"
      >
        <form
          onSubmit={orderForm.handleSubmit((vals) => createOrderMutation.mutate(vals))}
          className="space-y-3 text-xs"
        >
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-500 mb-1">{t(lang, 'buyerClient')}</label>
              <SelectField {...orderForm.register('client')}>
                {(clientsQuery.data || []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.country})
                  </option>
                ))}
              </SelectField>
            </div>
            <div>
              <label className="block text-slate-500 mb-1">{t(lang, 'productSpec')}</label>
              <SelectField {...orderForm.register('product')}>
                {(productsQuery.data || []).map((p) => (
                  <option key={p.id} value={p.id}>
                    {productLabel(lang, p.name, p.name_uz)}
                  </option>
                ))}
              </SelectField>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-500 mb-1">{t(lang, 'quantityPcs')}</label>
              <Input type="number" {...orderForm.register('qty')} />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">{t(lang, 'unitPriceUsd')}</label>
              <Input type="number" step="0.05" {...orderForm.register('unit_price')} />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">{t(lang, 'fabricColorway')}</label>
              <Input {...orderForm.register('required_material_color')} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-500 mb-1">{t(lang, 'orderDate')}</label>
              <Input type="date" {...orderForm.register('order_date')} />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">{t(lang, 'exportDeadline')}</label>
              <Input type="date" {...orderForm.register('deadline')} />
            </div>
          </div>

          <div>
            <label className="block text-slate-500 mb-1">{t(lang, 'productionNotes')}</label>
            <Controller
              name="notes"
              control={orderForm.control}
              render={({ field }) => (
                <RichTextEditor value={field.value || ''} onChange={field.onChange} />
              )}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setShowNewOrder(false)}>
              {t(lang, 'cancel')}
            </Button>
            <Button type="submit" variant="primary" disabled={createOrderMutation.isPending}>
              {createOrderMutation.isPending ? t(lang, 'scheduling') : t(lang, 'createScheduleOrder')}
            </Button>
          </div>
        </form>
      </ModalDialog>

      {/* Stock & Clients Modal */}
      <ModalDialog
        open={showStockModal}
        onOpenChange={setShowStockModal}
        title={t(lang, 'warehouseTitle')}
        maxWidthClass="max-w-lg"
      >
        <div className="space-y-4 text-xs">
          <SegmentedTabs
            active={stockTab}
            onChange={setStockTab}
            tabs={[
              {
                id: 'materials',
                label: t(lang, 'warehouse'),
                count: (materialsQuery.data || []).length,
              },
              {
                id: 'clients',
                label: t(lang, 'client'),
                count: (clientsQuery.data || []).length,
              },
            ]}
          />

          {stockTab === 'materials' ? (
            <>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-56 overflow-y-auto">
                {(materialsQuery.data || []).map((m) => (
                  <div key={m.id} className="py-2 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {m.type} · {m.color}
                      </div>
                      <div className="text-[11px] text-slate-400">{m.location}</div>
                    </div>
                    <span className="font-mono text-slate-600 dark:text-slate-300">
                      {Number(m.qty).toLocaleString()} {m.unit}
                    </span>
                  </div>
                ))}
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-2">
                <div className="grid grid-cols-3 gap-2">
                  <Input value={matType} onChange={(e) => setMatType(e.target.value)} />
                  <Input value={matColor} onChange={(e) => setMatColor(e.target.value)} />
                  <Input type="number" value={matQty} onChange={(e) => setMatQty(e.target.value)} />
                </div>
                <div className="flex justify-end">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => addMaterialMutation.mutate()}
                  >
                    {t(lang, 'addStockLot')}
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-52 overflow-y-auto">
                {(clientsQuery.data || []).map((c) => (
                  <div key={c.id} className="py-2 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {c.name} ({c.country})
                      </div>
                      <div className="text-[11px] text-slate-400">{c.contact}</div>
                    </div>
                    <span className="font-mono text-slate-400">Net {c.payment_terms_days}d</span>
                  </div>
                ))}
              </div>

              <form
                onSubmit={clientForm.handleSubmit((vals) => addClientMutation.mutate(vals))}
                className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-2"
              >
                <div className="grid grid-cols-2 gap-2">
                  <Input {...clientForm.register('name')} placeholder={t(lang, 'companyName')} />
                  <Input {...clientForm.register('country')} placeholder={t(lang, 'country')} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Input {...clientForm.register('contact')} placeholder={t(lang, 'primaryBuyer')} />
                  <Input
                    type="number"
                    {...clientForm.register('payment_terms_days')}
                    placeholder="Net days"
                  />
                </div>
                <div className="flex justify-end">
                  <Button type="submit" variant="secondary">
                    {t(lang, 'save')}
                  </Button>
                </div>
              </form>
            </>
          )}
        </div>
      </ModalDialog>
    </div>
  );
}
