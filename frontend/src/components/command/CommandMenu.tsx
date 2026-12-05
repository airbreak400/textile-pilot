import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Command } from 'cmdk';
import {
  Compass,
  DollarSign,
  Globe,
  LayoutDashboard,
  Moon,
  Package,
  Repeat,
  RotateCcw,
  Search,
  Sun,
  Users,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../api';
import { useAppPreferences } from '../../context/AppPreferencesContext';
import { productLabel, statusLabel, t } from '../../i18n';

export function CommandMenu() {
  const navigate = useNavigate();
  const {
    lang,
    setLang,
    theme,
    toggleTheme,
    commandOpen,
    setCommandOpen,
    resetDemo,
  } = useAppPreferences();
  const [search, setSearch] = useState('');

  const ordersQuery = useQuery({
    queryKey: ['orders', 'cmdk'],
    queryFn: () => api.getOrders(),
    enabled: commandOpen,
  });

  const filteredOrders = useMemo(() => {
    const list = ordersQuery.data || [];
    const q = search.trim().toLowerCase();
    if (!q) return list.slice(0, 5);
    return list
      .filter(
        (o) =>
          o.order_number.toLowerCase().includes(q) ||
          o.client_name.toLowerCase().includes(q) ||
          o.product_name.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [ordersQuery.data, search]);

  if (!commandOpen) return null;

  const run = (fn: () => void) => {
    setCommandOpen(false);
    setSearch('');
    fn();
  };

  const navActions = [
    { path: '/', label: t(lang, 'navDashboard'), icon: LayoutDashboard },
    { path: '/orders', label: t(lang, 'navOrders'), icon: Package },
    { path: '/workforce', label: t(lang, 'navWorkforce'), icon: Users },
    { path: '/cash', label: t(lang, 'navCash'), icon: DollarSign },
    { path: '/advisor', label: t(lang, 'navAdvisor'), icon: Compass },
    { path: '/exchange', label: t(lang, 'navExchange'), icon: Repeat },
  ];

  return (
    <div
      onClick={() => setCommandOpen(false)}
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/40 pt-[14vh] px-4 backdrop-blur-[1px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-950"
      >
        <Command shouldFilter={false} className="w-full">
          <div className="flex items-center gap-2.5 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <Command.Input
              autoFocus
              value={search}
              onValueChange={setSearch}
              placeholder={t(lang, 'cmdPlaceholder')}
              className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
            />
            <kbd className="rounded border border-slate-200 px-1.5 py-0.5 text-[10px] font-mono text-slate-400 dark:border-slate-800">
              ESC
            </kbd>
          </div>

          <Command.List className="max-h-[340px] overflow-y-auto p-2 space-y-2 text-xs">
            <Command.Group
              heading={t(lang, 'cmdGroupNavigation')}
              className="[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:text-slate-400"
            >
              {navActions
                .filter(
                  (a) => !search.trim() || a.label.toLowerCase().includes(search.toLowerCase())
                )
                .map((item) => {
                  const Icon = item.icon;
                  return (
                    <Command.Item
                      key={item.path}
                      onSelect={() => run(() => navigate(item.path))}
                      className="flex items-center justify-between rounded-lg px-2.5 py-2 text-slate-700 aria-selected:bg-slate-100 cursor-pointer dark:text-slate-200 dark:aria-selected:bg-slate-800"
                    >
                      <span className="flex items-center gap-2.5 font-medium">
                        <Icon className="w-3.5 h-3.5 text-slate-400" />
                        {item.label}
                      </span>
                    </Command.Item>
                  );
                })}
            </Command.Group>

            {filteredOrders.length > 0 && (
              <Command.Group
                heading={t(lang, 'cmdGroupOrders')}
                className="[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:text-slate-400"
              >
                {filteredOrders.map((ord) => (
                  <Command.Item
                    key={`ord-${ord.id}`}
                    onSelect={() => run(() => navigate(`/orders/${ord.id}`))}
                    className="flex items-center justify-between rounded-lg px-2.5 py-2 text-slate-700 aria-selected:bg-slate-100 cursor-pointer dark:text-slate-200 dark:aria-selected:bg-slate-800"
                  >
                    <div className="truncate">
                      <span className="font-mono font-medium mr-2">{ord.order_number}</span>
                      <span>{ord.client_name}</span>
                      <span className="text-slate-400 ml-1.5">
                        · {productLabel(lang, ord.product_name, ord.product_name_uz)}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-400 shrink-0 ml-2">
                      {statusLabel(lang, ord.status)}
                    </span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            <Command.Group
              heading={t(lang, 'cmdGroupActions')}
              className="[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:text-slate-400"
            >
              <Command.Item
                onSelect={() => run(toggleTheme)}
                className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-slate-700 aria-selected:bg-slate-100 cursor-pointer dark:text-slate-200 dark:aria-selected:bg-slate-800"
              >
                {theme === 'dark' ? (
                  <Sun className="w-3.5 h-3.5 text-slate-400" />
                ) : (
                  <Moon className="w-3.5 h-3.5 text-slate-400" />
                )}
                <span>{theme === 'dark' ? t(lang, 'cmdSwitchLight') : t(lang, 'cmdSwitchDark')}</span>
              </Command.Item>
              {(['uz', 'ru', 'en'] as const).map((code) => (
                <Command.Item
                  key={code}
                  onSelect={() => run(() => setLang(code))}
                  className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-slate-700 aria-selected:bg-slate-100 cursor-pointer dark:text-slate-200 dark:aria-selected:bg-slate-800"
                >
                  <Globe className="w-3.5 h-3.5 text-slate-400" />
                  <span>
                    {t(lang, 'cmdSwitchLang')}: {code.toUpperCase()}
                  </span>
                </Command.Item>
              ))}
              <Command.Item
                onSelect={() =>
                  run(() => {
                    resetDemo();
                    navigate('/');
                  })
                }
                className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-rose-600 aria-selected:bg-rose-50 cursor-pointer dark:text-rose-400 dark:aria-selected:bg-rose-950/40"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t(lang, 'resetDemo')}</span>
              </Command.Item>
            </Command.Group>
          </Command.List>
        </Command>
      </div>
    </div>
  );
}
