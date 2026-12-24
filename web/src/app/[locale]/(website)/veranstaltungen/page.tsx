import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { Abschnittskopf } from '@/components/website/Abschnittskopf';
import { JahrVerweis } from '@/components/website/jahr/JahrVerweis';
import { PageHeader } from '@/components/website/PageHeader';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { filterFuer, KATEGORIEN, kategorienVon, wochentageVon } from '@/components/website/veranstaltungen/gruppen';
import { KalenderAbo } from '@/components/website/veranstaltungen/KalenderAbo';
import { Leerzustand } from '@/components/website/veranstaltungen/Leerzustand';
import { NaechsterTermin } from '@/components/website/veranstaltungen/NaechsterTermin';
import { TerminRegister } from '@/components/website/veranstaltungen/TerminRegister';
import { VeranstaltungsFilter } from '@/components/website/veranstaltungen/VeranstaltungsFilter';
import { Wochenband } from '@/components/website/veranstaltungen/Wochenband';
import type { Locale } from '@/i18n/routing';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { heuteBerlin } from '@/lib/zeit/heute';
import { ladeVeranstaltungen } from '@/server/queries/veranstaltungen';

export const ensureStatic = 'navigation';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('seo.veranstaltungen');
  return metadatenFuer({ pfad: '/veranstaltungen', titel: t('titel'), beschreibung: t('beschreibung') });
}

/** So viele Tage zeigt der Wochenteppich */
const WOCHE = 7;

/**
 * Veranstaltungen (ADR 0055; Welle 21, B2): oben der Wochenteppich der nächsten sieben Tage, dann „Jede Woche“ nach Wochentagen und
 * darunter die einzelnen Termine nach Monaten; Kalender-Abo als farbiger Bruch. Der nächste Termin steht nur dann groß, wenn ihn
 * der Teppich noch nicht zeigt. Die Kategoriefilter erscheinen nur mit Treffern und nur, wenn sie die Liste wirklich teilen.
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
  // Trefferzahl je Filter („5 Veranstaltungen“), neben den Knöpfen als Live-Region
  const filter = filterFuer(liste);
  const inFilter = (k: (typeof KATEGORIEN)[number]) => liste.filter((v) => kategorienVon(v).includes(k));
  const zaehlTexte: Record<string, string> = Object.fromEntries([
    ['alle', t('anzahl', { anzahl: liste.length })],
    ...filter.map((k) => [k, t('anzahl', { anzahl: inFilter(k).length })]),
  ]);
  // Was die sieben Tage des Teppichs zeigen, steht nicht noch einmal groß darunter
  const berlin = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' });
  const nachDerWoche = new Date(Date.parse(`${heute.datum}T00:00:00Z`) + WOCHE * 86_400_000).toISOString().slice(0, 10);
  const imTeppich = new Set(liste.filter((v) => berlin.format(new Date(v.beginn)) < nachDerWoche).map((v) => v.id));
  const naechster = liste[0] && !imTeppich.has(liste[0].id) && !wochentageVon(liste[0]) ? liste[0] : null;
  const weitere = naechster ? liste.slice(1) : liste;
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
          kategorien={filter.map((k) => ({ schluessel: k, label: tk(`kat_${k}`) }))}
          zaehlTexte={zaehlTexte}
          texte={{ gruppe: t('kategorie'), alle: t('alle') }}
          kinder={
            liste.length ? (
              <div className="flex flex-col gap-14 md:gap-20">
                {naechster ? (
                  <div data-gleitet="naechster" data-kategorie={kategorienVon(naechster).join(' ')} className="bg-sand">
                    <NaechsterTermin v={naechster} sprache={sprache} />
                  </div>
                ) : null}
                {weitere.length ? <TerminRegister liste={weitere} imTeppich={imTeppich} sprache={sprache} /> : null}
              </div>
            ) : (
              <div className="mx-auto max-w-(--container-inhalt) px-4 md:px-8">
                <Leerzustand titel={t('leerTitel')} text={ts('keineVeranstaltungen')} />
              </div>
            )
          }
          kinderGefiltert={Object.fromEntries(
            filter.map((k) => [k, <TerminRegister key={k} liste={inFilter(k)} imTeppich={imTeppich} sprache={sprache} />]),
          )}
        />
      </div>
      <JahrVerweis />
      <KalenderAbo sprache={sprache} />
    </Seitenrahmen>
  );
}
