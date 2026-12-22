import {
  ArrowLeft,
  ArrowRight,
  CalendarPlus,
  Check,
  CircleAlert,
  CircleCheck,
  CircleMinus,
  Mail,
  Phone,
  User,
  UserRound,
} from 'lucide-react';
import type { JSONContent } from '@tiptap/core';
import { Bild } from '@/components/website/Bild';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { getTranslations } from 'next-intl/server';
import { Bildplatzhalter } from '@/components/website/Bildplatzhalter';
import { terminRhythmus, uhrzeitText } from '@/components/website/veranstaltungen/terminText';
import { Leitsatz } from '@/components/website/Leitsatz';
import { MedienBild } from '@/components/website/MedienBild';
import { LOGOS } from '@/components/website/navigation';
import { DetailKopf } from '@/components/website/nachrichten/DetailKopf';
import { ErsterAbsatz, teileErstenAbsatz } from '@/components/website/nachrichten/ErsterAbsatz';
import { RichText } from '@/components/website/RichText';
import { JsonLd } from '@/components/website/JsonLd';
import { morphStil } from '@/components/website/morph';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { textMitSprache } from '@/components/website/Text';
import { FormularInsel } from '@/components/formular/FormularInsel';
import { FormularTestHinweis } from '@/components/formular/FormularTestHinweis';
import { AnmeldeFormular } from '@/components/website/veranstaltungen/AnmeldeFormular';
import { TeilenKnopf } from '@/components/website/veranstaltungen/TeilenKnopf';
import { TerminZeile } from '@/components/website/veranstaltungen/TerminZeile';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { ohneLaufzeitDatenbank } from '@/lib/db/verfuegbar';
import { uhrzeitNackt } from '@/lib/i18n/format';
import { text } from '@/lib/i18n/inhalt';
import { angabe, ohnePlatzhalter } from '@/lib/inhalt/platzhalter';
import { ohnePlatzhalterImDokument } from '@/lib/inhalt/tiptap';
import { telefonHref } from '@/lib/telefon';
import { ORGANISATION, veranstaltung } from '@/lib/seo/jsonld';
import { adresse, basisUrl, metadatenFuer } from '@/lib/seo/metadaten';
import { cn } from '@/lib/utils';
import { meldeAn } from '@/server/actions/formulare/veranstaltungsanmeldung';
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
  offen: { klasse: 'bg-tinte text-weiss', Icon: CircleCheck },
  ausgebucht: { klasse: 'bg-fehler text-weiss', Icon: CircleAlert },
  vergangen: { klasse: 'border-2 border-tinte text-tinte', Icon: CircleMinus },
} as const;
/** Glasur der Eckdaten in der Farbe der Organisation (weiße Schrift ≥ 5:1), wie die Felder im Wochenteppich */
const GLASUR = { at: 'bg-org-at-text', kt: 'bg-org-kt', gt: 'bg-org-gt-text', kgt: 'bg-org-kgt' } as const;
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

const knopfPrimaer =
  'inline-flex min-h-14 items-center justify-center gap-3 rounded-pill bg-gold px-7 text-20 font-bold text-tinte no-underline outline-weiss transition duration-(--dauer-rueckmeldung) hover:bg-weiss hover:text-tinte druck';
const knopfAufFarbe =
  'inline-flex min-h-14 items-center justify-center gap-2.5 rounded-pill border-2 border-weiss px-5 text-18 font-bold text-weiss no-underline outline-weiss transition duration-(--dauer-rueckmeldung) hover:bg-weiss hover:text-tinte druck';
const knopfRahmen =
  'inline-flex min-h-14 items-center justify-center gap-2.5 rounded-pill border-2 border-tinte px-5 text-18 font-bold text-tinte no-underline transition duration-(--dauer-rueckmeldung) hover:bg-sand hover:text-tinte druck';

/**
 * Veranstaltungsdetails (ADR 0055). Kopf mit der Fliese aus der Liste und überlappendem Titel; darunter die Eckdaten riesig
 * auf der Glasur der Organisation über die ganze Breite (Tag, Uhrzeit, Ort und was man damit tun kann), dann der Text mit
 * großem erstem Absatz und daneben die Anmeldung; zum Schluss die nächsten anderen Termine.
 * URL-Daten nur innerhalb von Suspense lesen (keeping-pages-static, Schritt 3); mit ensureStatic 'navigation' wartet die erste Anfrage auf die ganze Seite.
 * Platzhalter der Gemeinde „[…]“ erscheinen nicht (`src/lib/inhalt/platzhalter.ts`): Anschrift, Namen und Telefonnummer
 * entfallen samt ihrer Zeile, in Texten die Sätze damit; ohne Namen steht die Organisation als Veranstalter.
 */
