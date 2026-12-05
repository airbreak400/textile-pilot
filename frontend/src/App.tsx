import { lazy, Suspense, useEffect, useState } from 'react';
import {
  Compass,
  DollarSign,
  LayoutDashboard,
  Moon,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Repeat,
  RotateCcw,
  Search,
  Sun,
  Users,
} from 'lucide-react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import { CommandMenu } from './components/command/CommandMenu';
import { useAppPreferences } from './context/AppPreferencesContext';
import { t } from './i18n';
import { cn } from './lib/utils';
import { DashboardScreen } from './screens/DashboardScreen';
import type { Lang } from './types';

const OrdersBoardScreen = lazy(() =>
  import('./screens/OrdersBoardScreen').then((m) => ({ default: m.OrdersBoardScreen }))
);
const OrderDetailScreen = lazy(() =>
  import('./screens/OrderDetailScreen').then((m) => ({ default: m.OrderDetailScreen }))
);
const WorkforceScreen = lazy(() =>
  import('./screens/WorkforceScreen').then((m) => ({ default: m.WorkforceScreen }))
);
const CashScreen = lazy(() =>
  import('./screens/CashScreen').then((m) => ({ default: m.CashScreen }))
);
const MarketAdvisorScreen = lazy(() =>
  import('./screens/MarketAdvisorScreen').then((m) => ({ default: m.MarketAdvisorScreen }))
);
const ExchangeScreen = lazy(() =>
  import('./screens/ExchangeScreen').then((m) => ({ default: m.ExchangeScreen }))
);

const LANG_OPTIONS: { code: Lang; label: string }[] = [
  { code: 'uz', label: 'UZ' },
  { code: 'ru', label: 'RU' },
  { code: 'en', label: 'EN' },
];

export function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    lang,
    setLang,
    theme,
    toggleTheme,
    setCommandOpen,
    factory,
    resetDemo,
    isResetting,
  } = useAppPreferences();

  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() => {
    const saved = localStorage.getItem('tp_sidebar_open');
    return saved !== 'false';
  });

  useEffect(() => {
    localStorage.setItem('tp_sidebar_open', String(sidebarOpen));
  }, [sidebarOpen]);

  const navItems = [
    { path: '/', labelKey: 'navDashboard', icon: LayoutDashboard },
    { path: '/orders', labelKey: 'navOrders', icon: Package },
    { path: '/workforce', labelKey: 'navWorkforce', icon: Users },
    { path: '/cash', labelKey: 'navCash', icon: DollarSign },
    { path: '/advisor', labelKey: 'navAdvisor', icon: Compass },
    { path: '/exchange', labelKey: 'navExchange', icon: Repeat },
  ];

  const isPathActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100 flex flex-col lg:flex-row">
      {/* Collapsible Left Sidebar */}
      <aside
        className={cn(
          'hidden lg:flex lg:w-52 lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 z-30 border-r border-slate-200/80 bg-white dark:border-slate-800/80 dark:bg-slate-950 transition-transform duration-200 ease-out',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="px-4 py-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="text-sm font-semibold tracking-tight text-slate-900 dark:text-white cursor-pointer"
          >
            {t(lang, 'appTitle')}
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            title={t(lang, 'hideSidebar')}
            aria-label={t(lang, 'hideSidebar')}
            className="rounded-lg p-1 text-slate-400 hover:text-slate-900 hover:bg-slate-100 dark:hover:text-white dark:hover:bg-slate-900 cursor-pointer"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 px-3 space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isPathActive(item.path);
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={cn(
                  'w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition cursor-pointer',
                  active
                    ? 'bg-slate-100 text-slate-900 dark:bg-slate-900 dark:text-white'
                    : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-900/60'
                )}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{t(lang, item.labelKey)}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-100 dark:border-slate-900">
          <button
            onClick={() => {
              resetDemo();
              navigate('/');
            }}
            disabled={isResetting}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer transition"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${isResetting ? 'animate-spin' : ''}`} />
            {isResetting ? t(lang, 'resetting') : t(lang, 'resetDemo')}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div
        className={cn(
          'flex-1 min-w-0 w-full flex flex-col min-h-screen pb-16 lg:pb-0 transition-[padding] duration-200 ease-out',
          sidebarOpen ? 'lg:pl-52' : 'lg:pl-0'
        )}
      >
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-slate-100 bg-white/90 px-4 sm:px-6 py-3 backdrop-blur-xs dark:border-slate-900 dark:bg-slate-950/90">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              title={sidebarOpen ? t(lang, 'hideSidebar') : t(lang, 'showSidebar')}
              aria-label={sidebarOpen ? t(lang, 'hideSidebar') : t(lang, 'showSidebar')}
              className="hidden lg:inline-flex items-center justify-center rounded-lg p-1.5 text-slate-400 hover:text-slate-900 hover:bg-slate-100 dark:hover:text-white dark:hover:bg-slate-900 cursor-pointer"
            >
              {sidebarOpen ? (
                <PanelLeftClose className="w-4 h-4" />
              ) : (
                <PanelLeftOpen className="w-4 h-4" />
              )}
            </button>
            <h1 className="text-xs sm:text-sm font-medium text-slate-900 dark:text-white truncate">
              {factory?.name || 'Nurafshon Trikotaj'}
              <span className="ml-2 font-normal text-slate-400">
                {factory?.region || 'Namangan'}
              </span>
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-500 hover:border-slate-300 hover:text-slate-900 transition cursor-pointer dark:border-slate-800 dark:text-slate-400 dark:hover:text-white"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t(lang, 'spotlightSearch')}</span>
              <kbd className="text-[10px] font-mono text-slate-400">⌘K</kbd>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="rounded-lg p-1.5 text-slate-400 hover:text-slate-900 hover:bg-slate-100 dark:hover:text-white dark:hover:bg-slate-900 cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <div role="group" aria-label="Language" className="inline-flex items-center gap-2 pl-1 text-xs">
              {LANG_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  onClick={() => setLang(opt.code)}
                  className={cn(
                    'cursor-pointer transition',
                    lang === opt.code
                      ? 'font-semibold text-slate-900 dark:text-white'
                      : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </header>

        <main className="flex-1 min-w-0 w-full max-w-6xl mx-auto p-4 sm:p-8 overflow-x-hidden">
          <Suspense
            fallback={
              <div className="h-48 rounded-xl bg-slate-100 dark:bg-slate-900 animate-pulse" />
            }
          >
            <Routes>
              <Route path="/" element={<DashboardScreen />} />
              <Route path="/orders" element={<OrdersBoardScreen />} />
              <Route path="/orders/:orderId" element={<OrderDetailScreen />} />
              <Route path="/workforce" element={<WorkforceScreen />} />
              <Route path="/cash" element={<CashScreen />} />
              <Route path="/advisor" element={<MarketAdvisorScreen />} />
              <Route path="/exchange" element={<ExchangeScreen />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-xs grid grid-cols-6 py-1.5 px-1 dark:border-slate-800 dark:bg-slate-950/95">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isPathActive(item.path);
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={cn(
                'flex flex-col items-center justify-center py-1 text-[10px] font-medium cursor-pointer',
                active ? 'text-slate-900 dark:text-white' : 'text-slate-400'
              )}
            >
              <Icon className="w-4 h-4 mb-0.5" />
              <span className="truncate max-w-[52px]">{t(lang, item.labelKey)}</span>
            </button>
          );
        })}
      </nav>

      <CommandMenu />
      <Toaster position="bottom-right" richColors theme={theme} />
    </div>
  );
}

export default App;
