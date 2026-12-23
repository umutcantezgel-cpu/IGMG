import { Printer } from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/website/PageHeader';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { Urkunde } from '@/components/website/urkunde/Urkunde';
import { Namenswand } from '@/components/website/urkunde/Namenswand';
import { ANLAESSE } from '@/components/website/urkunde/Urkundenblatt';
import type { Locale } from '@/i18n/routing';
import { metadatenFuer } from '@/lib/seo/metadaten';

export const ensureStatic = 'navigation';

const LOCALE: Record<Locale, string> = { de: 'de-DE', tr: 'tr-TR', en: 'en-GB' };

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('urkunde');
  return metadatenFuer({ pfad: '/urkunde', titel: t('titel'), beschreibung: t('metaBeschreibung') });
}

/**
 * Urkunde zum Ausdrucken (ADR 0055): für Kinder und Erwachsene, die im Elifbe oder im Koran einen Schritt weiter sind. Aus
 * dem Namen entsteht eine eigene Fliese. Statisch, ohne Konto; alles geschieht im Browser.
 */
export default async function UrkundeSeite() {
  const [t, te, tk, tm, sprache] = await Promise.all([
    getTranslations('urkunde'),
    getTranslations('elifbe'),
    getTranslations('kopf'),
    getTranslations('meta'),
    getLocale(),
  ]);
  return (
    <Seitenrahmen
      bereich="bildung"
      seite="elifbe"
      sprachZiel="/urkunde"
      pfad={[{ label: tk('bildung') }, { label: te('titel'), ziel: '/elifbe' }, { label: t('titel') }]}
    >
      <div className="print:hidden">
        <PageHeader seite="urkunde" wand="bildung" kennung={t('kennung')} titel={t('titel')} untertitel={t('untertitel')} />
      </div>
      <section
        aria-label={t('titel')}
        className="mx-auto max-w-(--container-inhalt) px-4 pt-3 pb-abschnitt md:px-8 md:pt-14 print:m-0 print:max-w-none print:p-0"
      >
        <Urkunde
          locale={LOCALE[sprache as Locale]}
          symbol={<Printer aria-hidden className="size-5" />}
          texte={{
            anlass: t('anlass'),
            anlaesse: Object.fromEntries(ANLAESSE.map((a) => [a, t(`anlaesse.${a}`)])) as Record<(typeof ANLAESSE)[number], string>,
            saetze: { elifbe: t('saetze.elifbe'), koran: t('saetze.koran'), hatim: t('saetze.hatim') },
            eigenerSatz: t('eigenerSatz'),
            name: t('name'),
            nameHinweis: t('nameHinweis'),
            datum: t('datum'),
            lehrkraft: t('lehrkraft'),
            lehrkraftHinweis: t('lehrkraftHinweis'),
            drucken: t('drucken'),
            blatt: {
              titel: t('titel'),
              glueckwunsch: t('glueckwunsch'),
              datum: t('datum'),
              lehrkraft: t('lehrkraft'),
              marke: tm('titel'),
            },
          }}
        />
      </section>
      <Namenswand />
    </Seitenrahmen>
  );
}
