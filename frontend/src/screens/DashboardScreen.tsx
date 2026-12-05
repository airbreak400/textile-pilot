import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Check, Copy, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { api } from '../api';
import { Badge, Button } from '../components/ui/primitives';
import { useAppPreferences } from '../context/AppPreferencesContext';
import { pickLang, t } from '../i18n';
import { formatUsd } from '../lib/utils';
import type { DigestAction, NavTab } from '../types';

const TAB_TO_PATH: Record<NavTab, string> = {
  dashboard: '/',
  orders: '/orders',
  order_detail: '/orders',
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
    toast.success(t(lang, 'copied'));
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
      <div className="grid gap-4 sm:grid-cols-4 animate-pulse">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-24 rounded-xl bg-slate-100 dark:bg-slate-900" />
        ))}
      </div>
    );
  }

  const { kpis } = digest;

  const stats = [
    { path: '/orders', label: t(lang, 'kpiActiveOrders'), value: String(kpis.active_orders) },
    {
      path: '/orders',
      label: t(lang, 'kpiHighRisk'),
      value: String(kpis.high_risk_orders),
      alert: kpis.high_risk_orders > 0,
    },
    {
      path: '/cash',
      label: t(lang, 'kpiOverdueCash'),
      value: formatUsd(kpis.overdue_receivables),
    },
    {
      path: '/exchange',
      label: t(lang, 'kpiExchangeMatches'),
      value: String(kpis.exchange_matches_count),
    },
  ];

  return (
    <div className="space-y-10 min-w-0">
      {/* Minimalist KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <button
            key={s.label}
            onClick={() => navigate(s.path)}
            className="text-left rounded-xl border border-slate-200/80 p-4 hover:border-slate-300 transition cursor-pointer dark:border-slate-800 dark:hover:border-slate-700"
          >
            <div className="text-xs text-slate-500 dark:text-slate-400">{s.label}</div>
            <div
              className={`mt-1.5 text-2xl font-semibold tracking-tight font-mono ${
                s.alert ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-white'
              }`}
            >
              {s.value}
            </div>
          </button>
        ))}
      </div>

      {/* Priorities + Morning Brief */}
      <div className="grid gap-8 lg:grid-cols-12 min-w-0">
        <section className="lg:col-span-7 min-w-0 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              {t(lang, 'topThreeTitle')}
            </h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => api.getDigest(true).then(() => digestQuery.refetch())}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              {t(lang, 'sync')}
            </Button>
          </div>

          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 dark:divide-slate-800/80 dark:border-slate-800">
            {digest.top_actions.map((act) => (
              <div
                key={act.priority}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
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
                      #{act.priority}
                    </Badge>
                    <h3 className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {pickLang(lang, {
                        en: act.title_en,
                        uz: act.title_uz,
                        ru: act.title_ru,
                      })}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {pickLang(lang, {
                      en: act.detail_en,
                      uz: act.detail_uz,
                      ru: act.detail_ru,
                    })}
                  </p>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleActionClick(act)}
                  className="shrink-0 self-start sm:self-center"
                >
                  {pickLang(lang, {
                    en: act.cta_en,
                    uz: act.cta_uz,
                    ru: act.cta_ru,
                  })}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 min-w-0 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              {t(lang, 'telegramDigest')}
            </h2>
            <Button variant="secondary" size="sm" onClick={handleCopyTelegram}>
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? t(lang, 'copied') : t(lang, 'copyTelegram')}
            </Button>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 font-mono text-xs text-slate-700 whitespace-pre-wrap break-words leading-relaxed dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300">
            {pickLang(lang, {
              en: digest.telegram_text_en,
              uz: digest.telegram_text_uz,
              ru: digest.telegram_text_ru,
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
