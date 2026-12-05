import { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Compass, Globe2, Sparkles, TrendingUp } from 'lucide-react';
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
import { api } from '../api';
import { AICommandPanel, SpotlightCard } from '../components/ui/magic';
import { Badge, Button, Input } from '../components/ui/primitives';
import { useAppPreferences } from '../context/AppPreferencesContext';
import { pickLang, t } from '../i18n';

export function MarketAdvisorScreen() {
  const { lang, factory } = useAppPreferences();

  const [machinesText, setMachinesText] = useState(
    '5x Circular Knitting 28G/30G, 14x Juki 4-Thread Overlock, 6x Flatlock, 5x Lockstitch'
  );
  const [fabricsText, setFabricsText] = useState(
    'Combed Cotton Interlock 30/1, Cotton-Elastane Jersey 95/5, 3-Thread Fleece, 2x2 Rib'
  );
  const [capacity, setCapacity] = useState('28000');
  const [certsText, setCertsText] = useState('OEKO-TEX Standard 100, ISO 9001:2015');

  useEffect(() => {
    if (factory) {
      if (factory.machines?.length) {
        setMachinesText(factory.machines.map((m) => `${m.count}x ${m.type}`).join(', '));
      }
      if (factory.fabrics_handled?.length) {
        setFabricsText(factory.fabrics_handled.join(', '));
      }
      if (factory.monthly_capacity) {
        setCapacity(String(factory.monthly_capacity));
      }
      if (factory.certifications?.length) {
        setCertsText(factory.certifications.join(', '));
      }
    }
  }, [factory]);

  const advisorQuery = useQuery({
    queryKey: ['advisor'],
    queryFn: api.getDefaultAdvisor,
  });

  const runMutation = useMutation({
    mutationFn: () =>
      api.runAdvisor({
        machines: machinesText,
        fabrics: fabricsText,
        monthly_capacity: Number(capacity),
        certifications: certsText,
        force_refresh: true,
      }),
    onSuccess: () => {
      advisorQuery.refetch();
      toast.success('Recalculated value-chain export recommendations');
    },
  });

  const data = runMutation.data || advisorQuery.data;

  if (!data) {
    return <div className="h-64 rounded-2xl bg-slate-200/70 dark:bg-slate-800/60 animate-pulse" />;
  }

  const macroChart = data.uzbekistan_export_macro.map((m) => ({
    name: pickLang(lang, { en: m.category, uz: m.category_uz, ru: m.category_ru }),
    Share: m.export_share_pct,
    Growth: m.yoy_growth_pct,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            {t(lang, 'advisorTitle')}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t(lang, 'advisorSubtitle')}
          </p>
        </div>
        <Badge variant="indigo">
          {t(lang, 'dataAsOf')} {data.data_as_of} · Stat.uz
        </Badge>
      </div>

      {/* Factory Profile + Macro Export Chart */}
      <div className="grid gap-6 lg:grid-cols-12">
        <SpotlightCard className="lg:col-span-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Compass className="w-4 h-4 text-indigo-500" />
            {t(lang, 'factorySimulator')}
          </h3>
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div>
              <label className="block text-slate-500 mb-1">{t(lang, 'monthlyCapacityPcs')}</label>
              <Input value={capacity} onChange={(e) => setCapacity(e.target.value)} />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">{t(lang, 'certifications')}</label>
              <Input value={certsText} onChange={(e) => setCertsText(e.target.value)} />
            </div>
          </div>
          <div className="text-xs">
            <label className="block text-slate-500 mb-1">{t(lang, 'installedMachinery')}</label>
            <Input value={machinesText} onChange={(e) => setMachinesText(e.target.value)} />
          </div>
          <div className="text-xs">
            <label className="block text-slate-500 mb-1">{t(lang, 'fabricsHandled')}</label>
            <Input value={fabricsText} onChange={(e) => setFabricsText(e.target.value)} />
          </div>
          <Button
            variant="primary"
            onClick={() => runMutation.mutate()}
            disabled={runMutation.isPending}
          >
            <Sparkles className="w-3.5 h-3.5" />
            {runMutation.isPending ? t(lang, 'analyzing') : t(lang, 'runAdvisor')}
          </Button>
        </SpotlightCard>

        <SpotlightCard className="lg:col-span-7 space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-500" />
            {t(lang, 'uzExportChartTitle')}
          </h3>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={macroChart} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8' }} />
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
                <Bar dataKey="Share" name={t(lang, 'exportSharePct')} fill="#6366f1" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Growth" name={t(lang, 'yoyGrowthPct')} fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SpotlightCard>
      </div>

      <AICommandPanel title={t(lang, 'methodologyTitle')} badge="STAT.UZ + GSP+">
        {pickLang(lang, {
          en: data.disclaimer_en,
          uz: data.disclaimer_uz,
          ru: data.disclaimer_ru,
        })}
      </AICommandPanel>

      {/* Recommended High-Margin Export Categories */}
      <div className="grid gap-4 md:grid-cols-2">
        {data.recommendations.map((rec) => (
          <SpotlightCard key={rec.code} className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {pickLang(lang, {
                    en: rec.title_en,
                    uz: rec.title_uz,
                    ru: rec.title_ru,
                  })}
                </h3>
                <span className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold">
                  {t(lang, 'marginBand')}: {rec.assumed_margin_pct}
                </span>
              </div>
              <Badge variant="emerald">{t(lang, 'fitLabel')} {rec.fit_score}/100</Badge>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {pickLang(lang, {
                en: rec.rationale_en,
                uz: rec.rationale_uz,
                ru: rec.rationale_ru,
              })}
            </p>

            <div className="rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-900/70 space-y-1">
              <div className="font-semibold text-slate-800 dark:text-slate-200">
                {t(lang, 'valueChainMove')}:
              </div>
              <div className="text-slate-600 dark:text-slate-400">
                {pickLang(lang, {
                  en: rec.value_chain_note_en,
                  uz: rec.value_chain_note_uz,
                  ru: rec.value_chain_note_ru,
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <Globe2 className="w-3.5 h-3.5 text-slate-400 mr-1" />
              {rec.target_markets.map((m) => (
                <Badge key={m} variant="default">
                  {m}
                </Badge>
              ))}
            </div>
          </SpotlightCard>
        ))}
      </div>
    </div>
  );
}
