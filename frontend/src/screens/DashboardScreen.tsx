import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Copy,
  DollarSign,
  Package,
  Repeat,
  Send,
  Sparkles,
} from 'lucide-react';
import { api } from '../api';
import { pickLang, t } from '../i18n';
import type { DigestAction, DigestResponse, Lang, NavTab } from '../types';

interface Props {
  lang: Lang;
  refreshKey: number;
  onNavigate: (tab: NavTab, orderId?: number) => void;
}

export function DashboardScreen({ lang, refreshKey, onNavigate }: Props) {
  const [digest, setDigest] = useState<DigestResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setLoading(true);
    api
      .getDigest()
      .then(setDigest)
      .finally(() => setLoading(false));
  }, [refreshKey]);

  const handleCopyTelegram = () => {
    if (!digest) return;
    const txt = pickLang(lang, {
      en: digest.telegram_text_en,
      uz: digest.telegram_text_uz,
      ru: digest.telegram_text_ru,
    });
    navigator.clipboard.writeText(txt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleActionClick = (act: DigestAction) => {
    if (act.order_id) {
      onNavigate('order_detail', act.order_id);
    } else {
      onNavigate(act.target_tab);
    }
  };

  if (loading || !digest) {
    return (
      <div className="grid gap-4 md:grid-cols-4 animate-pulse">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-28 rounded-2xl bg-slate-200/70" />
        ))}
      </div>
    );
  }

  const { kpis } = digest;

  return (
    <div className="space-y-6">
      {/* KPI Snapshot Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <button
          onClick={() => onNavigate('orders')}
          className="text-left rounded-2xl bg-white p-5 border border-slate-200 shadow-xs hover:border-indigo-300 transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              {t(lang, 'kpiActiveOrders')}
            </span>
            <span className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
              <Package className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 text-3xl font-bold text-slate-900">{kpis.active_orders}</div>
          <div className="mt-1 text-xs text-slate-500">
            {kpis.medium_risk_orders}{' '}
            {pickLang(lang, { en: 'medium risk', uz: "o'rta xavf", ru: 'средний риск' })}
          </div>
        </button>

        <button
          onClick={() => onNavigate('orders')}
          className="text-left rounded-2xl bg-white p-5 border border-rose-200 shadow-xs hover:border-rose-400 transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-rose-600">
              {t(lang, 'kpiHighRisk')}
            </span>
            <span className="p-2 rounded-xl bg-rose-50 text-rose-600">
              <AlertTriangle className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 text-3xl font-bold text-rose-600">{kpis.high_risk_orders}</div>
          <div className="mt-1 text-xs text-slate-500">
            {kpis.skill_gaps_count}{' '}
            {pickLang(lang, {
              en: 'skill bottleneck(s)',
              uz: 'malaka tanqisligi',
              ru: 'узких мест в цеху',
            })}
          </div>
        </button>

        <button
          onClick={() => onNavigate('cash')}
          className="text-left rounded-2xl bg-white p-5 border border-amber-200 shadow-xs hover:border-amber-400 transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-700">
              {t(lang, 'kpiOverdueCash')}
            </span>
            <span className="p-2 rounded-xl bg-amber-50 text-amber-600">
              <DollarSign className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 text-3xl font-bold text-slate-900">
            ${kpis.overdue_receivables.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-emerald-600 font-medium">
            +${kpis.inflow_30d.toLocaleString()}{' '}
            {pickLang(lang, { en: '30d inflow', uz: '30 kunlik kirim', ru: 'приток за 30 дн.' })}
          </div>
        </button>

        <button
          onClick={() => onNavigate('exchange')}
          className="text-left rounded-2xl bg-white p-5 border border-emerald-200 shadow-xs hover:border-emerald-400 transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              {t(lang, 'kpiExchangeMatches')}
            </span>
            <span className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
              <Repeat className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 text-3xl font-bold text-emerald-700">
            {kpis.exchange_matches_count}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {pickLang(lang, {
              en: 'Shortage & idle capacity matches',
              uz: "Tanqislik va bo'sh quvvat mosligi",
              ru: 'Подбор сырья и свободных линий',
            })}
          </div>
        </button>
      </div>

      {/* Main Split: Top 3 Priorities + Telegram Morning Brief */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-indigo-600" />
                {t(lang, 'topThreeTitle')}
              </h2>
              <p className="text-sm text-slate-500">{t(lang, 'topThreeSub')}</p>
            </div>
          </div>

          <div className="space-y-3">
            {digest.top_actions.map((act, idx) => {
              const badgeStyles =
                act.severity === 'critical'
                  ? 'bg-rose-600 text-white'
                  : act.severity === 'high'
                    ? 'bg-amber-500 text-white'
                    : 'bg-indigo-600 text-white';

              return (
                <div
                  key={idx}
                  className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs hover:shadow-md transition"
                >
                  <div className="flex items-start gap-4">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 ${badgeStyles}`}
                    >
                      {idx + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-slate-900 text-base">
                        {pickLang(lang, {
                          en: act.title_en,
                          uz: act.title_uz,
                          ru: act.title_ru,
                        })}
                      </h3>
                      <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                        {pickLang(lang, {
                          en: act.detail_en,
                          uz: act.detail_uz,
                          ru: act.detail_ru,
                        })}
                      </p>
                      <div className="mt-4">
                        <button
                          onClick={() => handleActionClick(act)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 text-white hover:bg-indigo-600 transition cursor-pointer"
                        >
                          {pickLang(lang, {
                            en: act.cta_en,
                            uz: act.cta_uz,
                            ru: act.cta_ru,
                          })}
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Telegram Morning Brief Preview */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl bg-slate-900 text-slate-100 p-5 shadow-md border border-slate-800 h-full flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-sky-500/20 text-sky-400 flex items-center justify-center">
                  <Send className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">{t(lang, 'telegramDigest')}</h3>
                  <p className="text-xs text-slate-400">@TextilePilotBot • 07:30 Asia/Tashkent</p>
                </div>
              </div>
              <button
                onClick={handleCopyTelegram}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 transition cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? t(lang, 'copied') : t(lang, 'copyTelegram')}
              </button>
            </div>

            <div className="mt-4 flex-1 rounded-xl bg-slate-950/80 border border-slate-800 p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap text-slate-200">
              {pickLang(lang, {
                en: digest.telegram_text_en,
                uz: digest.telegram_text_uz,
                ru: digest.telegram_text_ru,
              })}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
              <span>
                {pickLang(lang, {
                  en: 'Deterministic metrics + AI plain-language brief',
                  uz: 'Raqamlar Python kodda aniq hisoblangan',
                  ru: 'Точный расчет в коде + сводка ИИ',
                })}
              </span>
              <button
                onClick={() => onNavigate('advisor')}
                className="text-sky-400 hover:text-sky-300 font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                {t(lang, 'navAdvisor')} <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
