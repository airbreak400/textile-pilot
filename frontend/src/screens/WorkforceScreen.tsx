import { useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type ColumnDef } from '@tanstack/react-table';
import { AlertTriangle, Plus, Trash2, Users } from 'lucide-react';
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
import { SpotlightCard } from '../components/ui/magic';
import {
  Badge,
  Button,
  Input,
  ModalDialog,
  PillTabs,
  SelectField,
} from '../components/ui/primitives';
import { useAppPreferences } from '../context/AppPreferencesContext';
import { pickLang, shiftLabel, skillLabel, t } from '../i18n';
import type { Worker } from '../types';

const workerSchema = z.object({
  name: z.string().min(2, 'Enter specialist full name'),
  skill: z.string().min(2),
  shift: z.enum(['day', 'evening', 'flexible']),
  available_hours_per_week: z.coerce.number().min(8).max(60),
});
type WorkerFormValues = z.infer<typeof workerSchema>;

export function WorkforceScreen() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { lang } = useAppPreferences();
  const [selectedWeek, setSelectedWeek] = useState('0');
  const [showAddModal, setShowAddModal] = useState(false);

  const gapsQuery = useQuery({
    queryKey: ['skill-gaps'],
    queryFn: () => api.getSkillGaps(4),
  });

  const workersQuery = useQuery({
    queryKey: ['workers'],
    queryFn: api.getWorkers,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<WorkerFormValues>({
    resolver: zodResolver(workerSchema) as any,
    defaultValues: {
      name: '',
      skill: 'sewing',
      shift: 'evening',
      available_hours_per_week: 48,
    },
  });

  const addWorkerMutation = useMutation({
    mutationFn: (vals: WorkerFormValues) => api.createWorker(vals),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['workers'] });
      queryClient.invalidateQueries({ queryKey: ['skill-gaps'] });
      queryClient.invalidateQueries({ queryKey: ['digest'] });
      toast.success(`Added ${created.name} (${created.skill}) to shift roster`);
      reset();
      setShowAddModal(false);
    },
  });

  const deleteWorkerMutation = useMutation({
    mutationFn: (id: number) => api.deleteWorker(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workers'] });
      queryClient.invalidateQueries({ queryKey: ['skill-gaps'] });
      toast.success('Removed specialist from roster');
    },
  });

  const workerColumns = useMemo<ColumnDef<Worker>[]>(
    () => [
      {
        accessorKey: 'name',
        header: t(lang, 'specialist'),
        cell: ({ row }) => (
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {row.original.name}
          </span>
        ),
      },
      {
        accessorKey: 'skill',
        header: t(lang, 'skillLine'),
        cell: ({ row }) => (
          <Badge variant={row.original.skill === 'sewing' ? 'indigo' : 'default'}>
            {skillLabel(lang, row.original.skill)}
          </Badge>
        ),
      },
      {
        accessorKey: 'shift',
        header: t(lang, 'shift'),
        cell: ({ row }) => (
          <span className="text-slate-600 dark:text-slate-300">
            {shiftLabel(lang, row.original.shift)}
          </span>
        ),
      },
      {
        accessorKey: 'available_hours_per_week',
        header: t(lang, 'weeklyHours'),
        cell: ({ row }) => (
          <span className="font-mono font-semibold">
            {row.original.available_hours_per_week}
            {t(lang, 'hoursShort')}
          </span>
        ),
      },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex justify-end">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => deleteWorkerMutation.mutate(row.original.id)}
            >
              <Trash2 className="w-3.5 h-3.5 text-slate-400 hover:text-rose-500" />
            </Button>
          </div>
        ),
      },
    ],
    [lang]
  );

  if (gapsQuery.isLoading || !gapsQuery.data) {
    return <div className="h-64 rounded-2xl bg-slate-200/70 dark:bg-slate-800/60 animate-pulse" />;
  }

  const data = gapsQuery.data;
  const weekIdx = Number(selectedWeek) || 0;
  const activeWeek = data.weekly_forecast[weekIdx] || data.weekly_forecast[0];

  const chartData = activeWeek.skills.map((s) => ({
    name: pickLang(lang, {
      en: s.skill_label_en,
      uz: s.skill_label_uz,
      ru: s.skill_label_ru,
    }),
    Demand: s.demand_hours,
    Supply: s.supply_hours,
    utilization: s.utilization_pct,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            {t(lang, 'workforceTitle')}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {data.total_workers} {t(lang, 'workforceSubtitle')}
          </p>
        </div>
        <Button variant="primary" onClick={() => setShowAddModal(true)}>
          <Plus className="w-3.5 h-3.5" />
          {t(lang, 'addWorker')}
        </Button>
      </div>

      {/* Flagged Overloads */}
      {data.flagged_gaps.length > 0 && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4 dark:border-rose-500/30 dark:bg-rose-950/20 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
            <AlertTriangle className="w-4 h-4" />
            {t(lang, 'gapAlert')} ({data.flagged_gaps.length})
          </div>
          <div className="divide-y divide-rose-200/60 dark:divide-rose-500/20">
            {data.flagged_gaps.map((g, idx) => (
              <div
                key={idx}
                className="py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div>
                  <span className="font-bold text-slate-900 dark:text-white mr-2">
                    {pickLang(lang, {
                      en: g.skill_label_en,
                      uz: g.skill_label_uz,
                      ru: g.skill_label_ru,
                    })}
                  </span>
                  <span className="text-slate-500 mr-2">({g.week_label})</span>
                  <Badge variant="rose">
                    {g.demand_hours}{t(lang, 'hoursShort')} {t(lang, 'demandHours').toLowerCase()} /{' '}
                    {g.supply_hours}{t(lang, 'hoursShort')} {t(lang, 'supplyHours').toLowerCase()} (-{g.shortfall_hours}{t(lang, 'hoursShort')})
                  </Badge>
                </div>
                <div className="flex flex-wrap gap-2">
                  {g.affected_orders.map((ao, i) => (
                    <Button
                      key={i}
                      size="sm"
                      variant="outline"
                      onClick={() => navigate(`/orders/${ao.order_id}`)}
                    >
                      {ao.order_number} ({ao.hours}h)
                    </Button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recharts Demand vs Supply Chart */}
      <SpotlightCard className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {t(lang, 'weeklySkillChartTitle')}
            </h3>
            <p className="text-xs text-slate-500">
              {activeWeek.start_date} → {activeWeek.end_date}
            </p>
          </div>
          <PillTabs
            layoutId="workforce-week-tabs"
            active={selectedWeek}
            onChange={setSelectedWeek}
            tabs={data.weekly_forecast.map((w, idx) => ({
              id: String(idx),
              label: w.week_label,
            }))}
          />
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} />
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
              <Bar dataKey="Demand" name={t(lang, 'demandHours')} fill="#4f46e5" radius={[6, 6, 0, 0]} />
              <Bar dataKey="Supply" name={t(lang, 'supplyHours')} fill="#94a3b8" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </SpotlightCard>

      {/* Specialist Roster DataTable */}
      <div className="space-y-2">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Users className="w-4 h-4 text-indigo-500" />
          {t(lang, 'rosterTitle')}
        </h3>
        <DataTable
          data={workersQuery.data || []}
          columns={workerColumns}
          fuseKeys={['name', 'skill', 'shift']}
          searchPlaceholder={t(lang, 'workerSearchPlaceholder')}
          pageSize={8}
        />
      </div>

      {/* Add Worker Modal */}
      <ModalDialog
        open={showAddModal}
        onOpenChange={setShowAddModal}
        title={t(lang, 'addWorker')}
        description={t(lang, 'addWorkerDesc')}
      >
        <form
          onSubmit={handleSubmit((vals) => addWorkerMutation.mutate(vals))}
          className="space-y-3.5 text-xs"
        >
          <div>
            <label className="block font-semibold mb-1">{t(lang, 'fullName')}</label>
            <Input {...register('name')} placeholder="e.g. Nigora Karimova" />
            {errors.name && <p className="text-rose-500 mt-1">{errors.name.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'skillLine')}</label>
              <SelectField {...register('skill')}>
                <option value="sewing">{t(lang, 'skillSewing')}</option>
                <option value="knitting">{t(lang, 'skillKnitting')}</option>
                <option value="cutting">{t(lang, 'skillCutting')}</option>
                <option value="dyeing_finishing">{t(lang, 'skillDyeing')}</option>
                <option value="quality_packing">{t(lang, 'skillQuality')}</option>
              </SelectField>
            </div>
            <div>
              <label className="block font-semibold mb-1">{t(lang, 'shift')}</label>
              <SelectField {...register('shift')}>
                <option value="day">{t(lang, 'shiftDay')}</option>
                <option value="evening">{t(lang, 'shiftEvening')}</option>
                <option value="flexible">{t(lang, 'shiftFlexible')}</option>
              </SelectField>
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1">{t(lang, 'availableHoursWeek')}</label>
            <Input type="number" {...register('available_hours_per_week')} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setShowAddModal(false)}>
              {t(lang, 'cancel')}
            </Button>
            <Button type="submit" variant="primary" disabled={addWorkerMutation.isPending}>
              {t(lang, 'addSpecialist')}
            </Button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
