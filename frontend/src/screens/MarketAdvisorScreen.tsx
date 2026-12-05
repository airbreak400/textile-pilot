import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { api } from '../api';
import { Badge, Button, Input } from '../components/ui/primitives';
import { useAppPreferences } from '../context/AppPreferencesContext';
import { pickLang, t } from '../i18n';

const profileSchema = z.object({
  monthly_capacity: z.coerce.number().min(100),
  certifications: z.string().min(2),
  machines: z.string().min(2),
  fabrics: z.string().min(2),
});
type ProfileFormValues = z.infer<typeof profileSchema>;

export function MarketAdvisorScreen() {
  const { lang, factory } = useAppPreferences();

  const { register, handleSubmit, reset } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema) as any,
    defaultValues: {
      monthly_capacity: 28000,
      certifications: 'OEKO-TEX Standard 100, ISO 9001:2015',
      machines: '5x Circular Knitting, 14x Juki Overlock, 6x Flatlock',
      fabrics: 'Combed Cotton Interlock 30/1, Jersey 95/5, 3-Thread Fleece',
    },
  });

  useEffect(() => {
    if (factory) {
      reset({
        monthly_capacity: factory.monthly_capacity || 28000,
        certifications: factory.certifications?.join(', ') || 'OEKO-TEX Standard 100',
        machines: factory.machines?.map((m) => `${m.count}x ${m.type}`).join(', ') || '',
        fabrics: factory.fabrics_handled?.join(', ') || '',
      });
    }
  }, [factory, reset]);

  const advisorQuery = useQuery({
    queryKey: ['advisor'],
    queryFn: api.getDefaultAdvisor,
  });

  const runMutation = useMutation({
    mutationFn: (vals: ProfileFormValues) =>
      api.runAdvisor({
        ...vals,
        force_refresh: true,
      }),
    onSuccess: () => {
      advisorQuery.refetch();
      toast.success(t(lang, 'runAdvisor'));
    },
  });

  const data = runMutation.data || advisorQuery.data;

  if (!data) {
    return <div className="h-48 rounded-xl bg-slate-100 dark:bg-slate-900 animate-pulse" />;
  }

  return (
    <div className="space-y-8 min-w-0">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          {t(lang, 'advisorTitle')}
        </h2>
        <span className="text-xs text-slate-400">
          {t(lang, 'dataAsOf')} {data.data_as_of} · Stat.uz
        </span>
      </div>

      {/* Profile Form + Macro Reference */}
      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit((vals) => runMutation.mutate(vals))}
          className="lg:col-span-6 rounded-xl border border-slate-200/80 p-4 dark:border-slate-800 space-y-3 text-xs"
        >
          <div className="font-medium text-slate-900 dark:text-white">
            {t(lang, 'factorySimulator')}
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-400 mb-1">{t(lang, 'monthlyCapacityPcs')}</label>
              <Input type="number" {...register('monthly_capacity')} />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">{t(lang, 'certifications')}</label>
              <Input {...register('certifications')} />
            </div>
          </div>
          <div>
            <label className="block text-slate-400 mb-1">{t(lang, 'installedMachinery')}</label>
            <Input {...register('machines')} />
          </div>
          <div>
            <label className="block text-slate-400 mb-1">{t(lang, 'fabricsHandled')}</label>
            <Input {...register('fabrics')} />
          </div>
          <div className="pt-1">
            <Button type="submit" variant="primary" disabled={runMutation.isPending}>
              {runMutation.isPending ? t(lang, 'analyzing') : t(lang, 'runAdvisor')}
            </Button>
          </div>
        </form>

        <div className="lg:col-span-6 rounded-xl border border-slate-200/80 p-4 dark:border-slate-800 space-y-3 text-xs">
          <div className="font-medium text-slate-900 dark:text-white">
            {t(lang, 'uzExportChartTitle')}
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {data.uzbekistan_export_macro.map((m) => (
              <div key={m.category} className="py-2 flex items-center justify-between gap-2">
                <span className="text-slate-700 dark:text-slate-300">
                  {pickLang(lang, { en: m.category, uz: m.category_uz, ru: m.category_ru })}
                </span>
                <div className="flex items-center gap-3 font-mono">
                  <span className="text-slate-400">{m.export_share_pct}%</span>
                  <span
                    className={
                      m.yoy_growth_pct >= 0 ? 'text-emerald-600' : 'text-rose-500'
                    }
                  >
                    {m.yoy_growth_pct > 0 ? `+${m.yoy_growth_pct}%` : `${m.yoy_growth_pct}%`}
                  </span>
                </div>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed pt-1">
            {pickLang(lang, {
              en: data.disclaimer_en,
              uz: data.disclaimer_uz,
              ru: data.disclaimer_ru,
            })}
          </p>
        </div>
      </div>

      {/* Recommendations */}
      <div className="grid gap-4 md:grid-cols-2">
        {data.recommendations.map((rec) => (
          <div
            key={rec.code}
            className="rounded-xl border border-slate-200/80 p-4 dark:border-slate-800 space-y-2.5 text-xs"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  {pickLang(lang, {
                    en: rec.title_en,
                    uz: rec.title_uz,
                    ru: rec.title_ru,
                  })}
                </h3>
                <span className="text-slate-400">
                  {t(lang, 'marginBand')}: {rec.assumed_margin_pct}
                </span>
              </div>
              <Badge variant="emerald">{rec.fit_score}/100</Badge>
            </div>

            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
              {pickLang(lang, {
                en: rec.rationale_en,
                uz: rec.rationale_uz,
                ru: rec.rationale_ru,
              })}
            </p>

            <div className="text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800">
              <strong className="text-slate-700 dark:text-slate-200">
                {t(lang, 'valueChainMove')}:
              </strong>{' '}
              {pickLang(lang, {
                en: rec.value_chain_note_en,
                uz: rec.value_chain_note_uz,
                ru: rec.value_chain_note_ru,
              })}
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {rec.target_markets.map((m) => (
                <Badge key={m} variant="default">
                  {m}
                </Badge>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
