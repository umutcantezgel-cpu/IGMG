import '@/app/gestaltung/karte.css';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  CalendarPlus,
  Check,
  CircleAlert,
  CircleCheck,
  CircleMinus,
  Languages,
  Mail,
  MapPin,
  Phone,
  User,
  UserRound,
  UsersRound,
} from 'lucide-react';
import type { JSONContent } from '@tiptap/core';
import { Bild } from '@/components/website/Bild';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { terminRhythmus, uhrzeitText } from '@/components/website/veranstaltungen/terminText';
import { Leitsatz } from '@/components/website/Leitsatz';
import { MedienBild } from '@/components/website/MedienBild';
import { LOGOS } from '@/components/website/navigation';
import { SLUG } from '@/components/website/organisation/stil';
import { ErsterAbsatz, teileErstenAbsatz } from '@/components/website/nachrichten/ErsterAbsatz';
import { RichText } from '@/components/website/RichText';
import { JsonLd } from '@/components/website/JsonLd';
import { morphStil } from '@/components/website/morph';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { textMitSprache } from '@/components/website/Text';
import { FormularInsel } from '@/components/formular/FormularInsel';
import { FormularTestHinweis } from '@/components/formular/FormularTestHinweis';
import { AnmeldeFormular } from '@/components/website/veranstaltungen/AnmeldeFormular';
import { dingFuerTermin } from '@/components/website/veranstaltungen/bildwahl';
import { Eintrittskarte } from '@/components/website/veranstaltungen/Eintrittskarte';
import { Mithelfen } from '@/components/website/veranstaltungen/Mithelfen';
import { Tafel, TAFEL_ANKER } from '@/components/website/veranstaltungen/Tafel';
import { TeilenKnopf } from '@/components/website/veranstaltungen/TeilenKnopf';
import { Terminstand } from '@/components/website/veranstaltungen/Terminstand';
import { TerminZeile } from '@/components/website/veranstaltungen/TerminZeile';
import { Programmliste, ZELT_AB, Zeltwand } from '@/components/website/veranstaltungen/Zeltwand';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { ohneLaufzeitDatenbank } from '@/lib/db/verfuegbar';
import { vorfuehrung } from '@/lib/vorfuehrung/modus';
import { bedarfZumTermin, freieTeller, tafelZumTermin } from '@/lib/ehrenamt/oeffentlich';
import { funktionAn } from '@/lib/funktionen';
import { uhrzeitNackt } from '@/lib/i18n/format';
import { text } from '@/lib/i18n/inhalt';
import { angabe, ohnePlatzhalter } from '@/lib/inhalt/platzhalter';
import { ohnePlatzhalterImDokument } from '@/lib/inhalt/tiptap';
import { telefonHref } from '@/lib/telefon';
import { programmZeiten } from '@/lib/termine/stand';
import { ORGANISATION, veranstaltung } from '@/lib/seo/jsonld';
import { adresse, basisUrl, metadatenFuer } from '@/lib/seo/metadaten';
import { cn } from '@/lib/utils';
import { meldeAn } from '@/server/actions/formulare/veranstaltungsanmeldung';
import { ladeFreiePlaetze, ladeTafeln } from '@/server/queries/ehrenamt';
import { ladeSeiteninhalt } from '@/server/queries/seiteninhalte';
import {
  ladeAnmeldezahl,
  ladeVeranstaltung,
  ladeVeranstaltungen,
  ladeVeranstaltungsSlugs,
  type VeranstaltungsDetail,
} from '@/server/queries/veranstaltungen';

export const ensureStatic = 'navigation';

/** Beim Bau alle veröffentlichten Slugs; neue entstehen bei der ersten Anfrage (ensureStatic verlangt ≥ 1 Wert). */
export async function generateStaticParams() {
  const slugs = await ladeVeranstaltungsSlugs();
  return (slugs.length ? slugs : ['_']).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<'/[locale]/veranstaltungen/[slug]'>): Promise<Metadata> {
  const { locale, slug } = await params;
  const v = await ladeVeranstaltung(slug);
  if (!v) return {};
  const sprache = locale as Locale;
  const t = await getTranslations('veranstaltungen');
  return metadatenFuer({
    pfad: { pathname: '/veranstaltungen/[slug]', params: { slug } },
    eigenesBild: true,
    titel: text(v.titel, sprache),
    // Ohne Kurztext (auch: nur Sätze mit Platzhalter der Gemeinde): Untertitel der Übersicht statt der
    // Platzhalter-Beschreibung des Layouts (Muster Islamisches Wissen)
    beschreibung: ohnePlatzhalter(text(v.kurztext, sprache)) || t('untertitel'),
  });
}

