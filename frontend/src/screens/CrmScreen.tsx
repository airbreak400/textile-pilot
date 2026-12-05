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
  ArrowRight,
  Building2,
  Globe2,
  GripVertical,
  Kanban,
  Mail,
  Phone,
  Plus,
  Rocket,
  Users,
} from 'lucide-react';
import { Controller, useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toast } from 'sonner';
import { z } from 'zod';
import { api } from '../api';
import { DataTable } from '../components/data-table/DataTable';
import { RichTextEditor } from '../components/editor/RichTextEditor';
import { SupplyChainMap } from '../components/maps/SupplyChainMap';
import { NumberTicker, SpotlightCard } from '../components/ui/magic';
import {
  Badge,
  Button,
  Input,
  ModalDialog,
  PillTabs,
  SelectField,
} from '../components/ui/primitives';
import { useAppPreferences } from '../context/AppPreferencesContext';
import { clientTierLabel, dealStageLabel, productLabel, t } from '../i18n';
import { formatShortDate, formatUsd } from '../lib/utils';
import type { Client, CrmDeal, DealStage } from '../types';

const PIPELINE_STAGES: { id: DealStage; label: string; prob: number }[] = [
  { id: 'lead', label: 'Inbound Lead', prob: 25 },
  { id: 'sample_sent', label: 'Sample & Tech Pack', prob: 45 },
  { id: 'negotiation', label: 'Pricing & MOQ', prob: 65 },
  { id: 'contract', label: 'Contract & LC', prob: 85 },
  { id: 'won', label: 'Closed Won', prob: 100 },
];

const dealSchema = z.object({
  title: z.string().min(3, 'Deal title is required'),
  buyer_company: z.string().min(2, 'Buyer company required'),
  buyer_country: z.string().min(2, 'Country required'),
  contact_person: z.string().min(2, 'Contact person required'),
  contact_email: z.string().email('Valid email required'),
  product: z.coerce.number().optional(),
  stage: z.enum(['lead', 'sample_sent', 'negotiation', 'contract', 'won', 'lost']),
  priority: z.enum(['high', 'medium', 'low']),
  estimated_qty: z.coerce.number().min(100),
  estimated_value_usd: z.coerce.number().positive(),
  probability_pct: z.coerce.number().min(0).max(100),
  expected_close_date: z.string().min(10),
  next_action: z.string().optional(),
  notes_html: z.string().optional(),
});
type DealFormValues = z.infer<typeof dealSchema>;

const clientSchema = z.object({
  name: z.string().min(2, 'Company name required'),
  country: z.string().min(2),
  city: z.string().min(2),
  contact: z.string().min(2),
  email: z.string().email('Valid email required'),
  phone: z.string().min(4),
  company_tier: z.enum(['vip', 'enterprise', 'growth', 'prospect']),
  payment_terms_days: z.coerce.number().min(0).max(120),
  annual_volume_usd: z.coerce.number().min(0),
});
type ClientFormValues = z.infer<typeof clientSchema>;

