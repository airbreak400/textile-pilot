import { lazy, Suspense, useEffect, useState } from 'react';
import {
  Briefcase,
  Calendar,
  Compass,
  DollarSign,
  Factory as FactoryIcon,
  Layers,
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
import { AnimatePresence, motion } from 'motion/react';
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
const CrmScreen = lazy(() =>
  import('./screens/CrmScreen').then((m) => ({ default: m.CrmScreen }))
);
const CalendarScreen = lazy(() =>
  import('./screens/CalendarScreen').then((m) => ({ default: m.CalendarScreen }))
);
const ProductsScreen = lazy(() =>
  import('./screens/ProductsScreen').then((m) => ({ default: m.ProductsScreen }))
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

  const navGroups = [
    {
      heading: t(lang, 'navGroupOperations'),
      items: [
        { path: '/', labelKey: 'navDashboard', icon: LayoutDashboard },
        { path: '/orders', labelKey: 'navOrders', icon: Package },
        { path: '/workforce', labelKey: 'navWorkforce', icon: Users },
        { path: '/cash', labelKey: 'navCash', icon: DollarSign },
      ],
    },
    {
      heading: t(lang, 'navGroupCrm'),
      items: [
        { path: '/crm', labelKey: 'navCrm', icon: Briefcase },
        { path: '/calendar', labelKey: 'navCalendar', icon: Calendar },
        { path: '/products', labelKey: 'navProducts', icon: Layers },
      ],
    },
    {
      heading: t(lang, 'navGroupNetwork'),
      items: [
        { path: '/exchange', labelKey: 'navExchange', icon: Repeat },
        { path: '/advisor', labelKey: 'navAdvisor', icon: Compass },
      ],
    },
  ];

  const isPathActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-slate-50 text-slate-900 dark:bg-[#060913] dark:text-slate-100 flex flex-col lg:flex-row transition-colors">
      {/* Desktop Executive Sidebar (Collapsible) */}
      <aside
        className={cn(
          'hidden lg:flex lg:w-60 lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 z-30 border-r border-slate-200/80 bg-white/95 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#090D1A]/95 transition-transform duration-200 ease-out',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="px-4 py-4 flex items-center justify-between gap-2">
          <div
            onClick={() => navigate('/')}
            className="flex items-center gap-2.5 cursor-pointer min-w-0"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-indigo-500 text-white shadow-md shadow-indigo-600/25">
              <FactoryIcon className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white truncate">
                {t(lang, 'appTitle')}
              </div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-indigo-600 dark:text-indigo-400 truncate">
                {t(lang, 'appSubtitle')}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            title={t(lang, 'hideSidebar')}
            aria-label={t(lang, 'hideSidebar')}
            className="rounded-lg p-1.5 text-slate-400 hover:text-slate-900 hover:bg-slate-100 dark:hover:text-white dark:hover:bg-slate-800 cursor-pointer transition"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-2 space-y-5 overflow-y-auto">
          {navGroups.map((grp) => (
            <div key={grp.heading} className="space-y-1">
              <div className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {grp.heading}
              </div>
              {grp.items.map((item) => {
                const Icon = item.icon;
                const active = isPathActive(item.path);
                return (
                  <button
                    key={item.path}
                    onClick={() => navigate(item.path)}
                    className={cn(
                      'relative w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer',
                      active
                        ? 'text-indigo-700 dark:text-white'
                        : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100/70 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800/50'
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="sidebar-active-pill"
                        transition={{ type: 'spring', bounce: 0.16, duration: 0.42 }}
                        className="absolute inset-0 rounded-xl bg-indigo-50 border border-indigo-200/70 dark:bg-indigo-600/25 dark:border-indigo-500/40"
                      />
                    )}
                    <Icon className="relative z-10 w-4 h-4 shrink-0" />
                    <span className="relative z-10">{t(lang, item.labelKey)}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="p-3 border-t border-slate-200/70 dark:border-slate-800/80">
          <button
            onClick={() => {
              resetDemo();
              navigate('/');
            }}
            disabled={isResetting}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 cursor-pointer transition"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${isResetting ? 'animate-spin' : ''}`} />
            {isResetting ? t(lang, 'resetting') : t(lang, 'resetDemo')}
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div
        className={cn(
          'flex-1 min-w-0 w-full flex flex-col min-h-screen pb-16 lg:pb-0 transition-[padding] duration-200 ease-out',
          sidebarOpen ? 'lg:pl-60' : 'lg:pl-0'
        )}
      >
        {/* Top Command Header */}
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 bg-white/85 px-4 sm:px-6 py-3 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#060913]/85 bg-dot-grid">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              title={sidebarOpen ? t(lang, 'hideSidebar') : t(lang, 'showSidebar')}
              aria-label={sidebarOpen ? t(lang, 'hideSidebar') : t(lang, 'showSidebar')}
              className="hidden lg:inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-1.5 text-slate-600 hover:text-indigo-600 hover:border-indigo-300 transition cursor-pointer dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-indigo-400"
            >
              {sidebarOpen ? (
                <PanelLeftClose className="w-4 h-4" />
              ) : (
                <PanelLeftOpen className="w-4 h-4" />
              )}
            </button>
            <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500 animate-pulse" />
            <h1 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
              {factory?.name || 'Nurafshon Trikotaj'}
              <span className="ml-2 font-normal text-slate-400">
                {factory?.region || 'Namangan'}
              </span>
            </h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Spotlight Command Trigger */}
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-500 hover:border-indigo-300 hover:text-slate-800 transition cursor-pointer dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:border-indigo-500/50 dark:hover:text-slate-200"
            >
              <Search className="w-3.5 h-3.5 text-indigo-500" />
              <span className="hidden sm:inline">{t(lang, 'spotlightSearch')}</span>
              <kbd className="rounded bg-white px-1.5 py-0.5 text-[10px] font-mono border border-slate-200 dark:bg-slate-800 dark:border-slate-700">
                ⌘K
              </kbd>
            </button>

            {/* Theme Switcher */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="rounded-xl border border-slate-200 bg-white p-1.5 text-slate-600 hover:text-indigo-600 hover:border-indigo-300 transition cursor-pointer dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-indigo-400"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Trilingual Switcher */}
            <div
              role="group"
              aria-label="Language"
              className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-0.5 text-[11px] dark:border-slate-800 dark:bg-slate-900"
            >
              {LANG_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  onClick={() => setLang(opt.code)}
                  className={cn(
                    'rounded-lg px-2 py-1 font-bold transition cursor-pointer',
                    lang === opt.code
                      ? 'bg-white text-indigo-600 shadow-2xs dark:bg-indigo-600 dark:text-white'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </header>

        {/* Animated Route Viewport */}
        <main className="flex-1 min-w-0 w-full max-w-7xl mx-auto p-4 sm:p-6 overflow-x-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
            >
              <Suspense
                fallback={
                  <div className="h-64 rounded-2xl bg-slate-200/70 dark:bg-slate-800/60 animate-pulse" />
                }
              >
                <Routes location={location}>
                  <Route path="/" element={<DashboardScreen />} />
                  <Route path="/orders" element={<OrdersBoardScreen />} />
                  <Route path="/orders/:orderId" element={<OrderDetailScreen />} />
                  <Route path="/crm" element={<CrmScreen />} />
                  <Route path="/calendar" element={<CalendarScreen />} />
                  <Route path="/products" element={<ProductsScreen />} />
                  <Route path="/workforce" element={<WorkforceScreen />} />
                  <Route path="/cash" element={<CashScreen />} />
                  <Route path="/advisor" element={<MarketAdvisorScreen />} />
                  <Route path="/exchange" element={<ExchangeScreen />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Suspense>
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md grid grid-cols-6 py-1.5 px-1 dark:border-slate-800 dark:bg-[#090D1A]/95">
        {[
          { path: '/', label: t(lang, 'navDashboard'), icon: LayoutDashboard },
          { path: '/orders', label: t(lang, 'navOrders'), icon: Package },
          { path: '/crm', label: 'CRM', icon: Briefcase },
          { path: '/calendar', label: t(lang, 'navCalendar'), icon: Calendar },
          { path: '/products', label: t(lang, 'navProducts'), icon: Layers },
          { path: '/exchange', label: t(lang, 'navExchange'), icon: Repeat },
        ].map((item) => {
          const Icon = item.icon;
          const active = isPathActive(item.path);
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={cn(
                'flex flex-col items-center justify-center py-1 text-[10px] font-semibold cursor-pointer',
                active ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400'
              )}
            >
              <Icon className="w-4 h-4 mb-0.5" />
              <span className="truncate max-w-[54px]">{item.label.split(' ')[0]}</span>
            </button>
          );
        })}
      </nav>

      {/* Global cmdk Command Menu + Sonner Notifications */}
      <CommandMenu />
      <Toaster position="bottom-right" richColors theme={theme} />
    </div>
  );
}

export default App;
