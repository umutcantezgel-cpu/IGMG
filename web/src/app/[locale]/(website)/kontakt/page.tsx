import { ArrowRight } from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/link';
import { FormularInsel } from '@/components/formular/FormularInsel';
import { FormularTestHinweis } from '@/components/formular/FormularTestHinweis';
import { KontaktFormular } from '@/components/website/formulare/KontaktFormular';
import { Anfahrt, hatAnfahrt } from '@/components/website/kontakt/Anfahrt';
import { Besuch } from '@/components/website/kontakt/Besuch';
import { Brief } from '@/components/website/kontakt/Brief';
import { IchMoechte } from '@/components/website/kontakt/IchMoechte';
import { hatMarken, Marken, Markenplatz } from '@/components/website/kontakt/Marken';
import { Mitgebracht } from '@/components/website/kontakt/Mitgebracht';
import { Oeffnungszeiten } from '@/components/website/kontakt/Oeffnungszeiten';
import { Umschlag } from '@/components/website/kontakt/Umschlag';
import { PageHeader } from '@/components/website/PageHeader';
import { JsonLd } from '@/components/website/JsonLd';
import { Muenze } from '@/components/website/spenden/Spendenstein';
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
 * Kontakt & Anfahrt (ADR 0055) als Briefwechsel: Der Umschlag im Kopf trägt die Anschrift der Gemeinde, ein Wegweiser führt zum
 * eigenen Anliegen („Ich möchte …“). Darunter steht zuerst, wie ein Besuch geht (vier Stationen auf einem Boden, Welle 20), dann
 * die Öffnungszeiten als Tür, die gerade offen oder zu ist, und das Formular auf einem Briefbogen, der unten im Umschlag steckt. Die
 * Angebote der Gemeinde liegen als Briefmarken davor: Eine antippen setzt den Betreff (Welle 27).
 * Jede Auskunft steht einmal (Welle 21, B3); die Anfahrt erst mit Anschrift oder Lage, die Karte lädt nach Klick. Angaben, die die Gemeinde noch nicht geliefert hat (Platzhalter „[…]“), erscheinen nicht.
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
      <PageHeader seite="kontakt" kennung={tp('moschee')} titel={t('titel')} untertitel={t('untertitel')} />
      <Umschlag kontakt={kontakt} />
      <IchMoechte mitWeg={hatAnfahrt(kontakt)} />
      <Besuch kontakt={kontakt} mitKarte={!hatAnfahrt(kontakt)} />
      <Oeffnungszeiten kontakt={kontakt} />
      <Brief
        titelId="kontakt-nachricht"
        titel={tk('titel')}
        einleitung={tk('einleitung')}
        marken={<Marken kontakt={kontakt} />}
        platz={hatMarken(kontakt) ? <Markenplatz /> : null}
        nachsatz={
          <>
            {/* Öffentliche Meldung (E-034): eigene Seite statt Dialog im Kopf */}
            <p className="max-w-text text-balance">{tk('meldungHinweis')}</p>
            <Link
              href="/meldung"
              className="inline-flex min-h-12 items-center gap-2 text-20 font-bold text-gruen-800 underline decoration-minze decoration-2 underline-offset-6"
            >
              {tk('meldungLink')}
              <ArrowRight aria-hidden className="size-5" />
            </Link>
          </>
        }
      >
        <FormularInsel aktion={sendeKontakt} ohneSkript={tf('ohneSkript')} hinweis={<FormularTestHinweis sprache={sprache} />}>
          <Mitgebracht
            text={tk('mitgebracht')}
            muenze={
              <svg viewBox="-38 -38 82 78">
                <Muenze />
              </svg>
            }
          />
          <KontaktFormular sprache={sprache} />
        </FormularInsel>
      </Brief>
      {hatAnfahrt(kontakt) ? (
        <div className="mx-auto max-w-(--container-inhalt) px-4 py-abschnitt max-md:py-10 md:px-8">
          <Anfahrt kontakt={kontakt} />
        </div>
      ) : null}
    </Seitenrahmen>
  );
}
