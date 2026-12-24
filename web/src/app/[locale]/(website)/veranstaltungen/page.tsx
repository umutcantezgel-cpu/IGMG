import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { Abschnittskopf } from '@/components/website/Abschnittskopf';
import { JahrVerweis } from '@/components/website/jahr/JahrVerweis';
import { PageHeader } from '@/components/website/PageHeader';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { filterFuer, KATEGORIEN, kategorienVon, wochentageVon } from '@/components/website/veranstaltungen/gruppen';
import { KalenderAbo } from '@/components/website/veranstaltungen/KalenderAbo';
import { Leerzustand } from '@/components/website/veranstaltungen/Leerzustand';
import { Mithelfen } from '@/components/website/veranstaltungen/Mithelfen';
import { NaechsterTermin } from '@/components/website/veranstaltungen/NaechsterTermin';
import { TerminRegister } from '@/components/website/veranstaltungen/TerminRegister';
import { uhrzeitText } from '@/components/website/veranstaltungen/terminText';
import { Uhrzeit } from '@/components/website/veranstaltungen/Uhrzeit';
import { VeranstaltungsFilter } from '@/components/website/veranstaltungen/VeranstaltungsFilter';
import { Wochenband } from '@/components/website/veranstaltungen/Wochenband';
import { textMitSprache } from '@/components/website/Text';
import { mitStrich } from '@/components/website/umbruch';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { bedarfOhneTermin, freieTeller, tafelZumTermin } from '@/lib/ehrenamt/oeffentlich';
import { funktionAn } from '@/lib/funktionen';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { heuteBerlin } from '@/lib/zeit/heute';
import { ladeFreiePlaetze, ladeTafeln } from '@/server/queries/ehrenamt';
import { ladeVeranstaltungen } from '@/server/queries/veranstaltungen';

export const ensureStatic = 'navigation';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('seo.veranstaltungen');
  return metadatenFuer({ pfad: '/veranstaltungen', titel: t('titel'), beschreibung: t('beschreibung') });
}

/** So viele Tage zeigt der Wochenteppich */
const WOCHE = 7;
const LOCALE: Record<Locale, string> = { de: 'de-DE', tr: 'tr-TR', en: 'en-GB' };

/**
 * Veranstaltungen (ADR 0055; Welle 21, B2; Welle 22, C1): im Kopf der nächste Termin, darunter der Wochenteppich der nächsten sieben
 * Tage mit den Filtern, die in ihn und in die Liste greifen, dann „Jede Woche“ nach Wochentagen ab heute und die einzelnen Termine nach Monaten; „Mithelfen“, wenn an der Dienstwand noch
 * jemand fehlt; Kalender-Abo als farbiger Bruch. Mit Bild
 * steht der nächste Termin nur dann, wenn ihn der Teppich noch nicht zeigt. Die Kategoriefilter erscheinen nur mit Treffern und nur, wenn sie die Liste wirklich teilen.
 * „Heute“ aus dem stündlich erneuerten Datum (`heuteBerlin`), alles statisch.
 */
export default async function VeranstaltungenSeite() {
  const sprache = (await getLocale()) as Locale;
  const t = await getTranslations('veranstaltungen');
  const tk = await getTranslations('karten');
  const tp = await getTranslations('kopf');
  const ts = await getTranslations('start');
  const tv = await getTranslations('veranstaltung');
  const tw = await getTranslations('wochenband');
  const [alle, heute, freiePlaetze, tafeln] = await Promise.all([
    ladeVeranstaltungen(),
    heuteBerlin(),
    ladeFreiePlaetze(),
    funktionAn('ehrenamt').then((an) => (an ? ladeTafeln() : [])),
  ]);
  const liste = alle.filter((v) => !v.vergangen);
  // „Noch 14 Teller sind frei.“ in der Zeile eines Termins mit gemeinsamer Tafel
  const teller = new Map(liste.map((v) => [v.id, freieTeller(tafelZumTermin(tafeln, v)?.gedecke ?? [])]));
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
  const abTag = new Date(`${heute.datum}T12:00:00Z`).getUTCDay();
  const erster = liste[0];
  const titel = erster ? textMitSprache(erster.titel, sprache) : null;
  const tag = new Intl.DateTimeFormat(LOCALE[sprache], { timeZone: 'Europe/Berlin', weekday: 'long', day: 'numeric', month: 'long' });
  return (
    <Seitenrahmen bereich="moschee" seite="veranstaltungen" sprachZiel="/veranstaltungen" pfad={[{ label: tp('veranstaltungen') }]}>
      <PageHeader
        seite="veranstaltungen"
        kennung={t('kennung')}
        titel={t('titel')}
        untertitel={erster ? undefined : t('untertitel')}
        kinder={
          erster && titel ? (
            <p data-morph-karte={`v-${erster.slug}`} className="group relative flex max-w-text flex-col gap-0.5 md:gap-1">
              <span className="text-18 leading-snug text-licht-text-2 md:text-20">
                {tv('naechster', {
                  // Auch ein Termin, der gestern begann und noch läuft, ist heute
                  datum: berlin.format(new Date(erster.beginn)) <= heute.datum ? tw('heute') : tag.format(new Date(erster.beginn)),
                })}
              </span>
              <span data-morph="feld" className="-mx-3 self-start px-3 zeit text-24 leading-tight md:text-36">
                <Uhrzeit v={erster} zeit={uhrzeitText(erster, sprache, tk('ganztaegig')) ?? ''} sprache={sprache} />
              </span>
              <Link
                href={{ pathname: '/veranstaltungen/[slug]', params: { slug: erster.slug } }}
                lang={titel.lang}
                className="self-start text-20 leading-snug font-bold text-current underline decoration-gold decoration-2 underline-offset-4 group-hover:decoration-4 after:absolute after:-inset-2 hover:text-current md:text-24"
              >
                {mitStrich(titel.text)}
              </Link>
            </p>
          ) : undefined
        }
      />
      <VeranstaltungsFilter
        band={liste.length ? <Wochenband liste={liste} heute={heute.datum} sprache={sprache} nurBild /> : null}
        kopf={<Abschnittskopf titel={t('kommend')} />}
        kategorien={filter.map((k) => ({ schluessel: k, label: tk(`kat_${k}`) }))}
        zaehlTexte={zaehlTexte}
        texte={{ gruppe: t('kategorie'), alle: t('alle') }}
        kinder={
          liste.length ? (
            <div className="flex flex-col gap-14 md:gap-20">
              {naechster ? (
                <div data-gleitet="naechster" data-kategorie={kategorienVon(naechster).join(' ')} className="bg-sand">
                  <NaechsterTermin v={naechster} sprache={sprache} teller={teller.get(naechster.id)} />
                </div>
              ) : null}
              {weitere.length ? (
                <TerminRegister liste={weitere} imTeppich={imTeppich} abTag={abTag} teller={teller} sprache={sprache} />
              ) : null}
            </div>
          ) : (
            <div className="mx-auto max-w-(--container-inhalt) px-4 md:px-8">
              <Leerzustand titel={t('leerTitel')} text={ts('keineVeranstaltungen')} />
            </div>
          )
        }
        kinderGefiltert={Object.fromEntries(
          filter.map((k) => [
            k,
            <TerminRegister key={k} liste={inFilter(k)} imTeppich={imTeppich} abTag={abTag} teller={teller} sprache={sprache} />,
          ]),
        )}
      />
      <Mithelfen bedarf={bedarfOhneTermin(freiePlaetze, heute.datum)} />
      <JahrVerweis />
      <KalenderAbo sprache={sprache} />
    </Seitenrahmen>
  );
}