function DraggableDealCard({
  deal,
  lang,
  onInspect,
  onConvert,
  isConverting,
}: {
  deal: CrmDeal;
  lang: 'en' | 'uz' | 'ru';
  onInspect: () => void;
  onConvert: () => void;
  isConverting: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `deal-${deal.id}`,
    data: { deal },
  });

  const style = transform ? { transform: CSS.Translate.toString(transform) } : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs transition dark:border-slate-800 dark:bg-[#0D1324] ${
        isDragging ? 'opacity-65 ring-2 ring-indigo-500 z-30 shadow-xl' : 'hover:border-indigo-300'
      }`}
    >
      <div className="flex items-start justify-between gap-1.5">
        <Badge
          variant={
            deal.priority === 'high' ? 'rose' : deal.priority === 'medium' ? 'indigo' : 'default'
          }
        >
          {deal.buyer_country}
        </Badge>
        <span
          {...listeners}
          {...attributes}
          title="Drag deal to stage"
          className="p-1 text-slate-400 hover:text-slate-700 cursor-grab active:cursor-grabbing dark:hover:text-slate-200"
        >
          <GripVertical className="w-3.5 h-3.5" />
        </span>
      </div>

      <div onClick={onInspect} className="mt-2 space-y-2 cursor-pointer">
        <div>
          <div className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-snug">
            {deal.title}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            {deal.buyer_company} · {deal.contact_person}
          </div>
        </div>

        <div className="flex items-center justify-between text-xs pt-1">
          <span className="font-mono font-extrabold text-emerald-600 dark:text-emerald-400">
            {formatUsd(deal.estimated_value_usd)}
          </span>
          <span className="font-mono text-[11px] text-slate-400">
            {deal.probability_pct}% · {deal.estimated_qty.toLocaleString()} {t(lang, 'pcs')}
          </span>
        </div>

        {deal.next_action && (
          <div className="rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-600 dark:bg-slate-900/80 dark:text-slate-300 line-clamp-2">
            {t(lang, 'nextPrefix')}: {deal.next_action}
          </div>
        )}
      </div>

      <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
        <span className="text-[10px] text-slate-400">
          {t(lang, 'closePrefix')} {formatShortDate(deal.expected_close_date)}
        </span>
        {deal.converted_order_number ? (
          <Badge variant="emerald">{deal.converted_order_number}</Badge>
        ) : (
          <button
            type="button"
            disabled={isConverting}
            onClick={onConvert}
            className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:text-indigo-500 cursor-pointer dark:text-indigo-400"
          >
            <Rocket className="w-3 h-3" />
            {t(lang, 'convertOrder')}
          </button>
        )}
      </div>
    </div>
  );
}

function DealStageColumn({
  stage,
  label,
  deals,
  lang,
  onInspect,
  onConvert,
  isConverting,
}: {
  stage: DealStage;
  label: string;
  deals: CrmDeal[];
  lang: 'en' | 'uz' | 'ru';
  onInspect: (d: CrmDeal) => void;
  onConvert: (d: CrmDeal) => void;
  isConverting: boolean;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  const total = deals.reduce((s, d) => s + Number(d.estimated_value_usd || 0), 0);

  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col rounded-2xl border p-3 min-h-[440px] transition-colors ${
        isOver
          ? 'border-indigo-400 bg-indigo-50/40 dark:border-indigo-500 dark:bg-indigo-500/10'
          : 'border-slate-200/80 bg-slate-50/70 dark:border-slate-800/80 dark:bg-slate-900/40'
      }`}
    >
      <div className="mb-3 px-1 space-y-0.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{label}</span>
          <Badge variant="default">{deals.length}</Badge>
        </div>
        <div className="font-mono text-[11px] font-semibold text-slate-400">
          {formatUsd(total)}
        </div>
      </div>
      <div className="space-y-2.5 flex-1">
        {deals.map((d) => (
          <DraggableDealCard
            key={d.id}
            deal={d}
            lang={lang}
            onInspect={() => onInspect(d)}
            onConvert={() => onConvert(d)}
            isConverting={isConverting}
          />
        ))}
      </div>
    </div>
  );
}

