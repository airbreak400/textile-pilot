import { useEffect, useState } from 'react';
import {
  Compass,
  DollarSign,
  Factory as FactoryIcon,
  Globe,
  LayoutDashboard,
  Package,
  Repeat,
  RotateCcw,
  Users,
} from 'lucide-react';
import { api } from './api';
import { t } from './i18n';
import { CashScreen } from './screens/CashScreen';
import { DashboardScreen } from './screens/DashboardScreen';
import { ExchangeScreen } from './screens/ExchangeScreen';
import { MarketAdvisorScreen } from './screens/MarketAdvisorScreen';
import { OrderDetailScreen } from './screens/OrderDetailScreen';
import { OrdersBoardScreen } from './screens/OrdersBoardScreen';
import { WorkforceScreen } from './screens/WorkforceScreen';
import type { Factory, Lang, NavTab } from './types';

const LANG_OPTIONS: { code: Lang; flag: string; label: string }[] = [
  { code: 'uz', flag: '🇺🇿', label: "O'zbek" },
  { code: 'ru', flag: '🇷🇺', label: 'Русский' },
  { code: 'en', flag: '🇬🇧', label: 'English' },
];

export function App() {
  const [lang, setLang] = useState<Lang>(() => {
    const saved = localStorage.getItem('tp_lang');
    if (saved === 'uz' || saved === 'ru' || saved === 'en') return saved;
    return 'uz';
  });
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [factory, setFactory] = useState<Factory | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    localStorage.setItem('tp_lang', lang);
  }, [lang]);

  useEffect(() => {
    api.getCurrentFactory().then(setFactory).catch(console.error);
  }, [refreshKey]);

  const handleNavigate = (tab: NavTab, orderId?: number) => {
    if (orderId) {
      setSelectedOrderId(orderId);
      setActiveTab('order_detail');
    } else {
      setActiveTab(tab);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResetDemo = async () => {
    setResetting(true);
    try {
      await api.resetDemo();
      setRefreshKey((k) => k + 1);
      setActiveTab('dashboard');
    } finally {
      setResetting(false);
    }
  };

  const navItems: { id: NavTab; labelKey: string; icon: typeof LayoutDashboard }[] = [
    { id: 'dashboard', labelKey: 'navDashboard', icon: LayoutDashboard },
    { id: 'orders', labelKey: 'navOrders', icon: Package },
    { id: 'workforce', labelKey: 'navWorkforce', icon: Users },
    { id: 'cash', labelKey: 'navCash', icon: DollarSign },
    { id: 'advisor', labelKey: 'navAdvisor', icon: Compass },
    { id: 'exchange', labelKey: 'navExchange', icon: Repeat },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-slate-950 text-slate-200 border-r border-slate-900">
        <div className="p-5 border-b border-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white font-black flex items-center justify-center text-lg">
              TP
            </div>
            <div>
              <div className="font-bold text-white leading-tight">{t(lang, 'appTitle')}</div>
              <div className="text-[11px] text-slate-400">AI Control Tower</div>
            </div>
          </div>

          {factory && (
            <div className="mt-4 rounded-xl bg-slate-900 border border-slate-800 p-3 text-xs">
              <div className="text-slate-400 flex items-center gap-1.5">
                <FactoryIcon className="w-3.5 h-3.5 text-indigo-400" />
                {t(lang, 'activeFactory')}
              </div>
              <div className="font-bold text-white mt-0.5">{factory.name}</div>
              <div className="text-slate-400">
                {factory.region} • {factory.monthly_capacity.toLocaleString()} pcs/mo
              </div>
            </div>
          )}
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              activeTab === item.id || (item.id === 'orders' && activeTab === 'order_detail');
            return (
              <button
                key={item.id}
                onClick={() => handleNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900'
                }`}
              >
                <Icon className="w-4 h-4" />
                {t(lang, item.labelKey)}
              </button>
            );
          })}
        </nav>

        {/* Sidebar Language Switcher + Demo Reset */}
        <div className="p-4 border-t border-slate-800/80 space-y-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-indigo-400" />
              {t(lang, 'languageLabel')}
            </div>
            <div className="grid grid-cols-3 gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
              {LANG_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  onClick={() => setLang(opt.code)}
                  className={`py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    lang === opt.code
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {opt.flag} {opt.code.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleResetDemo}
            disabled={resetting}
            className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-slate-300 border border-slate-800 cursor-pointer"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${resetting ? 'animate-spin' : ''}`} />
            {resetting ? t(lang, 'resetting') : t(lang, 'resetDemo')}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen pb-16 lg:pb-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="lg:hidden w-8 h-8 rounded-xl bg-indigo-600 text-white font-bold flex items-center justify-center text-sm">
              TP
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-bold text-slate-900">
                {factory?.name || 'Nurafshon Trikotaj'}{' '}
                <span className="text-xs font-normal text-slate-500">
                  ({factory?.region || 'Namangan'})
                </span>
              </h1>
              <p className="hidden sm:block text-xs text-slate-500">{t(lang, 'appSubtitle')}</p>
            </div>
          </div>

          {/* Quick Demo Storyline Bar + Prominent Trilingual Switcher */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="hidden xl:flex items-center gap-1 bg-slate-100 rounded-xl p-1 text-xs">
              <span className="px-2 font-semibold text-slate-500">{t(lang, 'demoFlowLabel')}</span>
              <button
                onClick={() => handleNavigate('dashboard')}
                className="px-2 py-1 rounded-lg hover:bg-white font-medium text-slate-700 cursor-pointer"
              >
                1. Digest
              </button>
              <span className="text-slate-300">→</span>
              <button
                onClick={async () => {
                  const list = await api.getOrders({ risk_level: 'high' });
                  if (list[0]) handleNavigate('order_detail', list[0].id);
                  else handleNavigate('orders');
                }}
                className="px-2 py-1 rounded-lg hover:bg-white font-medium text-rose-600 cursor-pointer"
              >
                2. Risk
              </button>
              <span className="text-slate-300">→</span>
              <button
                onClick={() => handleNavigate('exchange')}
                className="px-2 py-1 rounded-lg hover:bg-white font-medium text-emerald-700 cursor-pointer"
              >
                3. Exchange
              </button>
              <span className="text-slate-300">→</span>
              <button
                onClick={() => handleNavigate('advisor')}
                className="px-2 py-1 rounded-lg hover:bg-white font-medium text-indigo-600 cursor-pointer"
              >
                4. Advisor
              </button>
            </div>

            {/* Prominent UZ / RU / EN Switcher Pill Bar */}
            <div
              role="group"
              aria-label="Language Switcher"
              className="inline-flex items-center gap-1 rounded-xl border-2 border-indigo-100 bg-slate-100 p-1 shadow-2xs"
            >
              {LANG_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  onClick={() => setLang(opt.code)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    lang === opt.code
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  <span>{opt.flag}</span>
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>
        </header>

        {/* Active Screen */}
        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardScreen
              lang={lang}
              refreshKey={refreshKey}
              onNavigate={handleNavigate}
            />
          )}
          {activeTab === 'orders' && (
            <OrdersBoardScreen
              lang={lang}
              refreshKey={refreshKey}
              onSelectOrder={(id) => handleNavigate('order_detail', id)}
              onDataMutated={() => setRefreshKey((k) => k + 1)}
            />
          )}
          {activeTab === 'order_detail' && selectedOrderId && (
            <OrderDetailScreen
              lang={lang}
              orderId={selectedOrderId}
              refreshKey={refreshKey}
              onBack={() => handleNavigate('orders')}
              onGoExchange={() => handleNavigate('exchange')}
              onDataMutated={() => setRefreshKey((k) => k + 1)}
            />
          )}
          {activeTab === 'workforce' && (
            <WorkforceScreen
              lang={lang}
              refreshKey={refreshKey}
              onSelectOrder={(id) => handleNavigate('order_detail', id)}
              onDataMutated={() => setRefreshKey((k) => k + 1)}
            />
          )}
          {activeTab === 'cash' && (
            <CashScreen
              lang={lang}
              refreshKey={refreshKey}
              onSelectOrder={(id) => handleNavigate('order_detail', id)}
              onDataMutated={() => setRefreshKey((k) => k + 1)}
            />
          )}
          {activeTab === 'advisor' && <MarketAdvisorScreen lang={lang} factory={factory} />}
          {activeTab === 'exchange' && (
            <ExchangeScreen
              lang={lang}
              refreshKey={refreshKey}
              onSelectOrder={(id) => handleNavigate('order_detail', id)}
              onDataMutated={() => setRefreshKey((k) => k + 1)}
            />
          )}
        </main>
      </div>

      {/* Mobile Floor-Manager Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 grid grid-cols-6 py-1.5 px-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            activeTab === item.id || (item.id === 'orders' && activeTab === 'order_detail');
          return (
            <button
              key={item.id}
              onClick={() => handleNavigate(item.id)}
              className={`flex flex-col items-center justify-center py-1 text-[10px] font-semibold ${
                isActive ? 'text-indigo-600' : 'text-slate-500'
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5" />
              <span className="truncate max-w-[54px]">{t(lang, item.labelKey).split(' ')[0]}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export default App;
