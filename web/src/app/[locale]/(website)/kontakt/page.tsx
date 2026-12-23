import { ArrowRight } from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/link';
import { FormularInsel } from '@/components/formular/FormularInsel';
import { FormularTestHinweis } from '@/components/formular/FormularTestHinweis';
import { FormularMosaik } from '@/components/website/formulare/FormularMosaik';
import { KontaktFormular } from '@/components/website/formulare/KontaktFormular';
import { Anfahrt, hatAnfahrt } from '@/components/website/kontakt/Anfahrt';
import { Angebote } from '@/components/website/kontakt/Angebote';
import { Besuch } from '@/components/website/kontakt/Besuch';
import { Erreichbar } from '@/components/website/kontakt/Erreichbar';
import { IchMoechte } from '@/components/website/kontakt/IchMoechte';
import { PageHeader } from '@/components/website/PageHeader';
import { JsonLd } from '@/components/website/JsonLd';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import type { Locale } from '@/i18n/routing';
import { gemeindeGraph } from '@/lib/seo/jsonld';
import { basisUrl, metadatenFuer } from '@/lib/seo/metadaten';
import { sendeKontakt } from '@/server/actions/formulare/kontakt';
import { ladeSeiteninhalt } from '@/server/queries/seiteninhalte';

export const ensureStatic = 'navigation';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('seo.kontakt');
  return metadatenFuer({ pfad: '/kontakt', titel: t('titel'), beschreibung: t('beschreibung') });
}

/**
 * Kontakt & Anfahrt (ADR 0055): Satz-Navigation „Ich möchte …“, danach E-Mail und Öffnungszeiten als riesige Schrift auf
 * Kobalt, das Formular in Ruhe, „Besucher willkommen“ als goldener Bruch, Anfahrt und Angebote als Zeilen. Die Karte lädt
 * erst nach Klick. Angaben, die die Gemeinde noch nicht geliefert hat (Platzhalter „[…]“), erscheinen nicht.
 */
export default async function KontaktSeite() {
  const sprache = (await getLocale()) as Locale;
  const [t, tp, tk, tf, kontakt] = await Promise.all([
    getTranslations('kontakt'),
    getTranslations('kopf'),
    getTranslations('kontaktformular'),
    getTranslations('formulare'),
    ladeSeiteninhalt('kontakt'),
  ]);
  return (
    <Seitenrahmen bereich="moschee" seite="kontakt" sprachZiel="/kontakt" pfad={[{ label: tp('kontakt') }]}>
      <JsonLd daten={gemeindeGraph({ basis: basisUrl(), kontakt, sprache })} />
      <PageHeader kennung={tp('moschee')} titel={t('titel')} untertitel={t('untertitel')} />
      <IchMoechte mitWeg={hatAnfahrt(kontakt, sprache)} />
      <Erreichbar kontakt={kontakt} />
      <section
        id="nachricht"
        aria-labelledby="kontakt-nachricht"
        className="mx-auto grid max-w-(--container-inhalt) scroll-mt-24 gap-x-16 gap-y-8 px-4 py-abschnitt md:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
      >
        <div className="flex flex-col items-start gap-5 lg:sticky lg:top-32 lg:self-start">
          <h2 id="kontakt-nachricht" className="text-display-2 font-bold text-balance">
            {tk('titel')}
          </h2>
          <p className="max-w-einleitung text-20 leading-einleitung text-pretty text-tinte-2">{tk('einleitung')}</p>
          <FormularMosaik kennung="kurs" schritte={5} felder className="mt-4 max-lg:hidden" />
        </div>
        <div className="flex flex-col gap-10">
          <FormularInsel aktion={sendeKontakt} ohneSkript={tf('ohneSkript')} hinweis={<FormularTestHinweis sprache={sprache} />}>
            <KontaktFormular sprache={sprache} />
          </FormularInsel>
          {/* Öffentliche Meldung (E-034): eigene Seite statt Dialog im Kopf */}
          <div className="border-t-2 border-tinte pt-5 text-18">
            <p className="max-w-text">{tk('meldungHinweis')}</p>
            <Link
              href="/meldung"
              className="inline-flex min-h-12 items-center gap-2 text-20 font-bold text-gruen-800 underline decoration-tuerkis-hell decoration-2 underline-offset-6"
            >
              {tk('meldungLink')}
              <ArrowRight aria-hidden className="size-5" />
            </Link>
          </div>
        </div>
      </section>
      <Besuch kontakt={kontakt} />
      <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-abschnitt px-4 py-abschnitt md:px-8">
        <Anfahrt kontakt={kontakt} />
        <Angebote kontakt={kontakt} />
      </div>
    </Seitenrahmen>
  );
}