const LOCALE: Record<Locale, string> = { de: 'de-DE', tr: 'tr-TR', en: 'en-GB' };

/** So viele andere Termine stehen am Ende der Seite */
const WEITERE = 3;

type Status = 'offen' | 'ausgebucht' | 'vergangen' | null;
const STATUS_STIL = {
  offen: { klasse: 'bg-gruen-950 text-weiss', Icon: CircleCheck },
  ausgebucht: { klasse: 'bg-fehler text-weiss', Icon: CircleAlert },
  vergangen: { klasse: 'border-2 border-tinte text-tinte', Icon: CircleMinus },
} as const;
const ORG_TEXT = { at: 'text-org-at-text', kt: 'text-org-kt-text', gt: 'text-org-gt-text', kgt: 'text-org-kgt-text' } as const;

function statusVon(v: VeranstaltungsDetail, angemeldet: number): Status {
  if (v.vergangen) return 'vergangen';
  if (!v.anmeldungAktiv) return null;
  if (v.plaetze !== null && angemeldet >= v.plaetze) return 'ausgebucht';
  return 'offen';
}

/** Initialen aus den großgeschriebenen Wörtern des Namens; ohne solche Wörter ein Personensymbol. */
function initialen(name: string): string | null {
  const teile = name.split(/\s+/).filter((w) => /^\p{Lu}/u.test(w));
  return teile.length
    ? teile
        .slice(0, 3)
        .map((w) => w[0])
        .join('')
    : null;
}

const knopfRahmen =
  'inline-flex min-h-14 items-center justify-center gap-2.5 rounded-pill border-2 border-tinte px-5 text-18 font-bold text-tinte no-underline transition duration-(--dauer-rueckmeldung) hover:bg-sand hover:text-tinte druck';
/** „Jetzt anmelden“ unter der Karte: tiefes Grün, denn Gold trägt der Kalenderknopf im Abriss */
const knopfTinte =
  'inline-flex min-h-14 items-center justify-center gap-3 rounded-pill bg-gruen-950 px-7 text-20 font-bold text-weiss no-underline transition duration-(--dauer-rueckmeldung) hover:bg-gruen-800 hover:text-weiss druck';
/** Kalenderknopf im Abriss (`karte-merken` löst die Naht, karte.css) */
const knopfMerken =
  'karte-merken inline-flex min-h-14 w-full items-center justify-center gap-3 rounded-pill bg-gold px-5 text-20 font-bold text-tinte no-underline outline-weiss transition duration-(--dauer-rueckmeldung) hover:bg-weiss hover:text-tinte md:max-lg:w-auto md:max-lg:self-start md:max-lg:px-8 druck';

/**
 * Veranstaltungsdetails (ADR 0055). Der Kopf ist eine Eintrittskarte auf dem Handwerk der Organisation: links Titel und Ort,
 * am Abriss Tag und Uhrzeit riesig, darunter, was man damit tun kann (`Eintrittskarte`); dann der Text mit
 * großem erstem Absatz und daneben die Anmeldung; zum Schluss die nächsten anderen Termine.
 * Ohne umschließendes `<Suspense>` (Begründung in `quran/[sure]`): Sonst käme die ganze Seite als `<div hidden>` und bliebe ohne JavaScript leer; neue Einträge rendert die erste Anfrage (`ensureStatic`).
 * Platzhalter der Gemeinde „[…]“ erscheinen nicht (`src/lib/inhalt/platzhalter.ts`): Anschrift, Namen und Telefonnummer
 * entfallen samt ihrer Zeile, in Texten die Sätze damit; ohne Namen steht die Organisation als Veranstalter.
 */
