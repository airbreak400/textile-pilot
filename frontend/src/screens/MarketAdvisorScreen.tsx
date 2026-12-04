import { useEffect, useState } from 'react';
import { Globe, Info, Sparkles, TrendingUp } from 'lucide-react';
import { api } from '../api';
import { pickLang, t } from '../i18n';
import type { AdvisorResponse, Factory, Lang } from '../types';

interface Props {
  lang: Lang;
  factory: Factory | null;
}

export function MarketAdvisorScreen({ lang, factory }: Props) {
  const [data, setData] = useState<AdvisorResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const [machinesText, setMachinesText] = useState(
    '5x Circular Knitting 28G/30G, 14x Juki 4-Thread Overlock, 6x Flatlock, 5x Lockstitch & Bartack'
  );
  const [fabricsText, setFabricsText] = useState(
    'Combed Cotton Interlock 30/1, Cotton-Elastane Jersey 95/5, 3-Thread Fleece, 2x2 Rib'
  );
  const [capacity, setCapacity] = useState('28000');
  const [certsText, setCertsText] = useState('OEKO-TEX Standard 100, ISO 9001:2015');
  const [mixText, setMixText] = useState('Basic cotton T-shirts, children interlock sets, fleece hoodies');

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
    api
      .getDefaultAdvisor()
      .then(setData)
      .finally(() => setLoading(false));
  }, [factory]);

  const handleRecommend = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.runAdvisor({
        machines: machinesText,
        fabrics: fabricsText,
        monthly_capacity: Number(capacity),
        certifications: certsText,
        current_product_mix: mixText,
        force_refresh: true,
      });
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{t(lang, 'advisorTitle')}</h2>
          <p className="text-sm text-slate-500">{t(lang, 'advisorSub')}</p>
        </div>
        {data && (
          <span className="px-3 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-xs font-bold text-indigo-700">
            {t(lang, 'dataAsOf')}: {data.data_as_of} (Stat.uz)
          </span>
        )}
      </div>

      {/* Assumptions & Source Disclaimer Banner */}
      {data && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-2.5 text-xs text-amber-950">
          <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>
            {pickLang(lang, {
              en: data.disclaimer_en,
              uz: data.disclaimer_uz,
              ru: data.disclaimer_ru,
            })}
          </span>
        </div>
      )}

      {/* Profile Input Form + Uzbekistan Export Macro Breakdown */}
      <div className="grid gap-5 lg:grid-cols-12">
        <form
          onSubmit={handleRecommend}
          className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-5 space-y-3.5 text-sm"
        >
          <h3 className="font-bold text-slate-900">Factory Capability Profile</h3>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Monthly Capacity (pcs)
              </label>
              <input
                type="number"
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Certifications
              </label>
              <input
                value={certsText}
                onChange={(e) => setCertsText(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Installed Machinery
            </label>
            <input
              value={machinesText}
              onChange={(e) => setMachinesText(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Fabrics & Yarns Handled
            </label>
            <input
              value={fabricsText}
              onChange={(e) => setFabricsText(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Current Product Mix
            </label>
            <input
              value={mixText}
              onChange={(e) => setMixText(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            {loading ? 'Analyzing...' : t(lang, 'runAdvisor')}
          </button>
        </form>

        {/* Uzbekistan Textile Export Reference Structure */}
        <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
          <h3 className="font-bold text-sm text-slate-900">
            Uzbekistan Textile Export Structure (Reference)
          </h3>
          <div className="space-y-2.5">
            {data?.uzbekistan_export_macro.map((row, idx) => (
              <div key={idx} className="space-y-1 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-800">
                    {pickLang(lang, {
                      en: row.category,
                      uz: row.category_uz,
                      ru: row.category_ru,
                    })}
                  </span>
                  <span className="text-slate-500">
                    <strong>{row.export_share_pct}%</strong> share •{' '}
                    <span className={row.yoy_growth_pct >= 0 ? 'text-emerald-600' : 'text-rose-600'}>
                      {row.yoy_growth_pct >= 0 ? `+${row.yoy_growth_pct}%` : `${row.yoy_growth_pct}%`} YoY
                    </span>
                  </span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    style={{ width: `${Math.min(100, row.export_share_pct * 2)}%` }}
                    className="h-full bg-indigo-500 rounded-full"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recommended Product Categories */}
      {data && (
        <div className="grid gap-4 md:grid-cols-2">
          {data.recommendations.map((rec, idx) => (
            <div
              key={rec.code}
              className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs space-y-3.5 flex flex-col justify-between"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-indigo-600 uppercase">
                      #{idx + 1} Recommended Category
                    </span>
                    <h3 className="text-base font-bold text-slate-900 mt-0.5">
                      {pickLang(lang, {
                        en: rec.title_en,
                        uz: rec.title_uz,
                        ru: rec.title_ru,
                      })}
                    </h3>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold shrink-0">
                    {rec.fit_score}% Fit
                  </span>
                </div>

                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-slate-100 text-xs font-semibold text-slate-800">
                  Assumed Gross Margin: <span className="text-emerald-700">{rec.assumed_margin_pct}</span>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">
                  {pickLang(lang, {
                    en: rec.rationale_en,
                    uz: rec.rationale_uz,
                    ru: rec.rationale_ru,
                  })}
                </p>

                <div className="text-xs space-y-1 pt-1">
                  <div>
                    <span className="font-semibold text-slate-800">Demand Trend: </span>
                    <span className="text-slate-600">
                      {pickLang(lang, {
                        en: rec.demand_trend_en,
                        uz: rec.demand_trend_uz,
                        ru: rec.demand_trend_ru,
                      })}
                    </span>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-800">Required Inputs: </span>
                    <span className="text-slate-600">
                      {pickLang(lang, {
                        en: rec.required_inputs_en,
                        uz: rec.required_inputs_uz,
                        ru: rec.required_inputs_ru,
                      })}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {rec.target_markets.map((m) => (
                    <span
                      key={m}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[11px] font-medium"
                    >
                      <Globe className="w-3 h-3" /> {m}
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-xl bg-slate-900 text-slate-100 p-3.5 text-xs">
                <div className="font-bold text-amber-400 flex items-center gap-1.5 mb-1">
                  <TrendingUp className="w-3.5 h-3.5" />
                  {t(lang, 'valueChainMove')}
                </div>
                {pickLang(lang, {
                  en: rec.value_chain_note_en,
                  uz: rec.value_chain_note_uz,
                  ru: rec.value_chain_note_ru,
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
