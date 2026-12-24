import { getLocale, getTranslations } from 'next-intl/server';
import { sprachHinweis } from '@/components/website/dachverband/DachverbandKarte';
import type { Locale } from '@/i18n/routing';
import { cn } from '@/lib/utils';

/**
 * „(Almanca)“ in der Angabenzeile eines Titels, den es nur auf Deutsch gibt (K-02) – klein, wie bei den Verweisen zum
 * Dachverband. Für Termine und Neuigkeiten; `dunkel` auf farbigem Grund
 */
export async function NurDeutsch({ lang, sprache, dunkel = false }: { lang: string | undefined; sprache?: Locale; dunkel?: boolean }) {
  if (lang !== 'de') return null;
  const seite = sprache ?? ((await getLocale()) as Locale);
  const t = await getTranslations('dachverband');
  const hinweis = sprachHinweis({ aufDeutsch: t('aufDeutsch'), aufTuerkisch: t('aufTuerkisch') }, 'de', seite);
  return hinweis ? (
    <span
      lang={seite}
      className={cn('font-text text-16 font-normal tracking-normal whitespace-nowrap', dunkel ? 'text-current' : 'text-tinte-2')}
    >
      {hinweis}
    </span>
  ) : null;
}