export default async function VeranstaltungSeite({ params }: PageProps<'/[locale]/veranstaltungen/[slug]'>) {
  const { locale, slug } = await params;
  const sprache = locale as Locale;
  const v = await ladeVeranstaltung(slug);
  if (!v) notFound();
  const [t, ta, tk, tp, tf, tv, tWeg, tz, tt, kontaktSeite, alle, angemeldet] = await Promise.all([
    getTranslations('veranstaltung'),
    getTranslations('allgemein'),
    getTranslations('karten'),
    getTranslations('kopf'),
    getTranslations('formulare'),
    getTranslations('veranstaltungen'),
    getTranslations('kontakt'),
    getTranslations('zelt'),
    getTranslations('tafel'),
    ladeSeiteninhalt('kontakt'),
    ladeVeranstaltungen(),
    v.anmeldungAktiv ? ladeAnmeldezahl(v.id) : Promise.resolve(0),
  ]);
  // Zum Schluss zuerst, was dieselbe Gruppe noch vorhat, dann die nächsten anderen Termine – beides chronologisch
  const kommende = alle.filter((a) => !a.vergangen && a.id !== v.id);
  const tafel = v.vergangen || !(await funktionAn('ehrenamt')) ? null : tafelZumTermin(await ladeTafeln(), v);
  const tellerFrei = tafel ? freieTeller(tafel.gedecke) : 0;
  const eigene = v.organisation ? kommende.filter((a) => a.organisation === v.organisation).slice(0, WEITERE) : [];
  const weitere = kommende.filter((a) => !eigene.includes(a)).slice(0, WEITERE);
  const titel = textMitSprache(v.titel, sprache);
  const ding = dingFuerTermin({ titel: v.titel.de, kategorie: v.kategorie });
  const status = statusVon(v, angemeldet);
  const StatusIcon = status ? STATUS_STIL[status].Icon : null;
  const beginn = new Date(v.beginn);
  const ort = textMitSprache(v.ort, sprache, { platzhalter: true });
  // Hinweis „ganztägig“, sobald der Schlüssel in den Sprachdateien steht (Bedarf: karten.ganztaegig)
  const zeit = uhrzeitText(v, sprache, tk.has('ganztaegig') ? tk('ganztaegig') : null);
  const [zeitRest, zeitWort] = (zeit ?? '').slice(uhrzeitNackt(beginn, sprache).length).split(/ (?=\p{L}+$)/u);
  const quote = v.plaetze ? Math.min(100, Math.round((angemeldet / v.plaetze) * 100)) : null;
  const verfuegbar = v.plaetze !== null ? Math.max(0, v.plaetze - angemeldet) : null;
  const orgName = v.organisation ? tk(`orgName_${v.organisation}`) : null;
  // Rich-Text in der Sprache, sonst sichtbarer Rückfall auf Deutsch (K-02)
  const beschreibungSprache = v.beschreibung ? (sprache !== 'de' && v.beschreibung[sprache] ? sprache : 'de') : null;
  const anmeldbar = status === 'offen';
  // Ohne Platzhalter der Gemeinde: Sätze mit „[…]“ entfallen, leere Einträge und Angaben ebenso
  const ohne = { platzhalter: true };
  const beschreibungDoc =
    v.beschreibung && beschreibungSprache ? ohnePlatzhalterImDokument(v.beschreibung[beschreibungSprache] as JSONContent) : null;
  const beschreibung = beschreibungDoc?.content?.length ? beschreibungDoc : null;
  // Ohne Beschreibung trägt der Kurztext aus der Liste den Abschnitt
  const kurz = textMitSprache(v.kurztext, sprache, ohne);
  const schlagwoerter = v.schlagwoerter.map((s) => textMitSprache(s, sprache, ohne)).filter((s) => s.text);
  const zeiten = programmZeiten(
    v.beginn,
    v.ende,
    v.programm.map((p) => p.zeit),
  );
  const programm = v.programm
    .map((p, i) => ({ ...zeiten[i]!, zeit: p.zeit, ...textMitSprache(p.text, sprache, ohne) }))
    .filter((p) => p.text);
  const hinweise = v.hinweise.map((h) => textMitSprache(h, sprache, ohne)).filter((h) => h.text);
  const zielgruppe = textMitSprache(v.zielgruppe ?? v.teilnehmerHinweis, sprache, ohne);
  const anschrift = angabe(kontaktSeite.adresse);
  const veranstalterName = angabe(v.veranstalter?.name);
  const veranstalterFunktion = textMitSprache(v.veranstalter?.funktion, sprache, ohne);
  // Ohne gepflegten Namen ist die Organisation der Veranstaltung der Veranstalter (wie in den strukturierten Daten)
  const veranstalterDa = Boolean(veranstalterName || orgName);
  const kontakt = { name: angabe(v.kontakt?.name), telefon: angabe(v.kontakt?.telefon), email: angabe(v.kontakt?.email) };
  const kontaktDa = Boolean(kontakt.name || kontakt.telefon || kontakt.email);
  const telefonZiel = telefonHref(kontakt.telefon);

  // Erster Absatz groß, der Rest als Lesetext
  const { erster, rest } = beschreibung ? teileErstenAbsatz(beschreibung) : { erster: null, rest: null };
  const beschreibungLang = beschreibungSprache !== sprache ? 'de' : undefined;
  const rhythmus = await terminRhythmus(v, sprache);
  const teil = (o: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(LOCALE[sprache], { timeZone: 'Europe/Berlin', ...o }).format(beginn);

  return (
    <Seitenrahmen
      bereich="moschee"
      seite="veranstaltungen"
      sprachZiel={{ pathname: '/veranstaltungen/[slug]', params: { slug } }}
      pfad={[{ label: tp('veranstaltungen'), ziel: '/veranstaltungen' }, { label: titel.text }]}
    >
      <JsonLd
        daten={veranstaltung({
          url: adresse({ pathname: '/veranstaltungen/[slug]', params: { slug } }, sprache),
          name: titel.text,
          beschreibung: text(v.kurztext, sprache),
          bild: v.bild ? `${basisUrl()}${v.bild.url}` : null,
          beginn: v.beginn,
          ende: v.ende,
          ort: text(v.ort, sprache),
          adresse: kontaktSeite.adresse,
          vergangen: v.vergangen,
          veranstalter: v.organisation && orgName ? orgName : ORGANISATION,
        })}
      />
      <Eintrittskarte
        org={v.organisation}
        oben={
          <Link
            href="/veranstaltungen"
            className="inline-flex min-h-12 items-center gap-2 font-bold text-licht-text underline decoration-2 underline-offset-4 hover:text-licht-text"
          >
            <ArrowLeft aria-hidden className="size-5" />
            {t('zurueckListe')}
          </Link>
        }
        ding={ding}
        // Das Bild wandert aus der Liste hierher: die Zeichnung in ihre Nische, Fliese und Foto auf die Wand
        bildStil={morphStil(`v-${v.slug}-bild`, 'auf-karte')}
        bild={v.bild ? <MedienBild bild={v.bild} sprache={sprache} sizes="100vw" vorladen className="size-full" /> : undefined}
        kennung={
          <p className="flex flex-wrap items-center gap-x-5 gap-y-2 text-18 font-bold max-md:gap-x-3 max-md:gap-y-1">
            {v.organisation && orgName ? (
              // Zeichen und Name führen zur Seite der Gruppe
              <Link
                href={{ pathname: '/organisationen/[organisation]', params: { organisation: SLUG[v.organisation] } }}
                className={cn(
                  'group/gruppe -my-1.5 inline-flex min-h-12 items-center gap-2.5 underline decoration-2 underline-offset-4 hover:decoration-4',
                  ORG_TEXT[v.organisation],
                )}
              >
                <Bild src={LOGOS[v.organisation]} alt="" width={40} height={40} className="size-9 shrink-0 rounded-sm" />
                {orgName}
                <ArrowRight
                  aria-hidden
                  className="size-5 shrink-0 transition-transform duration-(--dauer-rueckmeldung) group-hover/gruppe:translate-x-1"
                />
              </Link>
            ) : null}
            <span>{tk(`kat_${v.kategorie}`)}</span>
            {status && StatusIcon ? (
              <span
                className={cn('inline-flex items-center gap-1.5 rounded-pill px-4 py-1', STATUS_STIL[status].klasse)}
                data-status={status}
              >
                <StatusIcon aria-hidden className="size-5" />
                {t(status)}
              </span>
            ) : null}
            {/* Wie bei den Nachrichten: sichtbar sagen, dass die Angaben nur auf Deutsch vorliegen (K-02) */}
            {titel.lang === 'de' ? (
              <span className="inline-flex items-center gap-1.5 rounded-pill bg-info-toenung px-3.5 py-1 text-16 font-bold text-info max-md:px-2.5 max-md:py-0.5">
                <Languages aria-hidden className="size-4" />
                {ta('nurDeutsch')}
              </span>
            ) : null}
          </p>
        }
        titel={titel.text}
        titelLang={titel.lang}
        feldStil={morphStil(`v-${v.slug}-feld`, 'feld')}
        angaben={
          <dl className="grid gap-x-10 gap-y-6 md:grid-cols-2">
            <div className="flex min-w-0 flex-col gap-1">
              <dt className="text-18 text-tinte-2">{t('ort')}</dt>
              <dd className="flex min-w-0 flex-col gap-1">
                <strong
                  lang={ort.text ? ort.lang : undefined}
                  className="font-display text-24 leading-tight text-balance wrap-break-word hyphens-auto md:text-30"
                >
                  {ort.text || (anschrift ?? 'IGMG Wetzlar')}
                </strong>
                {ort.text && anschrift ? <span className="text-18 leading-snug">{anschrift}</span> : null}
                <Link
                  href={{ pathname: '/kontakt', hash: 'karte' }}
                  className="-mb-2 inline-flex min-h-12 items-center gap-2 self-start text-18 font-bold text-gruen-800 underline decoration-minze decoration-2 underline-offset-6"
                >
                  {/* Eine Route gibt es erst mit hinterlegter Anschrift */}
                  {anschrift ? t('routeAnzeigen') : tWeg('anfahrt.titel')}
                  <ArrowRight aria-hidden className="size-5" />
                </Link>
              </dd>
            </div>
            {zielgruppe.text ? (
              <div className="flex min-w-0 flex-col gap-1">
                <dt className="text-18 text-tinte-2">{tk('zielgruppe')}</dt>
                <dd>
                  <strong lang={zielgruppe.lang} className="font-display text-24 leading-tight text-balance md:text-30">
                    {zielgruppe.text}
                  </strong>
                </dd>
              </div>
            ) : null}
          </dl>
        }
        abriss={
          <div className="flex flex-1 flex-col justify-between gap-3 md:gap-8">
            {/* Telefon: Tag und Uhrzeit stehen als ein Bild (links die Tageszahl, rechts Monat, Wochentag und Uhrzeit), darunter Ort
                und Zielgruppe – wann, wo und für wen im ersten Blick. Die Bezeichnungen hören dort nur Bildschirmleser. */}
            <dl className="grid gap-x-8 gap-y-4 max-md:grid-cols-[auto_minmax(0,1fr)] max-md:items-center max-md:gap-x-4 max-md:gap-y-0 md:gap-y-6 md:max-lg:grid-cols-2">
              <div className="flex min-w-0 flex-col gap-2 max-md:contents">
                <dt className="text-18 max-md:sr-only">{t('datum')}</dt>
                <dd className="flex min-w-0 flex-col max-md:contents md:gap-3">
                  <strong className="flex flex-wrap items-center gap-x-4 gap-y-1 font-bold max-md:contents">
                    <span
                      style={morphStil(`v-${v.slug}-tag`, 'zahl')}
                      className="zeit text-anzeige-96 leading-none! max-md:row-span-2 lg:text-anzeige-144"
                    >
                      {teil({ day: 'numeric' })}
                    </span>{' '}
                    <span className="flex flex-col text-24 leading-tight max-md:flex-row max-md:flex-wrap max-md:gap-x-1.5 max-md:self-end max-md:text-18 md:text-30">
                      <span>{teil({ month: 'long' })}</span>{' '}
                      <span className="text-20 leading-snug max-md:text-18 max-md:leading-tight max-md:font-normal md:text-24">
                        {teil({ weekday: 'long' })}
                      </span>
                    </span>
                  </strong>
                  {/* Bei Serien steht der nächste Tag groß, der Rhythmus darunter */}
                  <span className="flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-2 text-20 leading-snug max-md:col-span-2 max-md:row-start-3 max-md:min-h-0 max-md:pt-1 max-md:text-18">
                    {rhythmus ?? teil({ year: 'numeric' })}
                    <Terminstand
                      von={Date.parse(v.beginn)}
                      bis={v.ende ? Date.parse(v.ende) : null}
                      ganztaegig={v.ganztaegig}
                      worte={{ heute: tz('heute'), laeuft: tz('laeuft'), begonnen: tz('begonnen'), vorbei: tz('vorbei') }}
                    />
                  </span>
                </dd>
              </div>
              {zeit ? (
                <div className="flex min-w-0 flex-col gap-2 max-md:col-start-2 max-md:row-start-2 max-md:self-start md:border-t-2 md:border-weiss md:pt-5 md:max-lg:border-t-0 md:max-lg:pt-0">
                  <dt className="text-18 max-md:sr-only">{t('uhrzeit')}</dt>
                  <dd>
                    <strong className="flex flex-wrap items-baseline zeit font-bold">
                      {v.ganztaegig ? (
                        <span className="text-30 md:text-display-2">{zeit}</span>
                      ) : (
                        <>
                          <span style={morphStil(`v-${v.slug}-zeit`, 'zahl')} className="text-36 md:text-ziffer">
                            {uhrzeitNackt(beginn, sprache)}
                          </span>
                          {/* „Uhr“ hat am Telefon keinen Platz neben der Tageszahl; vorgelesen wird es */}
                          <span className="relative text-20 whitespace-pre md:text-24">
                            {zeitRest}
                            {zeitWort ? <span className="max-md:sr-only"> {zeitWort}</span> : null}
                          </span>
                        </>
                      )}
                    </strong>
                  </dd>
                </div>
              ) : null}
            </dl>
            <dl className="flex flex-col gap-1 border-t-2 border-weiss pt-3 text-20 leading-snug md:hidden">
              <div className="flex items-start gap-3">
                <dt>
                  <MapPin aria-hidden className="mt-0.5 size-6" />
                  <span className="sr-only">{t('ort')}</span>
                </dt>
                <dd className="min-w-0 flex-1">
                  {/* Der Ort selbst führt zur Anfahrt */}
                  <Link
                    href={{ pathname: '/kontakt', hash: 'karte' }}
                    className="-my-2 inline-flex min-h-11 items-center gap-2 font-bold text-weiss underline decoration-gold decoration-2 underline-offset-6 hover:text-weiss hover:decoration-weiss"
                  >
                    <span lang={ort.text ? ort.lang : undefined} className="wrap-break-word hyphens-auto">
                      {ort.text || (anschrift ?? 'IGMG Wetzlar')}
                    </span>
                    <span className="sr-only">: {anschrift ? t('routeAnzeigen') : tWeg('anfahrt.titel')}</span>
                    <ArrowRight aria-hidden className="size-5 shrink-0" />
                  </Link>
                  {ort.text && anschrift ? <span className="block text-18">{anschrift}</span> : null}
                </dd>
              </div>
              {zielgruppe.text ? (
                <div className="flex items-start gap-3">
                  <dt>
                    <UsersRound aria-hidden className="mt-0.5 size-6" />
                    <span className="sr-only">{tk('zielgruppe')}</span>
                  </dt>
                  <dd className="min-w-0 flex-1">
                    <strong lang={zielgruppe.lang}>{zielgruppe.text}</strong>
                  </dd>
                </div>
              ) : null}
            </dl>
            {/* Vergangen: Ein Termin im eigenen Kalender nützt niemandem mehr, der Knopf führt zu dem, was kommt – beim Gebet zu den
                Gebetszeiten. Die .ics-Route liest zur Laufzeit die Datenbank (ADR 0019): ohne sie kein toter Knopf. Die Vorführung hat ihren
                Schnappschuss (ADR 0052) */}
            {v.vergangen ? (
              <Link href={v.kategorie === 'gebet' ? '/gebetszeiten' : '/veranstaltungen'} className={knopfMerken}>
                {v.kategorie === 'gebet' ? tp('gebetszeiten') : tv('kommend')}
                <ArrowRight aria-hidden className="size-6" />
              </Link>
            ) : ohneLaufzeitDatenbank() && !vorfuehrung() ? null : (
              <a href={`/api/ical/${sprache}/veranstaltung/${v.slug}`} download={`${v.slug}.ics`} className={knopfMerken}>
                <CalendarPlus aria-hidden className="size-6" />
                {t('merken')}
                <span className="sr-only">: {t('merkenHinweis')}</span>
              </a>
            )}
          </div>
        }
        knoepfe={
          <>
            {anmeldbar ? (
              <a href="#anmeldung" className={knopfTinte}>
                <Check aria-hidden className="size-6" />
                {t('jetztAnmelden')}
              </a>
            ) : null}
            {/* Wer den Verweis aus der Gruppe öffnet, will oft nur wissen, was noch fehlt */}
            {tellerFrei ? (
              <a href={`#${TAFEL_ANKER}`} className={anmeldbar ? knopfRahmen : knopfTinte}>
                {tt('mitbringen')}
                <ArrowDown aria-hidden className="size-5 shrink-0" />
              </a>
            ) : null}
            <TeilenKnopf titel={titel.text} texte={{ teilen: t('teilen'), kopiert: t('kopiert'), fehler: t('teilenFehler') }} />
          </>
        }
      />

      <div className="mx-auto grid max-w-(--container-inhalt) items-start gap-x-16 gap-y-14 px-4 py-abschnitt md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:gap-x-10 md:px-8 lg:gap-x-16">
        <div className="flex min-w-0 flex-col gap-14 text-20 leading-einleitung">
          {beschreibung || kurz.text || schlagwoerter.length ? (
            <section aria-labelledby="ev-beschreibung" className="flex flex-col gap-6 border-t-4 border-tinte pt-5">
              <h2 id="ev-beschreibung" className="text-24 leading-tight font-bold md:text-30">
                {t('beschreibung')}
              </h2>
              {beschreibung ? (
                <>
                  {erster ? <ErsterAbsatz absatz={erster} lang={beschreibungLang} /> : null}
                  {rest ? <RichText doc={rest} lang={beschreibungLang} className="text-pretty" /> : null}
                </>
              ) : kurz.text ? (
                <Leitsatz lang={kurz.lang}>{kurz.text}</Leitsatz>
              ) : null}
              {schlagwoerter.length ? (
                <ul aria-label={t('schlagwoerter')} className="flex flex-wrap gap-2">
                  {schlagwoerter.map((s, i) => (
                    <li key={i} className="inline-flex rounded-pill bg-sand px-4 py-1 text-16 font-bold text-tinte">
                      <span lang={s.lang}>{s.text}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          ) : null}

          {programm.length && programm.length < ZELT_AB ? <Programmliste punkte={programm} /> : null}

          {hinweise.length ? (
            <section aria-labelledby="ev-hinweise" className="flex flex-col gap-6">
              <h2 id="ev-hinweise" className="text-display-2 font-bold">
                {t('hinweise')}
              </h2>
              <ul className="flex flex-col gap-4">
                {hinweise.map((h, i) => (
                  <li key={i} className="flex items-start gap-4">
                    <span aria-hidden className="mt-2 size-4 shrink-0 bg-koralle sternform" />
                    <span lang={h.lang}>{h.text}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>

        <aside className="flex min-w-0 flex-col gap-12">
          <section
            id="anmeldung"
            aria-labelledby="ev-anmeldung"
            className={cn(
              'flex scroll-mt-28 flex-col gap-5',
              // Mit Formular eine weiße Platte (Felder, Fehlermeldungen); ohne nur ein Satz unter kräftiger Linie
              v.anmeldungAktiv ? 'rounded-lg bg-weiss p-6 ring-4 ring-tinte ring-inset md:p-9' : 'border-t-4 border-tinte pt-5',
            )}
          >
            <h2 id="ev-anmeldung" className={v.anmeldungAktiv ? 'text-display-2 font-bold' : 'text-24 leading-tight font-bold md:text-30'}>
              {t('anmeldung')}
            </h2>
            {!v.anmeldungAktiv ? (
              <p className="flex max-w-text items-start gap-4 text-20 leading-einleitung text-pretty md:text-24 md:leading-snug">
                <CircleCheck aria-hidden className="mt-0.5 size-7 shrink-0 text-gruen-700" />
                {t('keineAnmeldung')}
              </p>
            ) : (
              <>
                {status === 'vergangen' ? (
                  <>
                    <p className="flex items-center gap-2 text-18 font-bold text-tinte">
                      <CircleMinus aria-hidden className="size-5 text-tinte-2" />
                      {t('geschlossen')}
                    </p>
                    <Link
                      href="/veranstaltungen"
                      className="inline-flex min-h-12 items-center gap-2 self-start font-bold text-gruen-800 underline decoration-minze decoration-2 underline-offset-6"
                    >
                      <ArrowLeft aria-hidden className="size-5" />
                      {t('zurueckListe')}
                    </Link>
                  </>
                ) : null}
                {status === 'ausgebucht' ? (
                  <p className="flex items-center gap-2 text-20 font-bold text-fehler">
                    <CircleAlert aria-hidden className="size-5" />
                    {t('ausgebucht')}
                  </p>
                ) : null}
                {status === 'offen' && quote !== null ? (
                  <>
                    <p className="flex items-baseline gap-2">
                      <span className="zeit text-ziffer">{quote}%</span>
                      <span className="text-20">{t('ausgelastet')}</span>
                    </p>
                    <span aria-hidden className="block h-4 overflow-hidden rounded-pill border-2 border-tinte">
                      <span className="block h-full bg-tinte" style={{ width: `${quote}%` }} />
                    </span>
                  </>
                ) : null}
                {status !== 'vergangen' ? (
                  <dl className="flex flex-col gap-1 text-20">
                    <div className="flex justify-between gap-3">
                      <dt className="text-tinte-2">{t('angemeldet')}</dt>
                      <dd className="font-bold tabular-nums">{angemeldet}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-tinte-2">{verfuegbar !== null ? t('verfuegbar') : t('plaetze')}</dt>
                      <dd className="font-bold tabular-nums">{verfuegbar !== null ? verfuegbar : t('unbegrenzt')}</dd>
                    </div>
                  </dl>
                ) : null}
                {/* Immer an derselben Stelle (E-028): Nimmt die Anmeldung den letzten Platz, rendert die Action die Seite
                    als „ausgebucht“ neu – die Insel bleibt erhalten und zeigt weiter die Erfolgsmeldung. */}
                <FormularInsel aktion={meldeAn} ohneSkript={tf('ohneSkript')} hinweis={<FormularTestHinweis sprache={sprache} />}>
                  {anmeldbar ? <AnmeldeFormular veranstaltungId={v.id} sprache={sprache} verfuegbar={verfuegbar} /> : null}
                </FormularInsel>
              </>
            )}
          </section>

          {v.vergangen ? null : <Mithelfen schmal bedarf={bedarfZumTermin(await ladeFreiePlaetze(), v)} />}

          {(v.veranstalter || v.kontakt) && (veranstalterDa || kontaktDa) ? (
            <section aria-labelledby="ev-veranstalter" className="flex flex-col items-start gap-5 border-t-4 border-tinte pt-5">
              <h2 id="ev-veranstalter" className="text-24 leading-tight font-bold md:text-30">
                {veranstalterDa ? t('veranstalter') : t('kontakt')}
              </h2>
              {veranstalterName ? (
                <div className="flex items-center gap-3">
                  <span
                    aria-hidden
                    className="flex size-14 shrink-0 items-center justify-center rounded-pill bg-tinte font-bold text-weiss"
                  >
                    {initialen(veranstalterName) ?? <UserRound className="size-6" />}
                  </span>
                  <span className="flex flex-col leading-snug">
                    <strong className="text-20">{veranstalterName}</strong>
                    {veranstalterFunktion.text || orgName ? (
                      <span className="text-16 text-tinte-2">
                        {veranstalterFunktion.text ? <span lang={veranstalterFunktion.lang}>{veranstalterFunktion.text}</span> : orgName}
                      </span>
                    ) : null}
                  </span>
                </div>
              ) : v.organisation && orgName ? (
                <div className="flex items-center gap-3">
                  <span aria-hidden className="flex size-14 shrink-0 items-center justify-center rounded-pill bg-weiss">
                    <Bild src={LOGOS[v.organisation]} alt="" width={40} height={40} className="size-9 rounded-sm" />
                  </span>
                  <strong className="text-20 leading-snug">{orgName}</strong>
                </div>
              ) : null}
              {kontaktDa ? (
                <div className={cn('flex flex-col gap-2', veranstalterDa && 'border-t-2 border-tinte pt-4')}>
                  {/* Ohne Veranstalterzeile trägt schon die Abschnittsüberschrift „Kontakt“ */}
                  {veranstalterDa ? <h3 className="font-text text-18 font-bold tracking-normal">{t('kontakt')}</h3> : null}
                  {kontakt.name ? <span className="text-16 text-tinte-2">{kontakt.name}</span> : null}
                  {kontakt.telefon ? (
                    <span className="flex items-center gap-2.5">
                      <Phone aria-hidden className="size-5" />
                      {telefonZiel ? <a href={telefonZiel}>{kontakt.telefon}</a> : kontakt.telefon}
                    </span>
                  ) : null}
                  {kontakt.email ? (
                    <a
                      href={`mailto:${kontakt.email}`}
                      className="flex min-h-12 items-center gap-2.5 wrap-anywhere underline underline-offset-3"
                    >
                      <Mail aria-hidden className="size-5 shrink-0" />
                      {kontakt.email}
                    </a>
                  ) : null}
                </div>
              ) : null}
              {kontakt.email ? (
                <a href={`mailto:${kontakt.email}`} className={knopfRahmen}>
                  <Mail aria-hidden className="size-5" />
                  {t('nachrichtSenden')}
                </a>
              ) : (
                <Link href="/kontakt" className={knopfRahmen}>
                  <User aria-hidden className="size-5" />
                  {t('nachrichtSenden')}
                </Link>
              )}
            </section>
          ) : null}
        </aside>
      </div>
      {tafel ? <Tafel tafel={tafel} /> : null}
      {programm.length >= ZELT_AB ? <Zeltwand punkte={programm} bogen={Boolean(v.bild) || !ding} /> : null}
      {eigene.length || weitere.length ? (
        <div className="bg-sand">
          <div className="mx-auto grid max-w-(--container-inhalt) gap-14 px-4 py-abschnitt md:px-8">
            {[
              { id: 'ev-eigene', liste: eigene, titel: orgName ? tv('vonGruppe', { gruppe: orgName }) : '', org: v.organisation },
              { id: 'ev-weitere', liste: weitere, titel: tv('kommend'), org: null },
            ]
              .filter((a) => a.liste.length)
              .map((a) => (
                <section key={a.id} aria-labelledby={a.id} className="grid gap-8">
                  <h2 id={a.id} className={cn('flex items-center gap-4 text-display-2 font-bold text-balance', a.org && ORG_TEXT[a.org])}>
                    {a.titel}
                  </h2>
                  <ul className="border-b-2 border-tinte *:border-t-2 *:border-tinte">
                    {a.liste.map((w) => (
                      <li key={w.id}>
                        <TerminZeile v={w} sprache={sprache} />
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
          </div>
        </div>
      ) : null}
    </Seitenrahmen>
  );
}
