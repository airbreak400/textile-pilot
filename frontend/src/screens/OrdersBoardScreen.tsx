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
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type ColumnDef } from '@tanstack/react-table';
import { addDays, format } from 'date-fns';
import {
  Boxes,
  GripVertical,
  Kanban,
  List,
  Plus,
  Warehouse,
} from 'lucide-react';
import { Controller, useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { api } from '../api';
import { DataTable } from '../components/data-table/DataTable';
import { RichTextEditor } from '../components/editor/RichTextEditor';
import {
  Badge,
  Button,
  Input,
  ModalDialog,
  PillTabs,
  SelectField,
} from '../components/ui/primitives';
import { useAppPreferences } from '../context/AppPreferencesContext';
import { productLabel, riskLabel, statusLabel, t } from '../i18n';
import { daysUntilDate, formatShortDate, formatUsd } from '../lib/utils';
import type { Order } from '../types';

const orderSchema = z.object({
  client: z.coerce.number().min(1, 'Select a client'),
  product: z.coerce.number().min(1, 'Select a product'),
  qty: z.coerce.number().min(50, 'Minimum order quantity is 50 pcs'),
  unit_price: z.coerce.number().positive('Unit price must be > 0'),
  order_date: z.string().min(10, 'Order date required'),
  deadline: z.string().min(10, 'Deadline required'),
  required_material_color: z.string().min(1, 'Color required'),
  notes: z.string().optional(),
});

type OrderFormValues = z.infer<typeof orderSchema>;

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
      className={`rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs transition dark:border-slate-800 dark:bg-[#0D1324] ${
        isDragging ? 'opacity-65 ring-2 ring-indigo-500 z-30 shadow-xl' : 'hover:border-indigo-300'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={onClick}
          className="text-left font-mono text-xs font-bold text-indigo-600 hover:underline cursor-pointer dark:text-indigo-400"
        >
          {order.order_number}
        </button>
        <div className="flex items-center gap-1">
          <Badge variant={riskTone}>{riskLabel(lang, order.risk?.risk_level)}</Badge>
          <span
            {...listeners}
            {...attributes}
            title="Drag to change status"
            className="p-1 text-slate-400 hover:text-slate-700 cursor-grab active:cursor-grabbing dark:hover:text-slate-200"
          >
            <GripVertical className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>

      <div onClick={onClick} className="mt-1.5 space-y-2 cursor-pointer">
        <div>
          <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
            {order.client_name}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            {productLabel(lang, order.product_name, order.product_name_uz)}
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-500">
          <span>
            {order.qty.toLocaleString()} {order.unit}
          </span>
          <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
            {formatUsd(order.qty * Number(order.unit_price))}
          </span>
        </div>

        <div className="space-y-1">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-indigo-500 transition-all"
              style={{
                width: `${order.stages.length ? (doneCount / order.stages.length) * 100 : 0}%`,
              }}
            />
          </div>
          <div className="flex items-center justify-between text-[10px] text-slate-400">
            <span>
              {doneCount}/{order.stages.length} {t(lang, 'stagesLabel')}
            </span>
            <span>
              {t(lang, 'due')} {formatShortDate(order.deadline)}
            </span>
          </div>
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
      className={`flex flex-col rounded-2xl border p-3 min-h-[420px] transition-colors ${
        isOver
          ? 'border-indigo-400 bg-indigo-50/40 dark:border-indigo-500 dark:bg-indigo-500/10'
          : 'border-slate-200/80 bg-slate-50/70 dark:border-slate-800/80 dark:bg-slate-900/40'
      }`}
    >
      <div className="mb-3 flex items-center justify-between px-1">
        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{title}</span>
        <Badge variant="default">{orders.length}</Badge>
      </div>
      <div className="space-y-2.5 flex-1">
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

  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table');
  const [riskFilter, setRiskFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [showNewOrder, setShowNewOrder] = useState(false);
  const [showStockModal, setShowStockModal] = useState(false);

  const [matType, setMatType] = useState('Combed Cotton Interlock 30/1');
  const [matColor, setMatColor] = useState('Navy');
  const [matQty, setMatQty] = useState('250');

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const ordersQuery = useQuery({
    queryKey: ['orders', statusFilter, riskFilter],
    queryFn: () =>
      api.getOrders({
        status: statusFilter,
        risk_level: riskFilter,
      }),
  });

  const clientsQuery = useQuery({ queryKey: ['clients'], queryFn: api.getClients });
  const productsQuery = useQuery({ queryKey: ['products'], queryFn: api.getProducts });
  const materialsQuery = useQuery({ queryKey: ['materials'], queryFn: api.getMaterials });

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<OrderFormValues>({
    resolver: zodResolver(orderSchema) as any,
    defaultValues: {
      client: 1,
      product: 1,
      qty: 2400,
      unit_price: 4.95,
      order_date: format(new Date(), 'yyyy-MM-dd'),
      deadline: format(addDays(new Date(), 14), 'yyyy-MM-dd'),
      required_material_color: 'Navy',
      notes: '<p>Standard OEKO-TEX export packing &amp; metal detector QC.</p>',
    },
  });

  const createOrderMutation = useMutation({
    mutationFn: (vals: OrderFormValues) =>
      api.createOrder({
        ...vals,
        status: 'new',
      }),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['digest'] });
      toast.success(`Created ${created.order_number} and scheduled production stages`);
      setShowNewOrder(false);
      reset();
      navigate(`/orders/${created.id}`);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const moveOrderMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: Order['status'] }) =>
      api.updateOrder(id, { status }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['digest'] });
      toast.success(`${updated.order_number} moved to ${statusLabel(lang, updated.status)}`);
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
      toast.success('Warehouse inventory updated');
    },
  });

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;
    const draggedOrder = active.data.current?.order as Order | undefined;
    const nextStatus = over.id as Order['status'];
    if (draggedOrder && KANBAN_COLUMNS.includes(nextStatus) && draggedOrder.status !== nextStatus) {
      moveOrderMutation.mutate({ id: draggedOrder.id, status: nextStatus });
    }
  };

  const columns = useMemo<ColumnDef<Order>[]>(
    () => [
      {
        accessorKey: 'order_number',
        header: t(lang, 'orderNumber'),
        cell: ({ row }) => (
          <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
            {row.original.order_number}
          </span>
        ),
      },
      {
        accessorKey: 'client_name',
        header: t(lang, 'client'),
        cell: ({ row }) => (
          <div>
            <div className="font-semibold text-slate-900 dark:text-slate-100">
              {row.original.client_name}
            </div>
            <div className="text-[11px] text-slate-400">{row.original.client_country}</div>
          </div>
        ),
      },
      {
        accessorKey: 'product_name',
        header: t(lang, 'product'),
        cell: ({ row }) => (
          <div>
            <div className="font-medium text-slate-800 dark:text-slate-200">
              {productLabel(lang, row.original.product_name, row.original.product_name_uz)}
            </div>
            <div className="text-[11px] text-slate-400">
              {row.original.qty.toLocaleString()} {row.original.unit} ·{' '}
              {formatUsd(row.original.qty * Number(row.original.unit_price))}
            </div>
          </div>
        ),
      },
      {
        accessorKey: 'status',
        header: t(lang, 'status'),
        cell: ({ row }) => <Badge variant="default">{statusLabel(lang, row.original.status)}</Badge>,
      },
      {
        id: 'stages',
        header: t(lang, 'stageProgress'),
        cell: ({ row }) => {
          const st = row.original.stages || [];
          const done = st.filter((s) => s.status === 'done').length;
          const blocked = st.some((s) => s.status === 'blocked');
          return (
            <div className="w-28 space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-mono">
                  {done}/{st.length}
                </span>
                {blocked && <span className="text-rose-500 font-semibold">{t(lang, 'stageBlocked')}</span>}
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full ${blocked ? 'bg-rose-500' : 'bg-indigo-500'}`}
                  style={{ width: `${st.length ? (done / st.length) * 100 : 0}%` }}
                />
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: 'deadline',
        header: t(lang, 'deadline'),
        cell: ({ row }) => {
          const dLeft = daysUntilDate(row.original.deadline);
          return (
            <div>
              <div className="font-medium text-slate-800 dark:text-slate-200">
                {formatShortDate(row.original.deadline)}
              </div>
              {dLeft !== null && (
                <div
                  className={`text-[11px] ${
                    dLeft < 0 ? 'text-slate-400' : dLeft <= 5 ? 'text-rose-500 font-medium' : 'text-slate-400'
                  }`}
                >
                  {dLeft < 0
                    ? `${Math.abs(dLeft)} ${t(lang, 'daysAgo')}`
                    : `${t(lang, 'inDays')} ${dLeft}${t(lang, 'daysShort')}`}
                </div>
              )}
            </div>
          );
        },
      },
      {
        id: 'risk',
        header: t(lang, 'risk'),
        accessorFn: (r) => r.risk?.buffer_hours ?? 999,
        cell: ({ row }) => {
          const r = row.original.risk;
          if (!r) return '—';
          const v = r.risk_level === 'high' ? 'rose' : r.risk_level === 'medium' ? 'amber' : 'emerald';
          return (
            <div className="flex flex-col items-start gap-0.5">
              <Badge variant={v}>{riskLabel(lang, r.risk_level)}</Badge>
              <span className="text-[10px] font-mono text-slate-400">
                {r.buffer_hours > 0 ? `+${r.buffer_hours}${t(lang, 'hoursShort')}` : `${r.buffer_hours}${t(lang, 'hoursShort')}`}{' '}
                {t(lang, 'buffer').toLowerCase()}
              </span>
            </div>
          );
        },
      },
    ],
    [lang]
  );

  const orders = ordersQuery.data || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            {t(lang, 'navOrders')}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t(lang, 'ordersSubtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <PillTabs
            layoutId="orders-view-tabs"
            active={viewMode}
            onChange={setViewMode}
            tabs={[
              { id: 'table', label: t(lang, 'viewTable'), icon: <List className="w-3.5 h-3.5" /> },
              {
                id: 'kanban',
                label: t(lang, 'viewKanban'),
                icon: <Kanban className="w-3.5 h-3.5" />,
                count: orders.length,
              },
            ]}
          />
          <Button variant="outline" onClick={() => setShowStockModal(true)}>
            <Warehouse className="w-3.5 h-3.5" />
            {t(lang, 'warehouse')} ({(materialsQuery.data || []).length})
          </Button>
          <Button variant="primary" onClick={() => setShowNewOrder(true)}>
            <Plus className="w-3.5 h-3.5" />
            {t(lang, 'newOrder')}
          </Button>
        </div>
      </div>

      {/* View Surface */}
      {viewMode === 'table' ? (
        <DataTable
          data={orders}
          columns={columns}
          fuseKeys={['order_number', 'client_name', 'client_country', 'product_name', 'status']}
          searchPlaceholder={t(lang, 'ordersSearchPlaceholder')}
          onRowClick={(ord) => navigate(`/orders/${ord.id}`)}
          toolbarRight={
            <>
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
            </>
          }
        />
      ) : (
        <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {KANBAN_COLUMNS.map((col) => (
              <KanbanColumn
                key={col}
                status={col}
                title={statusLabel(lang, col)}
                orders={orders.filter((o) => o.status === col)}
                lang={lang}
                onSelectOrder={(id) => navigate(`/orders/${id}`)}
              />
            ))}
          </div>
        </DndContext>
      )}

      {/* New Order Modal (React Hook Form + Zod + Tiptap) */}
      <ModalDialog
        open={showNewOrder}
        onOpenChange={setShowNewOrder}
        title={t(lang, 'newOrder')}
        description={t(lang, 'newOrderDesc')}
        maxWidthClass="max-w-xl"
      >
        <form
          onSubmit={handleSubmit((vals) => createOrderMutation.mutate(vals))}
          className="space-y-3.5 text-xs"
        >
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'buyerClient')}</label>
              <SelectField {...register('client')}>
                {(clientsQuery.data || []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.country})
                  </option>
                ))}
              </SelectField>
              {errors.client && <p className="text-rose-500 mt-1">{errors.client.message}</p>}
            </div>
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'productSpec')}</label>
              <SelectField {...register('product')}>
                {(productsQuery.data || []).map((p) => (
                  <option key={p.id} value={p.id}>
                    {productLabel(lang, p.name, p.name_uz)} ({p.gsm} GSM)
                  </option>
                ))}
              </SelectField>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'quantityPcs')}</label>
              <Input type="number" {...register('qty')} />
              {errors.qty && <p className="text-rose-500 mt-1">{errors.qty.message}</p>}
            </div>
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'unitPriceUsd')}</label>
              <Input type="number" step="0.05" {...register('unit_price')} />
              {errors.unit_price && <p className="text-rose-500 mt-1">{errors.unit_price.message}</p>}
            </div>
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'fabricColorway')}</label>
              <Input {...register('required_material_color')} />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'orderDate')}</label>
              <Input type="date" {...register('order_date')} />
            </div>
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'exportDeadline')}</label>
              <Input type="date" {...register('deadline')} />
            </div>
          </div>

          <div>
            <label className="block font-semibold mb-1">{t(lang, 'productionNotes')}</label>
            <Controller
              name="notes"
              control={control}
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

      {/* Warehouse Stock Modal */}
      <ModalDialog
        open={showStockModal}
        onOpenChange={setShowStockModal}
        title={t(lang, 'warehouseTitle')}
        description={t(lang, 'warehouseDesc')}
        maxWidthClass="max-w-xl"
      >
        <div className="space-y-4 text-xs">
          <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-60 overflow-y-auto">
            {(materialsQuery.data || []).map((m) => (
              <div key={m.id} className="py-2.5 flex items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-slate-900 dark:text-slate-100">
                    {m.type} · <span className="text-indigo-500">{m.color}</span>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {m.grade} · {m.location}
                  </div>
                </div>
                <Badge variant="indigo">
                  {Number(m.qty).toLocaleString()} {m.unit}
                </Badge>
              </div>
            ))}
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-3 space-y-2.5">
            <div className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Boxes className="w-3.5 h-3.5 text-indigo-500" />
              {t(lang, 'receiveMaterialLot')}
            </div>
            <div className="grid sm:grid-cols-3 gap-2">
              <Input value={matType} onChange={(e) => setMatType(e.target.value)} placeholder={t(lang, 'defaultFabricYarn')} />
              <Input value={matColor} onChange={(e) => setMatColor(e.target.value)} placeholder={t(lang, 'colorShade')} />
              <Input type="number" value={matQty} onChange={(e) => setMatQty(e.target.value)} placeholder={t(lang, 'qty')} />
            </div>
            <div className="flex justify-end">
              <Button
                type="button"
                variant="secondary"
                onClick={() => addMaterialMutation.mutate()}
                disabled={addMaterialMutation.isPending}
              >
                {t(lang, 'addStockLot')}
              </Button>
            </div>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}
