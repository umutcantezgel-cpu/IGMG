import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { Abschnittskopf } from '@/components/website/Abschnittskopf';
import { JahrVerweis } from '@/components/website/jahr/JahrVerweis';
import { PageHeader } from '@/components/website/PageHeader';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { KalenderAbo } from '@/components/website/veranstaltungen/KalenderAbo';
import { NaechsterTermin } from '@/components/website/veranstaltungen/NaechsterTermin';
import { TerminRegister } from '@/components/website/veranstaltungen/TerminRegister';
import { VeranstaltungsFilter } from '@/components/website/veranstaltungen/VeranstaltungsFilter';
import { Wochenband } from '@/components/website/veranstaltungen/Wochenband';
import type { Locale } from '@/i18n/routing';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { heuteBerlin } from '@/lib/zeit/heute';
import { ladeVeranstaltungen } from '@/server/queries/veranstaltungen';

export const ensureStatic = 'navigation';

const KATEGORIEN = ['gebet', 'bildung', 'gemeinde', 'kultur', 'jugend', 'frauen'] as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('seo.veranstaltungen');
  return metadatenFuer({ pfad: '/veranstaltungen', titel: t('titel'), beschreibung: t('beschreibung') });
}

/**
 * Veranstaltungen (ADR 0055): oben der Wochenteppich der nächsten sieben Tage, dann der nächste Termin groß, danach alle
 * weiteren als Register mit haftendem Monatsnamen; Kategoriefilter mit Leerzustand; Kalender-Abo als farbiger Bruch.
 * „Heute“ aus dem stündlich erneuerten Datum (`heuteBerlin`), alles statisch.
 */
export default async function VeranstaltungenSeite() {
  const sprache = (await getLocale()) as Locale;
  const t = await getTranslations('veranstaltungen');
  const tk = await getTranslations('karten');
  const tp = await getTranslations('kopf');
  const ts = await getTranslations('start');
  const [alle, heute] = await Promise.all([ladeVeranstaltungen(), heuteBerlin()]);
  const liste = alle.filter((v) => !v.vergangen);
  const zaehler: Record<string, number> = { alle: liste.length };
  for (const v of liste) zaehler[v.kategorie] = (zaehler[v.kategorie] ?? 0) + 1;
  // Trefferzahl je Filter („5 Veranstaltungen“), neben den Knöpfen als Live-Region
  const zaehlTexte: Record<string, string> = Object.fromEntries(
    ['alle', ...KATEGORIEN].map((k) => [k, t('anzahl', { anzahl: zaehler[k] ?? 0 })]),
  );
  // Groß steht immer der zeitlich nächste Termin (neutral gegenüber den Organisationen)
  const [naechster, ...weitere] = liste;
  return (
    <Seitenrahmen bereich="moschee" seite="veranstaltungen" sprachZiel="/veranstaltungen" pfad={[{ label: tp('veranstaltungen') }]}>
      <PageHeader seite="veranstaltungen" kennung={t('kennung')} titel={t('titel')} untertitel={t('untertitel')} />
      {liste.length ? (
        <div className="relative z-10 mx-auto max-w-(--container-inhalt) px-4 md:-mt-8 md:px-8">
          <Wochenband liste={liste} heute={heute.datum} sprache={sprache} />
        </div>
      ) : null}
      <div className="py-abschnitt">
        <VeranstaltungsFilter
          kopf={<Abschnittskopf titel={t('kommend')} />}
          kategorien={KATEGORIEN.map((k) => ({ schluessel: k, label: tk(`kat_${k}`) }))}
          zaehler={zaehler}
          zaehlTexte={zaehlTexte}
          texte={{
            gruppe: t('kategorie'),
            alle: t('alle'),
            leerTitel: t('leerTitel'),
            leerText: t('leerText'),
            keineTermine: ts('keineVeranstaltungen'),
          }}
          kinder={
            naechster ? (
              <div className="flex flex-col gap-14 md:gap-20">
                <div data-gleitet="naechster" data-kategorie={naechster.kategorie} className="bg-sand">
                  <NaechsterTermin v={naechster} sprache={sprache} />
                </div>
                {weitere.length ? <TerminRegister liste={weitere} sprache={sprache} /> : null}
              </div>
            ) : null
          }
          kinderGefiltert={Object.fromEntries(
            KATEGORIEN.filter((k) => zaehler[k]).map((k) => [
              k,
              <TerminRegister key={k} liste={liste.filter((v) => v.kategorie === k)} sprache={sprache} />,
            ]),
          )}
        />
      </div>
      <JahrVerweis />
      <KalenderAbo sprache={sprache} />
    </Seitenrahmen>
  );
}