export default function VeranstaltungSeite({ params }: PageProps<'/[locale]/veranstaltungen/[slug]'>) {
  return (
    <Suspense fallback={null}>
      <Veranstaltung params={params} />
    </Suspense>
  );
}

async function Veranstaltung({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  const sprache = locale as Locale;
  const v = await ladeVeranstaltung(slug);
  if (!v) notFound();
  const [t, tk, tp, tf, tv, kontaktSeite, alle, angemeldet] = await Promise.all([
    getTranslations('veranstaltung'),
    getTranslations('karten'),
    getTranslations('kopf'),
    getTranslations('formulare'),
    getTranslations('veranstaltungen'),
    ladeSeiteninhalt('kontakt'),
    ladeVeranstaltungen(),
    v.anmeldungAktiv ? ladeAnmeldezahl(v.id) : Promise.resolve(0),
  ]);
  // Zum Schluss die nächsten anderen Termine, chronologisch
  const weitere = alle.filter((a) => !a.vergangen && a.id !== v.id).slice(0, WEITERE);
  const titel = textMitSprache(v.titel, sprache);
  const status = statusVon(v, angemeldet);
  const StatusIcon = status ? STATUS_STIL[status].Icon : null;
  const beginn = new Date(v.beginn);
  const ort = textMitSprache(v.ort, sprache, { platzhalter: true });
  // Hinweis „ganztägig“, sobald der Schlüssel in den Sprachdateien steht (Bedarf: karten.ganztaegig)
  const zeit = uhrzeitText(v, sprache, tk.has('ganztaegig') ? tk('ganztaegig') : null);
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
  const programm = v.programm.map((p) => ({ zeit: p.zeit, ...textMitSprache(p.text, sprache, ohne) })).filter((p) => p.text);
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

  const glasur = v.organisation ? GLASUR[v.organisation] : 'bg-gruen-950';
  // Eckdatum: kleine Bezeichnung, darunter die Angabe groß; alle großen Angaben stehen auf einer Linie
  const fakt = (label: string, gross: React.ReactNode, dazu?: React.ReactNode) => (
    <div className="flex min-w-0 flex-col gap-3">
      <dt className="text-18">{label}</dt>
      <dd className="flex min-w-0 flex-col gap-3">
        <strong className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 font-bold md:min-h-24">{gross}</strong>
        {dazu}
      </dd>
    </div>
  );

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
      <DetailKopf
        oben={
          <Link
            href="/veranstaltungen"
            className="inline-flex min-h-12 items-center gap-2 font-bold text-licht-text underline decoration-2 underline-offset-4 hover:text-licht-text"
          >
            <ArrowLeft aria-hidden className="size-5" />
            {t('zurueckListe')}
          </Link>
        }
        kennung={
          <p className="flex flex-wrap items-center gap-x-5 gap-y-2 text-18 font-bold">
            {v.organisation && orgName ? (
              <span className={cn('inline-flex items-center gap-2.5', ORG_TEXT[v.organisation])}>
                <Bild src={LOGOS[v.organisation]} alt="" width={40} height={40} className="size-7 shrink-0 rounded-sm" />
                {orgName}
              </span>
            ) : null}
            <span>{tk(`kat_${v.kategorie}`)}</span>
            {status && StatusIcon ? (
              <span className={cn('inline-flex items-center gap-1.5 rounded-pill px-4 py-1', STATUS_STIL[status].klasse)}>
                <StatusIcon aria-hidden className="size-5" />
                {t(status)}
              </span>
            ) : null}
          </p>
        }
        // Die Fläche trägt den Übergangsnamen: Fliese und Foto wandern aus der Liste hierher
        bild={
          <div className="size-full" style={morphStil(`v-${v.slug}-bild`)}>
            {v.bild ? (
              <MedienBild bild={v.bild} sprache={sprache} sizes="(min-width: 1024px) 67vw, 100vw" vorladen className="size-full" />
            ) : (
              <Bildplatzhalter
                beschriftung={`${tk('foto')}: ${titel.text}`}
                kennung={v.slug}
                ton={v.organisation === 'at' ? 'gruen' : (v.organisation ?? undefined)}
                className="size-full"
              />
            )}
          </div>
        }
        titel={titel.text}
        titelId="ev-titel"
        titelLang={titel.lang}
        titelStil={morphStil(`v-${v.slug}-titel`, 'text')}
      />

      <div className={cn('mt-6 text-weiss md:mt-10', glasur)}>
        <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-8 px-4 py-10 md:gap-10 md:px-8 md:py-14">
          <dl className="grid gap-x-10 gap-y-9 md:grid-cols-2 lg:grid-cols-[minmax(0,4fr)_minmax(0,5fr)_minmax(0,4fr)]">
            {fakt(
              t('datum'),
              <>
                <span className="zeit text-ziffer">{teil({ day: 'numeric' })}</span>{' '}
                <span className="flex flex-col text-24 leading-tight md:text-30">
                  <span>{teil({ month: 'long' })}</span>{' '}
                  <span className="text-20 leading-snug md:text-24">{teil({ weekday: 'long' })}</span>
                </span>
              </>,
              // Bei Serien steht der nächste Tag groß, der Rhythmus darunter
              <span className="text-20 leading-snug">{rhythmus ?? teil({ year: 'numeric' })}</span>,
            )}
            {zeit
              ? fakt(
                  t('uhrzeit'),
                  v.ganztaegig ? (
                    <span className="zeit text-display-2">{zeit}</span>
                  ) : (
                    <span className="flex flex-wrap items-baseline zeit">
                      <span className="text-ziffer">{uhrzeitNackt(beginn, sprache)}</span>
                      <span className="text-24 whitespace-nowrap md:text-30">{zeit.slice(uhrzeitNackt(beginn, sprache).length)}</span>
                    </span>
                  ),
                )
              : null}
            {fakt(
              t('ort'),
              ort.text ? (
                <span lang={ort.lang} className="min-w-0 font-display text-36 leading-tight text-balance wrap-break-word hyphens-auto">
                  {ort.text}
                </span>
              ) : (
                <span className="font-display text-36 leading-tight text-balance">{anschrift ?? 'IGMG Wetzlar'}</span>
              ),
              <>
                {ort.text && anschrift ? <span className="text-20 leading-snug">{anschrift}</span> : null}
                <Link
                  href={{ pathname: '/kontakt', hash: 'karte' }}
                  className="-my-2 inline-flex min-h-12 items-center gap-2 self-start text-20 font-bold text-weiss underline decoration-2 underline-offset-6 outline-weiss hover:text-weiss hover:decoration-4"
                >
                  {t('routeAnzeigen')}
                  <ArrowRight aria-hidden className="size-5" />
                </Link>
              </>,
            )}
          </dl>
          <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-6 border-t-2 border-weiss pt-6 md:pt-8">
            {zielgruppe.text ? (
              <p className="flex flex-wrap items-baseline gap-x-4 text-18">
                {tk('zielgruppe')}{' '}
                <strong lang={zielgruppe.lang} className="font-display text-24 leading-tight font-bold md:text-30">
                  {zielgruppe.text}
                </strong>
              </p>
            ) : null}
            <div className="flex flex-wrap items-center gap-3">
              {anmeldbar ? (
                <a href="#anmeldung" className={knopfPrimaer}>
                  <Check aria-hidden className="size-6" />
                  {t('jetztAnmelden')}
                </a>
              ) : null}
              {/* Beispielmodus (ADR 0019): Die .ics-Route liest zur Laufzeit die Datenbank – ohne sie kein toter Knopf */}
              {ohneLaufzeitDatenbank() ? null : (
                <a href={`/api/ical/${sprache}/veranstaltung/${v.slug}`} download={`${v.slug}.ics`} className={knopfAufFarbe}>
                  <CalendarPlus aria-hidden className="size-5" />
                  {t('merken')}
                  <span className="sr-only">: {t('merkenHinweis')}</span>
                </a>
              )}
              <TeilenKnopf titel={titel.text} texte={{ teilen: t('teilen'), kopiert: t('kopiert'), fehler: t('teilenFehler') }} aufFarbe />
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-(--container-inhalt) items-start gap-x-16 gap-y-14 px-4 py-abschnitt md:px-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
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

          {programm.length ? (
            <section aria-labelledby="ev-programm" className="flex flex-col gap-6">
              <h2 id="ev-programm" className="text-display-2 font-bold">
                {t('programm')}
              </h2>
              <ol className="border-b-2 border-tinte">
                {programm.map((p, i) => (
                  <li
                    key={i}
                    className="grid items-baseline gap-x-8 gap-y-1 border-t-2 border-tinte py-4 md:grid-cols-[10rem_minmax(0,1fr)]"
                  >
                    <span className="zeit text-30 leading-tight whitespace-nowrap">{t('uhrPrefix', { zeit: p.zeit })}</span>
                    <span lang={p.lang}>{p.text}</span>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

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
                      className="inline-flex min-h-12 items-center gap-2 self-start font-bold text-gruen-700 underline underline-offset-4"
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
      {weitere.length ? (
        <section aria-labelledby="ev-weitere" className="bg-sand">
          <div className="mx-auto grid max-w-(--container-inhalt) gap-x-12 gap-y-8 px-4 py-abschnitt md:px-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,9fr)]">
            <h2 id="ev-weitere" className="self-start text-display-2 font-bold text-balance lg:sticky lg:top-28">
              {tv('kommend')}
            </h2>
            <ul className="border-b-2 border-tinte *:border-t-2 *:border-tinte">
              {weitere.map((w) => (
                <li key={w.id}>
                  <TerminZeile v={w} sprache={sprache} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}
    </Seitenrahmen>
  );
}