export function CrmScreen() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { lang, factory } = useAppPreferences();

  const [tab, setTab] = useState<'pipeline' | 'clients' | 'corridors'>('pipeline');
  const [showNewDeal, setShowNewDeal] = useState(false);
  const [showNewClient, setShowNewClient] = useState(false);
  const [selectedDeal, setSelectedDeal] = useState<CrmDeal | null>(null);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const dealsQuery = useQuery({ queryKey: ['crm-deals'], queryFn: api.getCrmDeals });
  const clientsQuery = useQuery({ queryKey: ['clients'], queryFn: api.getClients });
  const productsQuery = useQuery({ queryKey: ['products'], queryFn: api.getProducts });

  const dealForm = useForm<DealFormValues>({
    resolver: zodResolver(dealSchema) as any,
    defaultValues: {
      title: 'AW27 Organic Cotton Kids Capsule',
      buyer_company: 'Nordic Kids Stockholm',
      buyer_country: 'Sweden',
      contact_person: 'Astrid Lindholm',
      contact_email: 'astrid@nordickids.se',
      product: 1,
      stage: 'sample_sent',
      priority: 'high',
      estimated_qty: 4000,
      estimated_value_usd: 19800,
      probability_pct: 50,
      expected_close_date: format(addDays(new Date(), 12), 'yyyy-MM-dd'),
      next_action: 'Dispatch OEKO-TEX interlock lab-dips via DHL',
      notes_html: '<p>Buyer requires duty-free <strong>GSP+ Rex declaration</strong> and FSC polybag alternatives.</p>',
    },
  });

  const clientForm = useForm<ClientFormValues>({
    resolver: zodResolver(clientSchema) as any,
    defaultValues: {
      name: '',
      country: 'Germany',
      city: 'Hamburg',
      contact: '',
      email: '',
      phone: '+49 ',
      company_tier: 'growth',
      payment_terms_days: 30,
      annual_volume_usd: 95000,
    },
  });

  const createDealMutation = useMutation({
    mutationFn: (vals: DealFormValues) => api.createCrmDeal(vals),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['crm-deals'] });
      toast.success(`Added deal "${created.title}" to pipeline`);
      setShowNewDeal(false);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const moveDealMutation = useMutation({
    mutationFn: ({
      id,
      stage,
      probability_pct,
    }: {
      id: number;
      stage: DealStage;
      probability_pct: number;
    }) => api.updateCrmDeal(id, { stage, probability_pct }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['crm-deals'] });
      toast.success(`Moved "${updated.buyer_company}" to ${updated.stage.replace('_', ' ')}`);
    },
  });

  const convertMutation = useMutation({
    mutationFn: (dealId: number) => api.convertDealToOrder(dealId),
    onSuccess: ({ order }) => {
      queryClient.invalidateQueries({ queryKey: ['crm-deals'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['digest'] });
      toast.success(`Converted deal into production order ${order.order_number}!`);
      setSelectedDeal(null);
      navigate(`/orders/${order.id}`);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const createClientMutation = useMutation({
    mutationFn: (vals: ClientFormValues) =>
      api.createClient({
        ...vals,
        latitude: 53.5511,
        longitude: 9.9937,
      }),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      toast.success(`Added buyer account ${created.name}`);
      setShowNewClient(false);
      clientForm.reset();
    },
  });

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;
    const draggedDeal = active.data.current?.deal as CrmDeal | undefined;
    const targetStageObj = PIPELINE_STAGES.find((s) => s.id === over.id);
    if (draggedDeal && targetStageObj && draggedDeal.stage !== targetStageObj.id) {
      moveDealMutation.mutate({
        id: draggedDeal.id,
        stage: targetStageObj.id,
        probability_pct: targetStageObj.prob,
      });
    }
  };

  const deals = dealsQuery.data || [];
  const clients = clientsQuery.data || [];

  const totalPipeline = deals.reduce((s, d) => s + Number(d.estimated_value_usd || 0), 0);
  const weightedPipeline = deals.reduce(
    (s, d) => s + (Number(d.estimated_value_usd || 0) * Number(d.probability_pct || 0)) / 100,
    0
  );
  const annualClientVolume = clients.reduce((s, c) => s + Number(c.annual_volume_usd || 0), 0);

  const clientColumns = useMemo<ColumnDef<Client>[]>(
    () => [
      {
        accessorKey: 'name',
        header: t(lang, 'buyerCompany'),
        cell: ({ row }) => (
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white"
              style={{ background: row.original.avatar_color || '#4F46E5' }}
            >
              {row.original.name.slice(0, 2).toUpperCase()}
            </span>
            <div>
              <div className="font-bold text-slate-900 dark:text-slate-100">
                {row.original.name}
              </div>
              <div className="text-[11px] text-slate-400">
                {row.original.city ? `${row.original.city}, ` : ''}
                {row.original.country}
              </div>
            </div>
          </div>
        ),
      },
      {
        accessorKey: 'company_tier',
        header: t(lang, 'accountTier'),
        cell: ({ row }) => {
          const tier = row.original.company_tier || 'growth';
          const v =
            tier === 'vip'
              ? 'indigo'
              : tier === 'enterprise'
              ? 'emerald'
              : tier === 'prospect'
              ? 'amber'
              : 'default';
          return <Badge variant={v}>{clientTierLabel(lang, tier)}</Badge>;
        },
      },
      {
        accessorKey: 'contact',
        header: t(lang, 'primaryBuyer'),
        cell: ({ row }) => (
          <div className="space-y-0.5 text-xs">
            <div className="font-medium text-slate-800 dark:text-slate-200">
              {row.original.contact}
            </div>
            {row.original.email && (
              <div className="text-[11px] text-slate-400 flex items-center gap-1">
                <Mail className="w-3 h-3" /> {row.original.email}
              </div>
            )}
          </div>
        ),
      },
      {
        accessorKey: 'payment_terms_days',
        header: t(lang, 'paymentTerms'),
        cell: ({ row }) => (
          <span className="font-mono text-xs">
            Net {row.original.payment_terms_days}{t(lang, 'daysShort')}
          </span>
        ),
      },
      {
        accessorKey: 'annual_volume_usd',
        header: t(lang, 'annualVolumeCol'),
        cell: ({ row }) => (
          <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
            {formatUsd(row.original.annual_volume_usd)}
          </span>
        ),
      },
    ],
    [lang]
  );

  const stageChartData = PIPELINE_STAGES.map((st) => ({
    stage: dealStageLabel(lang, st.id),
    Value: deals
      .filter((d) => d.stage === st.id)
      .reduce((acc, d) => acc + Number(d.estimated_value_usd || 0), 0),
  }));

  const buyerMapPoints = clients.map((c) => ({
    id: c.id,
    title: `${c.name} (${c.city || c.country})`,
    subtitle: `${c.contact} · Net ${c.payment_terms_days}d`,
    badge: `${formatUsd(c.annual_volume_usd)}/yr`,
    latitude: c.latitude || 52.2297,
    longitude: c.longitude || 21.0122,
    tone: c.company_tier === 'vip' ? ('indigo' as const) : ('emerald' as const),
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">{t(lang, 'navCrm')}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t(lang, 'crmSubtitle')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => setShowNewClient(true)}>
            <Building2 className="w-3.5 h-3.5" />
            {t(lang, 'newBuyerAccount')}
          </Button>
          <Button variant="primary" onClick={() => setShowNewDeal(true)}>
            <Plus className="w-3.5 h-3.5" />
            {t(lang, 'newExportDeal')}
          </Button>
        </div>
      </div>

      {/* CRM KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <SpotlightCard>
          <div className="text-xs text-slate-500">{t(lang, 'grossPipeline')}</div>
          <div className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">
            <NumberTicker value={totalPipeline} prefix="$" />
          </div>
        </SpotlightCard>
        <SpotlightCard>
          <div className="text-xs text-slate-500">{t(lang, 'weightedForecast')}</div>
          <div className="mt-1 text-2xl font-extrabold text-indigo-600 dark:text-indigo-400">
            <NumberTicker value={Math.round(weightedPipeline)} prefix="$" />
          </div>
        </SpotlightCard>
        <SpotlightCard>
          <div className="text-xs text-slate-500">{t(lang, 'activeBuyerAccounts')}</div>
          <div className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">
            <NumberTicker value={clients.length} />
          </div>
        </SpotlightCard>
        <SpotlightCard>
          <div className="text-xs text-slate-500">{t(lang, 'annualVolume')}</div>
          <div className="mt-1 text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
            <NumberTicker value={annualClientVolume} prefix="$" />
          </div>
        </SpotlightCard>
      </div>

      {/* Sub-navigation Tabs */}
      <PillTabs
        layoutId="crm-view-tabs"
        active={tab}
        onChange={setTab}
        tabs={[
          {
            id: 'pipeline',
            label: t(lang, 'tabDealsKanban'),
            icon: <Kanban className="w-3.5 h-3.5" />,
            count: deals.length,
          },
          {
            id: 'clients',
            label: t(lang, 'tabBuyerAccounts'),
            icon: <Users className="w-3.5 h-3.5" />,
            count: clients.length,
          },
          {
            id: 'corridors',
            label: t(lang, 'tabExportMap'),
            icon: <Globe2 className="w-3.5 h-3.5" />,
          },
        ]}
      />

      {/* Tab 1: Drag-and-drop CRM Kanban */}
      {tab === 'pipeline' && (
        <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
          <div className="grid gap-3.5 md:grid-cols-3 xl:grid-cols-5">
            {PIPELINE_STAGES.map((st) => (
              <DealStageColumn
                key={st.id}
                stage={st.id}
                label={dealStageLabel(lang, st.id)}
                deals={deals.filter((d) => d.stage === st.id)}
                lang={lang}
                onInspect={setSelectedDeal}
                onConvert={(d) => convertMutation.mutate(d.id)}
                isConverting={convertMutation.isPending}
              />
            ))}
          </div>
        </DndContext>
      )}

      {/* Tab 2: Buyer Directory DataTable */}
      {tab === 'clients' && (
        <DataTable
          data={clients}
          columns={clientColumns}
          fuseKeys={['name', 'country', 'city', 'contact', 'email', 'company_tier']}
          searchPlaceholder={t(lang, 'buyerSearchPlaceholder')}
        />
      )}

      {/* Tab 3: MapLibre Eurasia Export Corridors + Recharts Stage Funnel */}
      {tab === 'corridors' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <SupplyChainMap
              origin={{
                title: factory?.name || 'Nurafshon Trikotaj HQ',
                subtitle: 'Namangan Export Hub, Uzbekistan',
                latitude: factory?.latitude || 40.9983,
                longitude: factory?.longitude || 71.6726,
              }}
              points={buyerMapPoints}
              zoom={3.2}
              heightClass="h-[380px]"
            />
          </div>
          <SpotlightCard className="lg:col-span-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {t(lang, 'pipelineByStageTitle')}
            </h3>
            <div className="h-[310px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={stageChartData}
                  layout="vertical"
                  margin={{ top: 8, right: 16, left: 16, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis type="number" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <YAxis
                    type="category"
                    dataKey="stage"
                    width={110}
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      border: '1px solid rgba(148,163,184,0.25)',
                      background: '#0f172a',
                      color: '#f8fafc',
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="Value" fill="#6366f1" radius={[0, 8, 8, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </SpotlightCard>
        </div>
      )}

      {/* Deal Detail Inspector Modal */}
      <ModalDialog
        open={Boolean(selectedDeal)}
        onOpenChange={(o) => !o && setSelectedDeal(null)}
        title={selectedDeal?.title || 'Deal Details'}
        description={
          selectedDeal ? `${selectedDeal.buyer_company} (${selectedDeal.buyer_country})` : ''
        }
        maxWidthClass="max-w-xl"
      >
        {selectedDeal && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-900">
                <div className="text-slate-400">{t(lang, 'dealValue')}</div>
                <div className="mt-0.5 font-mono text-base font-extrabold text-emerald-600">
                  {formatUsd(selectedDeal.estimated_value_usd)}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-900">
                <div className="text-slate-400">{t(lang, 'volumeLabel')}</div>
                <div className="mt-0.5 font-mono text-base font-bold">
                  {selectedDeal.estimated_qty.toLocaleString()} {t(lang, 'pcs')}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-900">
                <div className="text-slate-400">{t(lang, 'winProbability')}</div>
                <div className="mt-0.5 font-mono text-base font-bold text-indigo-500">
                  {selectedDeal.probability_pct}%
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-indigo-500" />
                {selectedDeal.contact_person}
              </span>
              {selectedDeal.contact_email && (
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-indigo-500" />
                  {selectedDeal.contact_email}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-indigo-500" />
                {t(lang, 'closePrefix')}: {formatShortDate(selectedDeal.expected_close_date)}
              </span>
            </div>

            {selectedDeal.notes_html && (
              <div className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  {t(lang, 'buyerComplianceNotes')}
                </div>
                <div
                  className="rich-html text-slate-700 dark:text-slate-300"
                  dangerouslySetInnerHTML={{ __html: selectedDeal.notes_html }}
                />
              </div>
            )}

            <div className="flex items-center justify-between pt-2">
              <Button variant="outline" onClick={() => navigate('/calendar')}>
                {t(lang, 'scheduleBuyerCall')}
              </Button>
              {selectedDeal.converted_order ? (
                <Button
                  variant="primary"
                  onClick={() => navigate(`/orders/${selectedDeal.converted_order}`)}
                >
                  {selectedDeal.converted_order_number} <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              ) : (
                <Button
                  variant="emerald"
                  disabled={convertMutation.isPending}
                  onClick={() => convertMutation.mutate(selectedDeal.id)}
                >
                  <Rocket className="w-3.5 h-3.5" />
                  {t(lang, 'convertScheduledOrder')}
                </Button>
              )}
            </div>
          </div>
        )}
      </ModalDialog>

      {/* New Deal Modal (React Hook Form + Zod + Tiptap) */}
      <ModalDialog
        open={showNewDeal}
        onOpenChange={setShowNewDeal}
        title={t(lang, 'newDealTitle')}
        description={t(lang, 'newDealDesc')}
        maxWidthClass="max-w-xl"
      >
        <form
          onSubmit={dealForm.handleSubmit((vals) => createDealMutation.mutate(vals))}
          className="space-y-3 text-xs"
        >
          <div>
            <label className="block font-semibold mb-1">{t(lang, 'opportunityTitle')}</label>
            <Input {...dealForm.register('title')} />
            {dealForm.formState.errors.title && (
              <p className="text-rose-500 mt-1">{dealForm.formState.errors.title.message}</p>
            )}
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'buyerCompany')}</label>
              <Input {...dealForm.register('buyer_company')} />
            </div>
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'country')}</label>
              <Input {...dealForm.register('buyer_country')} />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'contactPerson')}</label>
              <Input {...dealForm.register('contact_person')} />
            </div>
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'contactEmail')}</label>
              <Input type="email" {...dealForm.register('contact_email')} />
            </div>
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'productLine')}</label>
              <SelectField {...dealForm.register('product')}>
                {(productsQuery.data || []).map((p) => (
                  <option key={p.id} value={p.id}>
                    {productLabel(lang, p.name, p.name_uz)}
                  </option>
                ))}
              </SelectField>
            </div>
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'stageLabel')}</label>
              <SelectField {...dealForm.register('stage')}>
                {PIPELINE_STAGES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {dealStageLabel(lang, s.id)}
                  </option>
                ))}
              </SelectField>
            </div>
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'priorityLabel')}</label>
              <SelectField {...dealForm.register('priority')}>
                <option value="high">{t(lang, 'priorityHigh')}</option>
                <option value="medium">{t(lang, 'priorityMedium')}</option>
                <option value="low">{t(lang, 'priorityLow')}</option>
              </SelectField>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'estQty')}</label>
              <Input type="number" {...dealForm.register('estimated_qty')} />
            </div>
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'estValueUsd')}</label>
              <Input type="number" {...dealForm.register('estimated_value_usd')} />
            </div>
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'targetClose')}</label>
              <Input type="date" {...dealForm.register('expected_close_date')} />
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1">{t(lang, 'nextAction')}</label>
            <Input {...dealForm.register('next_action')} />
          </div>
          <div>
            <label className="block font-semibold mb-1">{t(lang, 'richNegotiationNotes')}</label>
            <Controller
              name="notes_html"
              control={dealForm.control}
              render={({ field }) => (
                <RichTextEditor value={field.value || ''} onChange={field.onChange} />
              )}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setShowNewDeal(false)}>
              {t(lang, 'cancel')}
            </Button>
            <Button type="submit" variant="primary" disabled={createDealMutation.isPending}>
              {t(lang, 'createDeal')}
            </Button>
          </div>
        </form>
      </ModalDialog>

      {/* New Client Modal */}
      <ModalDialog
        open={showNewClient}
        onOpenChange={setShowNewClient}
        title={t(lang, 'newClientTitle')}
        description={t(lang, 'newClientDesc')}
      >
        <form
          onSubmit={clientForm.handleSubmit((vals) => createClientMutation.mutate(vals))}
          className="space-y-3 text-xs"
        >
          <div>
            <label className="block font-semibold mb-1">{t(lang, 'companyName')}</label>
            <Input {...clientForm.register('name')} placeholder="e.g. Hanseatic Knitwear GmbH" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'country')}</label>
              <Input {...clientForm.register('country')} />
            </div>
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'city')}</label>
              <Input {...clientForm.register('city')} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'primaryContact')}</label>
              <Input {...clientForm.register('contact')} />
            </div>
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'accountTier')}</label>
              <SelectField {...clientForm.register('company_tier')}>
                <option value="vip">{t(lang, 'tierVip')}</option>
                <option value="enterprise">{t(lang, 'tierEnterprise')}</option>
                <option value="growth">{t(lang, 'tierGrowth')}</option>
                <option value="prospect">{t(lang, 'tierProspect')}</option>
              </SelectField>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'email')}</label>
              <Input type="email" {...clientForm.register('email')} />
            </div>
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'phone')}</label>
              <Input {...clientForm.register('phone')} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'paymentTermsDays')}</label>
              <Input type="number" {...clientForm.register('payment_terms_days')} />
            </div>
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'estAnnualVolume')}</label>
              <Input type="number" {...clientForm.register('annual_volume_usd')} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setShowNewClient(false)}>
              {t(lang, 'cancel')}
            </Button>
            <Button type="submit" variant="primary" disabled={createClientMutation.isPending}>
              {t(lang, 'saveBuyerAccount')}
            </Button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
