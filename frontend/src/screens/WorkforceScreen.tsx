import { useEffect, useState } from 'react';
import { AlertTriangle, Plus, Trash2, Users, X } from 'lucide-react';
import { api } from '../api';
import { pickLang, t } from '../i18n';
import type { Lang, SkillGapResponse, Worker } from '../types';

interface Props {
  lang: Lang;
  refreshKey: number;
  onSelectOrder: (orderId: number) => void;
  onDataMutated: () => void;
}

export function WorkforceScreen({ lang, refreshKey, onSelectOrder, onDataMutated }: Props) {
  const [data, setData] = useState<SkillGapResponse | null>(null);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [selectedWeek, setSelectedWeek] = useState(0);
  const [showAddModal, setShowAddModal] = useState(false);
  const [form, setForm] = useState({
    name: '',
    skill: 'sewing',
    shift: 'evening' as Worker['shift'],
    available_hours_per_week: '48',
  });

  const load = async () => {
    const [sg, wk] = await Promise.all([api.getSkillGaps(4), api.getWorkers()]);
    setData(sg);
    setWorkers(wk);
  };

  useEffect(() => {
    load();
  }, [refreshKey]);

  const handleAddWorker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name) return;
    await api.createWorker({
      name: form.name,
      skill: form.skill,
      shift: form.shift,
      available_hours_per_week: Number(form.available_hours_per_week),
    });
    setForm({ name: '', skill: 'sewing', shift: 'evening', available_hours_per_week: '48' });
    setShowAddModal(false);
    onDataMutated();
    load();
  };

  const handleDeleteWorker = async (id: number) => {
    await api.deleteWorker(id);
    onDataMutated();
    load();
  };

  if (!data) {
    return <div className="h-64 rounded-2xl bg-slate-200/60 animate-pulse" />;
  }

  const activeWeek = data.weekly_forecast[selectedWeek] || data.weekly_forecast[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{t(lang, 'workforceTitle')}</h2>
          <p className="text-sm text-slate-500">{t(lang, 'workforceSub')}</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {t(lang, 'addWorker')}
        </button>
      </div>

      {/* Flagged Skill Gaps (>10% Demand > Supply) */}
      {data.flagged_gaps.length > 0 && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-5 space-y-3">
          <div className="flex items-center gap-2 text-rose-800 font-bold text-sm">
            <AlertTriangle className="w-5 h-5 text-rose-600" />
            {t(lang, 'gapAlert')}: {data.flagged_gaps.length}{' '}
            {pickLang(lang, {
              en: 'weekly bottleneck(s) detected',
              uz: "haftalik yuklama me'yordan oshgan",
              ru: 'недельных перегрузок выявлено',
            })}
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {data.flagged_gaps.map((g, i) => (
              <div key={i} className="rounded-xl bg-white border border-rose-200 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-slate-900">
                    {pickLang(lang, {
                      en: g.skill_label_en,
                      uz: g.skill_label_uz,
                      ru: g.skill_label_ru,
                    })}
                  </span>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700">
                    {g.utilization_pct}% load (-{g.shortfall_hours}h)
                  </span>
                </div>
                <div className="text-xs text-slate-500">
                  {g.week_label} • {t(lang, 'demandHours')}: <strong>{g.demand_hours}h</strong> vs{' '}
                  {t(lang, 'supplyHours')}: <strong>{g.supply_hours}h</strong>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {g.affected_orders.map((ao, idx) => (
                    <button
                      key={idx}
                      onClick={() => onSelectOrder(ao.order_id)}
                      className="text-xs px-2 py-1 rounded-lg bg-slate-100 hover:bg-indigo-600 hover:text-white text-slate-700 font-medium transition cursor-pointer"
                    >
                      {ao.order_number} ({ao.hours}h)
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Weekly Demand vs Supply Interactive Bar Chart */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {data.weekly_forecast.map((wk, idx) => {
              const hasWeekGap = wk.skills.some((s) => s.is_gap);
              return (
                <button
                  key={wk.week_index}
                  onClick={() => setSelectedWeek(idx)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer flex items-center gap-1.5 ${
                    selectedWeek === idx
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {wk.week_label}
                  {hasWeekGap && <span className="w-2 h-2 rounded-full bg-rose-500" />}
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-500">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-indigo-600 inline-block" /> {t(lang, 'demandHours')}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-slate-300 inline-block" /> {t(lang, 'supplyHours')}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-rose-600 inline-block" /> &gt;110% Overload
            </span>
          </div>
        </div>

        {activeWeek && (
          <div className="space-y-4">
            {activeWeek.skills.map((sk) => {
              const maxScale = Math.max(sk.supply_hours, sk.demand_hours, 200) * 1.15;
              const supplyPct = Math.min(100, (sk.supply_hours / maxScale) * 100);
              const demandPct = Math.min(100, (sk.demand_hours / maxScale) * 100);

              return (
                <div key={sk.skill} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <div className="font-semibold text-slate-800">
                      {pickLang(lang, {
                        en: sk.skill_label_en,
                        uz: sk.skill_label_uz,
                        ru: sk.skill_label_ru,
                      })}{' '}
                      <span className="text-xs font-normal text-slate-500">
                        ({sk.workers_count} workers)
                      </span>
                    </div>
                    <div className="text-xs font-semibold">
                      <span className={sk.is_gap ? 'text-rose-600 font-bold' : 'text-slate-800'}>
                        {sk.demand_hours}h demand
                      </span>{' '}
                      <span className="text-slate-400">/ {sk.supply_hours}h supply</span>{' '}
                      <span
                        className={`ml-1.5 px-2 py-0.5 rounded-full ${
                          sk.is_gap
                            ? 'bg-rose-100 text-rose-700'
                            : sk.is_idle_opportunity
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {sk.utilization_pct}%
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <div className="flex items-center gap-2">
                      <span className="w-14 text-[11px] text-slate-500">Demand</span>
                      <div className="flex-1 h-3 bg-slate-200/70 rounded-full overflow-hidden">
                        <div
                          style={{ width: `${demandPct}%` }}
                          className={`h-full rounded-full transition-all ${
                            sk.is_gap ? 'bg-rose-600' : 'bg-indigo-600'
                          }`}
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-14 text-[11px] text-slate-500">Supply</span>
                      <div className="flex-1 h-3 bg-slate-200/70 rounded-full overflow-hidden">
                        <div
                          style={{ width: `${supplyPct}%` }}
                          className="h-full rounded-full bg-slate-400 transition-all"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Floor Specialists Roster */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-4 h-4 text-indigo-600" />
            Factory Floor Specialists ({workers.length})
          </h3>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {workers.map((w) => (
            <div
              key={w.id}
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 flex items-center justify-between text-xs"
            >
              <div>
                <div className="font-semibold text-slate-900">{w.name}</div>
                <div className="text-slate-500">
                  {w.skill.replace('_', ' ')} • {w.shift} shift • {w.available_hours_per_week}h/wk
                </div>
              </div>
              <button
                onClick={() => handleDeleteWorker(w.id)}
                title="Remove worker"
                className="text-slate-300 hover:text-rose-600 p-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Add Worker Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">{t(lang, 'addWorker')}</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddWorker} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Dilnoza Karimova"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Skill</label>
                  <select
                    value={form.skill}
                    onChange={(e) => setForm({ ...form, skill: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  >
                    <option value="sewing">Sewing & Assembly</option>
                    <option value="cutting">Pattern & Cutting</option>
                    <option value="knitting">Knitting</option>
                    <option value="dyeing_finishing">Dyeing & Finishing</option>
                    <option value="quality_packing">QC & Packing</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Hours / Week</label>
                  <input
                    type="number"
                    value={form.available_hours_per_week}
                    onChange={(e) => setForm({ ...form, available_hours_per_week: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-semibold cursor-pointer"
                >
                  Save Specialist
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
