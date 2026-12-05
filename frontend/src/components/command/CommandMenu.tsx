import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Command } from 'cmdk';
import Fuse from 'fuse.js';
import {
  Briefcase,
  Calendar,
  Compass,
  DollarSign,
  Globe,
  Layers,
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
import { formatUsd } from '../../lib/utils';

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

  const dealsQuery = useQuery({
    queryKey: ['crm-deals'],
    queryFn: api.getCrmDeals,
    enabled: commandOpen,
  });

  const clientsQuery = useQuery({
    queryKey: ['clients'],
    queryFn: api.getClients,
    enabled: commandOpen,
  });

  const productsQuery = useQuery({
    queryKey: ['products'],
    queryFn: api.getProducts,
    enabled: commandOpen,
  });

  const fuzzyResults = useMemo(() => {
    const q = search.trim();
    const orders = ordersQuery.data || [];
    const deals = dealsQuery.data || [];
    const clients = clientsQuery.data || [];
    const products = productsQuery.data || [];

    if (!q) {
      return {
        orders: orders.slice(0, 4),
        deals: deals.slice(0, 3),
        clients: clients.slice(0, 3),
        products: products.slice(0, 3),
      };
    }

    const orderFuse = new Fuse(orders, {
      keys: ['order_number', 'client_name', 'product_name', 'status'],
      threshold: 0.35,
    });
    const dealFuse = new Fuse(deals, {
      keys: ['title', 'buyer_company', 'buyer_country', 'stage'],
      threshold: 0.35,
    });
    const clientFuse = new Fuse(clients, {
      keys: ['name', 'country', 'city', 'contact'],
      threshold: 0.35,
    });
    const prodFuse = new Fuse(products, {
      keys: ['name', 'sku', 'category', 'default_material_type'],
      threshold: 0.35,
    });

    return {
      orders: orderFuse.search(q).slice(0, 5).map((r) => r.item),
      deals: dealFuse.search(q).slice(0, 4).map((r) => r.item),
      clients: clientFuse.search(q).slice(0, 4).map((r) => r.item),
      products: prodFuse.search(q).slice(0, 4).map((r) => r.item),
    };
  }, [search, ordersQuery.data, dealsQuery.data, clientsQuery.data, productsQuery.data]);

  if (!commandOpen) return null;

  const run = (fn: () => void) => {
    setCommandOpen(false);
    setSearch('');
    fn();
  };

  const navActions = [
    { path: '/', label: t(lang, 'navDashboard'), icon: LayoutDashboard },
    { path: '/orders', label: t(lang, 'navOrders'), icon: Package },
    { path: '/crm', label: t(lang, 'navCrm'), icon: Briefcase },
    { path: '/calendar', label: t(lang, 'navCalendar'), icon: Calendar },
    { path: '/products', label: t(lang, 'navProducts'), icon: Layers },
    { path: '/workforce', label: t(lang, 'navWorkforce'), icon: Users },
    { path: '/cash', label: t(lang, 'navCash'), icon: DollarSign },
    { path: '/advisor', label: t(lang, 'navAdvisor'), icon: Compass },
    { path: '/exchange', label: t(lang, 'navExchange'), icon: Repeat },
  ];

  return (
    <div
      onClick={() => setCommandOpen(false)}
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/55 pt-[12vh] px-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#0B1120]"
      >
        <Command shouldFilter={false} className="w-full">
          <div className="flex items-center gap-2.5 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
            <Search className="w-4 h-4 text-indigo-500 shrink-0" />
            <Command.Input
              autoFocus
              value={search}
              onValueChange={setSearch}
              placeholder={t(lang, 'cmdPlaceholder')}
              className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
            />
            <kbd className="rounded-md border border-slate-200 bg-slate-100 px-1.5 py-0.5 text-[10px] font-mono text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
              ESC
            </kbd>
          </div>

          <Command.List className="max-h-[380px] overflow-y-auto p-2 space-y-2 text-xs">
            {/* Navigation */}
            <Command.Group
              heading={t(lang, 'cmdGroupNavigation')}
              className="[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-slate-400"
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
                      className="flex items-center justify-between rounded-xl px-3 py-2 text-slate-700 aria-selected:bg-indigo-50 aria-selected:text-indigo-700 cursor-pointer dark:text-slate-200 dark:aria-selected:bg-indigo-500/20 dark:aria-selected:text-indigo-300"
                    >
                      <span className="flex items-center gap-2.5 font-medium">
                        <Icon className="w-3.5 h-3.5" />
                        {item.label}
                      </span>
                      <span className="font-mono text-[10px] opacity-60">{item.path}</span>
                    </Command.Item>
                  );
                })}
            </Command.Group>

            {/* Fuzzy Orders */}
            {fuzzyResults.orders.length > 0 && (
              <Command.Group
                heading={t(lang, 'cmdGroupOrders')}
                className="[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-slate-400"
              >
                {fuzzyResults.orders.map((ord) => (
                  <Command.Item
                    key={`ord-${ord.id}`}
                    onSelect={() => run(() => navigate(`/orders/${ord.id}`))}
                    className="flex items-center justify-between rounded-xl px-3 py-2 text-slate-700 aria-selected:bg-indigo-50 aria-selected:text-indigo-700 cursor-pointer dark:text-slate-200 dark:aria-selected:bg-indigo-500/20 dark:aria-selected:text-indigo-300"
                  >
                    <div>
                      <span className="font-mono font-semibold mr-2">{ord.order_number}</span>
                      <span>{ord.client_name}</span>
                      <span className="text-slate-400 ml-1.5">
                        · {productLabel(lang, ord.product_name, ord.product_name_uz)}
                      </span>
                    </div>
                    <span className="text-[10px] font-semibold uppercase">
                      {statusLabel(lang, ord.status)}
                    </span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {/* Fuzzy CRM Deals */}
            {fuzzyResults.deals.length > 0 && (
              <Command.Group
                heading={t(lang, 'cmdGroupDeals')}
                className="[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-slate-400"
              >
                {fuzzyResults.deals.map((deal) => (
                  <Command.Item
                    key={`deal-${deal.id}`}
                    onSelect={() => run(() => navigate('/crm'))}
                    className="flex items-center justify-between rounded-xl px-3 py-2 text-slate-700 aria-selected:bg-indigo-50 aria-selected:text-indigo-700 cursor-pointer dark:text-slate-200 dark:aria-selected:bg-indigo-500/20 dark:aria-selected:text-indigo-300"
                  >
                    <div>
                      <span className="font-semibold">{deal.title}</span>
                      <span className="text-slate-400 ml-1.5">· {deal.buyer_company}</span>
                    </div>
                    <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                      {formatUsd(deal.estimated_value_usd)}
                    </span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {/* Products */}
            {fuzzyResults.products.length > 0 && (
              <Command.Group
                heading={t(lang, 'cmdGroupProducts')}
                className="[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-slate-400"
              >
                {fuzzyResults.products.map((prod) => (
                  <Command.Item
                    key={`prod-${prod.id}`}
                    onSelect={() => run(() => navigate('/products'))}
                    className="flex items-center justify-between rounded-xl px-3 py-2 text-slate-700 aria-selected:bg-indigo-50 aria-selected:text-indigo-700 cursor-pointer dark:text-slate-200 dark:aria-selected:bg-indigo-500/20 dark:aria-selected:text-indigo-300"
                  >
                    <div>
                      <span className="font-mono text-[11px] mr-2 text-indigo-500">
                        {prod.sku || `PRD-${prod.id}`}
                      </span>
                      <span className="font-medium">
                        {productLabel(lang, prod.name, prod.name_uz)}
                      </span>
                    </div>
                    <span className="text-slate-400">{prod.gsm} GSM</span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {/* Quick Preferences & Actions */}
            <Command.Group
              heading={t(lang, 'cmdGroupActions')}
              className="[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-slate-400"
            >
              <Command.Item
                onSelect={() => run(toggleTheme)}
                className="flex items-center justify-between rounded-xl px-3 py-2 text-slate-700 aria-selected:bg-indigo-50 aria-selected:text-indigo-700 cursor-pointer dark:text-slate-200 dark:aria-selected:bg-indigo-500/20 dark:aria-selected:text-indigo-300"
              >
                <span className="flex items-center gap-2.5 font-medium">
                  {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                  {theme === 'dark' ? t(lang, 'cmdSwitchLight') : t(lang, 'cmdSwitchDark')}
                </span>
              </Command.Item>
              {(['en', 'uz', 'ru'] as const).map((code) => (
                <Command.Item
                  key={code}
                  onSelect={() => run(() => setLang(code))}
                  className="flex items-center justify-between rounded-xl px-3 py-2 text-slate-700 aria-selected:bg-indigo-50 aria-selected:text-indigo-700 cursor-pointer dark:text-slate-200 dark:aria-selected:bg-indigo-500/20 dark:aria-selected:text-indigo-300"
                >
                  <span className="flex items-center gap-2.5 font-medium">
                    <Globe className="w-3.5 h-3.5" />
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
                className="flex items-center justify-between rounded-xl px-3 py-2 text-rose-600 aria-selected:bg-rose-50 cursor-pointer dark:text-rose-400 dark:aria-selected:bg-rose-500/15"
              >
                <span className="flex items-center gap-2.5 font-medium">
                  <RotateCcw className="w-3.5 h-3.5" />
                  {t(lang, 'resetDemo')}
                </span>
              </Command.Item>
            </Command.Group>
          </Command.List>
        </Command>
      </div>
    </div>
  );
}
