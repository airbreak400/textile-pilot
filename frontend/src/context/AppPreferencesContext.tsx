import React, { createContext, useContext, useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api } from '../api';
import { pickLang } from '../i18n';
import type { Factory, Lang } from '../types';

export type ThemeMode = 'light' | 'dark';

interface AppPreferencesContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  theme: ThemeMode;
  toggleTheme: () => void;
  setTheme: (t: ThemeMode) => void;
  commandOpen: boolean;
  setCommandOpen: React.Dispatch<React.SetStateAction<boolean>>;
  factory: Factory | null;
  resetDemo: () => void;
  isResetting: boolean;
}

const AppPreferencesContext = createContext<AppPreferencesContextValue | null>(null);

export function AppPreferencesProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();

  const [lang, setLang] = useState<Lang>(() => {
    const saved = localStorage.getItem('tp_lang');
    if (saved === 'uz' || saved === 'ru' || saved === 'en') return saved;
    return 'en';
  });

  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('tp_theme');
    if (saved === 'dark' || saved === 'light') return saved;
    return 'light';
  });

  const [commandOpen, setCommandOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem('tp_lang', lang);
  }, [lang]);

  useEffect(() => {
    localStorage.setItem('tp_theme', theme);
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const factoryQuery = useQuery({
    queryKey: ['factory'],
    queryFn: api.getCurrentFactory,
  });

  const resetMutation = useMutation({
    mutationFn: api.resetDemo,
    onSuccess: (res) => {
      queryClient.invalidateQueries();
      toast.success(
        pickLang(lang, {
          en: `Demo data restored for ${res.factory_name}`,
          uz: `${res.factory_name} uchun demo ma'lumotlar tiklandi`,
          ru: `Демо-данные восстановлены (${res.factory_name})`,
        })
      );
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Failed to reset demo data');
    },
  });

  const toggleTheme = () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));

  return (
    <AppPreferencesContext.Provider
      value={{
        lang,
        setLang,
        theme,
        toggleTheme,
        setTheme,
        commandOpen,
        setCommandOpen,
        factory: factoryQuery.data ?? null,
        resetDemo: () => resetMutation.mutate(),
        isResetting: resetMutation.isPending,
      }}
    >
      {children}
    </AppPreferencesContext.Provider>
  );
}

export function useAppPreferences() {
  const ctx = useContext(AppPreferencesContext);
  if (!ctx) {
    throw new Error('useAppPreferences must be used within AppPreferencesProvider');
  }
  return ctx;
}
