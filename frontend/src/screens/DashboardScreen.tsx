import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  Briefcase,
  Calendar,
  Check,
  Copy,
  DollarSign,
  Package,
  RefreshCw,
  Repeat,
  Send,
  TrendingUp,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toast } from 'sonner';
import { api } from '../api';
import {
  AICommandPanel,
  BorderBeam,
  LiveMarquee,
  NumberTicker,
  SpotlightCard,
} from '../components/ui/magic';
import { Badge, Button } from '../components/ui/primitives';
import { useAppPreferences } from '../context/AppPreferencesContext';
import { pickLang, t } from '../i18n';
import { formatDateTimeLabel, formatUsd } from '../lib/utils';
import type { DigestAction, NavTab } from '../types';

const TAB_TO_PATH: Record<NavTab, string> = {
  dashboard: '/',
  orders: '/orders',
  order_detail: '/orders',
  crm: '/crm',
  calendar: '/calendar',
  products: '/products',
  workforce: '/workforce',
  cash: '/cash',
  advisor: '/advisor',
  exchange: '/exchange',
};

export function DashboardScreen() {
  const navigate = useNavigate();
  const { lang } = useAppPreferences();
  const [copied, setCopied] = useState(false);

  const digestQuery = useQuery({
    queryKey: ['digest'],
    queryFn: () => api.getDigest(),
  });

  const cashQuery = useQuery({
    queryKey: ['cash'],
    queryFn: () => api.getCash(),
  });

  const dealsQuery = useQuery({
    queryKey: ['crm-deals'],
    queryFn: api.getCrmDeals,
  });

  const appointmentsQuery = useQuery({
    queryKey: ['appointments'],
    queryFn: api.getAppointments,
  });

  const digest = digestQuery.data;

  const handleCopyTelegram = () => {
    if (!digest) return;
    const txt = pickLang(lang, {
      en: digest.telegram_text_en,
      uz: digest.telegram_text_uz,
      ru: digest.telegram_text_ru,
    });
    navigator.clipboard.writeText(txt);
    setCopied(true);
    toast.success(
      pickLang(lang, {
        en: 'Telegram morning brief copied to clipboard',
        uz: 'Telegram ertalabki xulosasi nusxalandi',
        ru: 'Утренняя сводка для Telegram скопирована',
      })
    );
    setTimeout(() => setCopied(false), 2000);
  };

  const handleActionClick = (act: DigestAction) => {
    if (act.order_id) {
      navigate(`/orders/${act.order_id}`);
    } else {
      navigate(TAB_TO_PATH[act.target_tab] || '/');
    }
  };

  if (digestQuery.isLoading || !digest) {
    return (
      <div className="space-y-6">
        <div className="h-10 rounded-xl bg-slate-200/70 dark:bg-slate-800/60 animate-pulse" />
        <div className="grid gap-4 md:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-32 rounded-2xl bg-slate-200/70 dark:bg-slate-800/60 animate-pulse"
            />
          ))}
        </div>
      </div>
    );
  }

  const { kpis } = digest;
  const openDeals = (dealsQuery.data || []).filter((d) => d.stage !== 'lost');
  const pipelineTotal = openDeals.reduce((acc, d) => acc + Number(d.estimated_value_usd || 0), 0);
  const upcomingCalls = (appointmentsQuery.data || []).filter((a) => a.status === 'scheduled');

  const marqueeItems = [
    <span key="m1" className="font-medium text-slate-700 dark:text-slate-300">
      <strong className="text-rose-500">ORD-2026-101:</strong> 352 kg Navy Interlock match found at
      Chust SpinTex (18 km)
    </span>,
    <span key="m2" className="font-medium text-slate-700 dark:text-slate-300">
      <strong className="text-indigo-500">CRM Pipeline:</strong> {openDeals.length} active export
      deals ({formatUsd(pipelineTotal)})
    </span>,
    <span key="m3" className="font-medium text-slate-700 dark:text-slate-300">
      <strong className="text-emerald-500">GSP+ Export:</strong> Duty-free EU apparel corridor
      active (Poland · Germany · Italy)
    </span>,
    <span key="m4" className="font-medium text-slate-700 dark:text-slate-300">
      <strong className="text-amber-500">Workforce W1:</strong> Sewing line at 122% load · Knitting
      has spare hours to monetize
    </span>,
  ];

  const kpiCards = [
    {
      path: '/orders',
      label: t(lang, 'kpiActiveOrders'),
      num: kpis.active_orders,
      prefix: '',
      icon: Package,
      badge: `${kpis.medium_risk_orders} tight buffer`,
      badgeVariant: 'indigo' as const,
      spotlight: 'rgba(99, 102, 241, 0.16)',
    },
    {
      path: '/orders',
      label: t(lang, 'kpiHighRisk'),
      num: kpis.high_risk_orders,
      prefix: '',
      icon: AlertTriangle,
      badge: 'Action needed',
      badgeVariant: 'rose' as const,
      tone: 'text-rose-600 dark:text-rose-400',
      spotlight: 'rgba(244, 63, 94, 0.16)',
    },
    {
      path: '/cash',
      label: t(lang, 'kpiOverdueCash'),
      num: kpis.overdue_receivables,
      prefix: '$',
      icon: DollarSign,
      badge: `+$${kpis.inflow_30d.toLocaleString()} 30d inflow`,
      badgeVariant: 'amber' as const,
      spotlight: 'rgba(245, 158, 11, 0.15)',
    },
    {
      path: '/crm',
      label: pickLang(lang, {
        en: 'CRM Export Pipeline',
        uz: 'CRM Eksport Voronkasi',
        ru: 'Воронка CRM (Экспорт)',
      }),
      num: pipelineTotal,
      prefix: '$',
      icon: Briefcase,
      badge: `${openDeals.length} active deals`,
      badgeVariant: 'emerald' as const,
      spotlight: 'rgba(16, 185, 129, 0.16)',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Live B2B & Floor Pulse Marquee */}
      <LiveMarquee items={marqueeItems} />

      {/* Bento Hero KPIs with MagicUI NumberTicker */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((card, i) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05, duration: 0.3 }}
            >
              <SpotlightCard
                onClick={() => navigate(card.path)}
                spotlightColor={card.spotlight}
                className="h-full flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {card.label}
                  </span>
                  <div className="rounded-xl bg-slate-100 p-2 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    <Icon className="w-4 h-4" />
                  </div>
                </div>
                <div>
                  <div
                    className={`text-3xl font-extrabold tracking-tight ${
                      card.tone || 'text-slate-900 dark:text-white'
                    }`}
                  >
                    <NumberTicker value={card.num} prefix={card.prefix} />
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <Badge variant={card.badgeVariant}>{card.badge}</Badge>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                  </div>
                </div>
              </SpotlightCard>
            </motion.div>
          );
        })}
      </div>

      {/* Main Control Tower Bento Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left 7 cols: Top 3 Executive Priorities + 30d Cash Pulse Chart */}
        <div className="lg:col-span-7 space-y-6">
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {t(lang, 'topThreeTitle')}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Deterministic delay, skill-gap & cash engines · Ranked for floor action
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => api.getDigest(true).then(() => digestQuery.refetch())}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Sync
              </Button>
            </div>

            <div className="space-y-3">
              {digest.top_actions.map((act, idx) => {
                const isFirst = idx === 0;
                return (
                  <motion.div
                    key={act.priority}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.06 }}
                    className="relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#0D1324]"
                  >
                    {isFirst && <BorderBeam />}
                    <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <Badge
                            variant={
                              act.severity === 'critical'
                                ? 'rose'
                                : act.severity === 'high'
                                ? 'amber'
                                : 'indigo'
                            }
                          >
                            #{act.priority} · {act.category.toUpperCase()}
                          </Badge>
                          {isFirst && <Badge variant="indigo">Priority Checkpoint</Badge>}
                        </div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                          {pickLang(lang, {
                            en: act.title_en,
                            uz: act.title_uz,
                            ru: act.title_ru,
                          })}
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                          {pickLang(lang, {
                            en: act.detail_en,
                            uz: act.detail_uz,
                            ru: act.detail_ru,
                          })}
                        </p>
                      </div>
                      <Button
                        variant={isFirst ? 'primary' : 'outline'}
                        size="md"
                        onClick={() => handleActionClick(act)}
                        className="shrink-0"
                      >
                        {pickLang(lang, {
                          en: act.cta_en,
                          uz: act.cta_uz,
                          ru: act.cta_ru,
                        })}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </section>

          {/* Recharts 30-Day Cashflow & Liquidity Pulse */}
          {cashQuery.data && (
            <SpotlightCard className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-indigo-500" />
                    30-Day Cash Inflow vs Outflow Pulse
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Live receivables & material/payroll commitments across active export contracts
                  </p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => navigate('/cash')}>
                  Open Cash <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </div>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={cashQuery.data.cashflow_30d_chart}
                    margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="inflowGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="outflowGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94a3b8' }} />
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
                    <Area
                      type="monotone"
                      dataKey="inflow"
                      name="Inflow ($)"
                      stroke="#10b981"
                      strokeWidth={2.5}
                      fill="url(#inflowGrad)"
                    />
                    <Area
                      type="monotone"
                      dataKey="outflow"
                      name="Outflow ($)"
                      stroke="#6366f1"
                      strokeWidth={2}
                      fill="url(#outflowGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </SpotlightCard>
          )}
        </div>

        {/* Right 5 cols: Dark AI Telegram Brief + Exchange Shortcut + Upcoming Buyer Schedule */}
        <div className="lg:col-span-5 space-y-6">
          <AICommandPanel
            title={t(lang, 'telegramDigest')}
            badge="AI MORNING BRIEF · TELEGRAM"
            actions={
              <Button variant="primary" size="sm" onClick={handleCopyTelegram}>
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? t(lang, 'copied') : t(lang, 'copyTelegram')}
              </Button>
            }
          >
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3.5 font-mono text-[12px] text-slate-200 whitespace-pre-wrap leading-relaxed">
              {pickLang(lang, {
                en: digest.telegram_text_en,
                uz: digest.telegram_text_uz,
                ru: digest.telegram_text_ru,
              })}
            </div>
            <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Send className="w-3 h-3 text-indigo-400" />
                Ready for Namangan floor managers group
              </span>
              <button
                onClick={() => navigate('/exchange')}
                className="text-indigo-300 hover:text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Repeat className="w-3 h-3" />
                {kpis.exchange_matches_count} Exchange matches
              </button>
            </div>
          </AICommandPanel>

          {/* Upcoming Buyer & Floor Schedule Preview */}
          <SpotlightCard className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Calendar className="w-4 h-4 text-indigo-500" />
                Upcoming Buyer & Audit Schedule
              </h3>
              <Button variant="ghost" size="sm" onClick={() => navigate('/calendar')}>
                Calendar <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {upcomingCalls.slice(0, 4).map((apt) => (
                <div
                  key={apt.id}
                  onClick={() => navigate('/calendar')}
                  className="py-2.5 flex items-start justify-between gap-3 cursor-pointer hover:opacity-80"
                >
                  <div>
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {apt.title}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {apt.location}
                    </div>
                  </div>
                  <Badge variant="indigo" className="shrink-0">
                    {formatDateTimeLabel(apt.start_time)}
                  </Badge>
                </div>
              ))}
            </div>
          </SpotlightCard>
        </div>
      </div>
    </div>
  );
}
