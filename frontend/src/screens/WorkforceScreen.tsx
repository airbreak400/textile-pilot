import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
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
  SegmentedTabs,
  SelectField,
} from '../components/ui/primitives';
import { useAppPreferences } from '../context/AppPreferencesContext';
import { pickLang, shiftLabel, skillLabel, t } from '../i18n';

const workerSchema = z.object({
  name: z.string().min(2),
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

  const { register, handleSubmit, reset } = useForm<WorkerFormValues>({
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
      toast.success(created.name);
      reset();
      setShowAddModal(false);
    },
  });

  const deleteWorkerMutation = useMutation({
    mutationFn: (id: number) => api.deleteWorker(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workers'] });
      queryClient.invalidateQueries({ queryKey: ['skill-gaps'] });
      toast.success(t(lang, 'delete'));
    },
  });

  if (gapsQuery.isLoading || !gapsQuery.data) {
    return <div className="h-48 rounded-xl bg-slate-100 dark:bg-slate-900 animate-pulse" />;
  }

  const data = gapsQuery.data;
  const activeWeek = data.weekly_forecast[Number(selectedWeek)] || data.weekly_forecast[0];

  return (
    <div className="space-y-8 min-w-0">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            {t(lang, 'workforceTitle')}
          </h2>
          <p className="text-xs text-slate-400">
            {data.total_workers} {t(lang, 'workforceSubtitle')}
          </p>
        </div>
        <Button variant="primary" onClick={() => setShowAddModal(true)}>
          <Plus className="w-3.5 h-3.5" />
          {t(lang, 'addWorker')}
        </Button>
      </div>

      {/* Overloads */}
      {data.flagged_gaps.length > 0 && (
        <div className="rounded-xl border border-rose-200 bg-rose-50/40 p-4 dark:border-rose-900/50 dark:bg-rose-950/20 space-y-2">
          <div className="text-xs font-medium text-rose-600 dark:text-rose-400">
            {t(lang, 'gapAlert')}
          </div>
          <div className="divide-y divide-rose-100 dark:divide-rose-900/40">
            {data.flagged_gaps.map((g, i) => (
              <div
                key={i}
                className="py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-2">
                  <span className="font-medium text-slate-900 dark:text-white">
                    {pickLang(lang, {
                      en: g.skill_label_en,
                      uz: g.skill_label_uz,
                      ru: g.skill_label_ru,
                    })}
                  </span>
                  <span className="text-slate-400">{g.week_label}</span>
                  <span className="font-mono text-rose-600 dark:text-rose-400">
                    {g.demand_hours}
                    {t(lang, 'hoursShort')} / {g.supply_hours}
                    {t(lang, 'hoursShort')}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {g.affected_orders.map((ao, idx) => (
                    <button
                      key={idx}
                      onClick={() => navigate(`/orders/${ao.order_id}`)}
                      className="font-mono text-slate-600 hover:text-slate-900 underline cursor-pointer dark:text-slate-300"
                    >
                      {ao.order_number}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Clean Minimalist Capacity Bars */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            {t(lang, 'weeklySkillChartTitle')}
          </h3>
          <SegmentedTabs
            active={selectedWeek}
            onChange={setSelectedWeek}
            tabs={data.weekly_forecast.map((w, idx) => ({
              id: String(idx),
              label: w.week_label,
            }))}
          />
        </div>

        <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 dark:divide-slate-800 dark:border-slate-800">
          {activeWeek.skills.map((s) => {
            const pct = Math.min(100, Math.round((s.demand_hours / Math.max(1, s.supply_hours)) * 100));
            return (
              <div key={s.skill} className="p-4 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-900 dark:text-white">
                    {pickLang(lang, {
                      en: s.skill_label_en,
                      uz: s.skill_label_uz,
                      ru: s.skill_label_ru,
                    })}
                  </span>
                  <div className="flex items-center gap-2 font-mono text-slate-500">
                    <span>
                      {s.demand_hours}
                      {t(lang, 'hoursShort')} / {s.supply_hours}
                      {t(lang, 'hoursShort')}
                    </span>
                    <Badge variant={s.is_gap ? 'rose' : 'default'}>{s.utilization_pct}%</Badge>
                  </div>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      s.is_gap ? 'bg-rose-500' : 'bg-slate-900 dark:bg-slate-200'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Roster */}
      <section className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          {t(lang, 'rosterTitle')}
        </h3>
        <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-slate-400 dark:border-slate-800">
                <th className="px-4 py-2.5 font-medium">{t(lang, 'specialist')}</th>
                <th className="px-4 py-2.5 font-medium">{t(lang, 'skillLine')}</th>
                <th className="px-4 py-2.5 font-medium">{t(lang, 'shift')}</th>
                <th className="px-4 py-2.5 font-medium">{t(lang, 'weeklyHours')}</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {(workersQuery.data || []).map((w) => (
                <tr key={w.id}>
                  <td className="px-4 py-2.5 font-medium text-slate-900 dark:text-slate-100">
                    {w.name}
                  </td>
                  <td className="px-4 py-2.5 text-slate-500">{skillLabel(lang, w.skill)}</td>
                  <td className="px-4 py-2.5 text-slate-500">{shiftLabel(lang, w.shift)}</td>
                  <td className="px-4 py-2.5 font-mono">
                    {w.available_hours_per_week}
                    {t(lang, 'hoursShort')}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => deleteWorkerMutation.mutate(w.id)}
                      className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <ModalDialog
        open={showAddModal}
        onOpenChange={setShowAddModal}
        title={t(lang, 'addWorker')}
        description={t(lang, 'addWorkerDesc')}
      >
        <form
          onSubmit={handleSubmit((vals) => addWorkerMutation.mutate(vals))}
          className="space-y-3 text-xs"
        >
          <div>
            <label className="block text-slate-500 mb-1">{t(lang, 'fullName')}</label>
            <Input {...register('name')} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-500 mb-1">{t(lang, 'skillLine')}</label>
              <SelectField {...register('skill')}>
                <option value="sewing">{t(lang, 'skillSewing')}</option>
                <option value="knitting">{t(lang, 'skillKnitting')}</option>
                <option value="cutting">{t(lang, 'skillCutting')}</option>
                <option value="dyeing_finishing">{t(lang, 'skillDyeing')}</option>
                <option value="quality_packing">{t(lang, 'skillQuality')}</option>
              </SelectField>
            </div>
            <div>
              <label className="block text-slate-500 mb-1">{t(lang, 'shift')}</label>
              <SelectField {...register('shift')}>
                <option value="day">{t(lang, 'shiftDay')}</option>
                <option value="evening">{t(lang, 'shiftEvening')}</option>
                <option value="flexible">{t(lang, 'shiftFlexible')}</option>
              </SelectField>
            </div>
          </div>
          <div>
            <label className="block text-slate-500 mb-1">{t(lang, 'availableHoursWeek')}</label>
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
