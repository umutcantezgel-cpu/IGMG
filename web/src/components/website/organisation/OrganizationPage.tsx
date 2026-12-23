import { ArrowRight, Mail } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import { z } from 'zod';
import { Text, textMitSprache } from '@/components/website/Text';
import { DachverbandAbschnitt } from '@/components/website/dachverband/DachverbandAbschnitt';
import { Verweisliste } from '@/components/website/dachverband/Verweisliste';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import type { Mehrsprachig } from '@/lib/db/schema/typen';
import { oeffnungszeit } from '@/lib/i18n/format';
import { waehle, type Sprache } from '@/lib/i18n/inhalt';
import { angabe, ohnePlatzhalter } from '@/lib/inhalt/platzhalter';
import { cn } from '@/lib/utils';
import type { OrganisationInhalt } from '@/lib/validierung/seiteninhalte/organisation';
import type { NachrichtDaten } from '@/server/queries/nachrichten';
import type { VeranstaltungsDaten } from '@/server/queries/veranstaltungen';
import { Handwerk } from './handwerk/Handwerk';
import { OrgKarte } from './OrgKarte';
import { OrgKopf } from './OrgKopf';
import { OrgMeldungen } from './OrgMeldungen';
import { OrgTermine } from './OrgTermine';
import { KENNUNG, KUERZEL_ALLE, type Kuerzel, MEHR_LINK, STIL, SYMBOL } from './stil';

/** Termine und Meldungen je Organisation (Blatt C11: drei Meldungen; vom Programm die nächsten sechs). */
const ANZAHL = 3;
const TERMINE = 6;

const KNOPF =
  'inline-flex min-h-14 items-center justify-center gap-3 self-start rounded-pill px-7 text-20 font-bold no-underline transition duration-(--dauer-rueckmeldung) hover:text-weiss hover:brightness-90 druck max-md:self-stretch';

const SPIEGEL = 'mx-auto grid w-full max-w-(--container-inhalt) gap-x-16 gap-y-8 px-4 md:px-8';

/** Telefon: Karten der Aktivitäten in der Tönung der Organisation */
const MAX_TINT: Record<Kuerzel, string> = {
  at: 'max-md:bg-org-at-toenung',
  kt: 'max-md:bg-org-kt-toenung',
  gt: 'max-md:bg-org-gt-toenung',
  kgt: 'max-md:bg-org-kgt-toenung',
};

const KONTAKT_ZEILE = 'grid items-baseline gap-x-10 gap-y-1 border-t-2 border-tinte py-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,5fr)]';
const KONTAKT_WERT = 'm-0 font-display text-24 leading-snug font-bold md:text-30';

export type OrganizationPageProps = {
  /** Organisation (Enum at | kt | gt | kgt, D-06). Unbekannte Adressen prüft die Seite vorher (notFound). */
  org: Kuerzel;
  /** Seiteninhalt „organisation“ dieser Organisation (ladeSeiteninhalt('organisation-<slug>')). */
  inhalt: OrganisationInhalt;
  /** Sichtbare Veranstaltungen (ladeVeranstaltungen); die Komponente zeigt die kommenden dieser Organisation. */
  veranstaltungen: VeranstaltungsDaten[];
  /** Veröffentlichte Nachrichten (ladeNachrichten); die Komponente zeigt die dieser Organisation. */
  nachrichten: NachrichtDaten[];
};

/** „Samstag: 10:00–13:00 Uhr“ → Tag und Zeit, damit die Uhrzeit nicht umbricht; andere Angaben bleiben ganz. */
function tagUndZeit(text: string): [tag: string, zeit: string] {
  const treffer = /^(.+?):\s+(\d.*)$/u.exec(text);
  return treffer ? [treffer[1], treffer[2]] : ['', text];
}

/** Öffnungszeit in der Sprache der Seite: gepflegte Fassung, sonst übersetzte Wochentage, sonst der deutsche Text mit `lang`. */
function zeitInSprache(zeile: Mehrsprachig, sprache: Sprache): { text: string; lang: string | undefined } {
  const w = textMitSprache(zeile, sprache, { platzhalter: true });
  const eigen = w.lang ? oeffnungszeit(w.text, sprache) : null;
  return eigen ? { text: eigen, lang: undefined } : { text: w.text, lang: w.lang };
}

/** Rückfall auf Deutsch nötig, wenn ein gezeigter Text nur auf Deutsch vorliegt (K-02); Platzhalter „[…]“ zählen nicht. */
function brauchtRueckfall(sprache: Sprache, felder: (Mehrsprachig | null | undefined)[]): boolean {
  return felder.some((f) => {
    const w = waehle(f, sprache);
    return w.rueckfall && ohnePlatzhalter(w.text) !== '';
  });
}

/**
 * Organisationsseite (Blatt C11, ADR 0055): Die Seite trägt Farbe und Handwerk der Organisation (`handwerk/Handwerk.tsx`:
 * Holztür, Papierschnitt, Kilim, Ebru) – der Kopf und das Programm stehen ganz darin, Mission und Vision als große Sätze in ihrer Tönung; dazwischen ruhiges Papier. Reihenfolge: Über, Mission und Vision,
 * Aktivitäten, Programm mit großen Uhrzeiten, Nachrichten, Kontakt, die übrigen Organisationen.
 * Reine Server-Komponente ohne Interaktion; Farben nur über Tokens, alle Texte aus messages/Seiteninhalt.
 * Marktstart (E-044): Unter Mission und Vision die Zeile „Teil der IGMG“ mit der Seite beim Dachverband (Seiteninhalt
 * `dachverband`, nur ein Link, K-14) und dem internen Link auf /igmg; darunter (P3) die Einträge „Aus dem Dachverband“
 * zur Organisation, falls vorhanden.
 * Platzhalter der Gemeinde „[…]“ erscheinen nicht (`src/lib/inhalt/platzhalter.ts`): Im Kontaktblock entfällt jede Angabe
 * ohne Wert samt Beschriftung; ohne eigene Adresse, Telefonnummer und E-Mail führt der Block zur Kontaktseite der Gemeinde.
 */
export async function OrganizationPage({ org, inhalt, veranstaltungen, nachrichten }: OrganizationPageProps) {
  const sprache = (await getLocale()) as Locale;
  const t = await getTranslations('organisation');
  const tk = await getTranslations('karten');
  const ta = await getTranslations('allgemein');
  const tStart = await getTranslations('start');
  const s = STIL[org];
  const kennung = KENNUNG[org];
  const name = t(`${kennung}.title`);
  const termine = veranstaltungen.filter((v) => v.organisation === org && !v.vergangen).slice(0, TERMINE);
  const meldungen = nachrichten.filter((n) => n.organisation === org).slice(0, ANZAHL);
  const mail = z.email().safeParse(inhalt.kontakt.email).success ? inhalt.kontakt.email : null;
  // Angaben, die noch Platzhalter sind, entfallen samt Beschriftung; Mission und Vision nur mit Text
  const adresse = angabe(inhalt.kontakt.adresse);
  const telefon = angabe(inhalt.kontakt.telefon);
  const zeiten = inhalt.oeffnungszeiten.filter((zeile) => textMitSprache(zeile, sprache, { platzhalter: true }).text);
  const mission = textMitSprache(inhalt.mission, sprache, { platzhalter: true });
  const vision = textMitSprache(inhalt.vision, sprache, { platzhalter: true });
  const hinweis = (felder: (Mehrsprachig | null | undefined)[]) =>
    brauchtRueckfall(sprache, felder) ? <p className="text-16 text-tinte-2">{ta('nurDeutsch')}</p> : null;

  const alleTermine = (
    <Link href="/veranstaltungen" className={MEHR_LINK}>
      {t('events.all')}
      <ArrowRight aria-hidden className="size-5" />
    </Link>
  );

  return (
    <>
      <OrgKopf org={org} kennung={kennung} titel={name} untertitel={t(`${kennung}.subtitle`)} logoAlt={t('logoAlt', { name })} />

      <section aria-labelledby={`${org}-ueber`} className="bg-papier">
        <div className={cn(SPIEGEL, 'py-abschnitt md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:max-lg:gap-x-10')}>
          <div className="flex flex-col gap-2">
            <p className={cn('text-20 font-bold', s.ink)}>{t('about.kennung')}</p>
            <h2 id={`${org}-ueber`} className="text-display-2 font-bold text-balance">
              {t(`${kennung}.aboutTitle`)}
            </h2>
          </div>
          <div className="flex min-w-0 flex-col gap-6">
            <Text
              feld={inhalt.beschreibung}
              sprache={sprache}
              als="p"
              platzhalter
              className="max-w-text text-24 leading-snug font-medium text-pretty max-md:text-20 max-md:leading-einleitung max-md:font-normal lg:text-30"
            />
            {hinweis([inhalt.beschreibung, inhalt.mission, inhalt.vision])}
            {/* Teil der IGMG (E-044): Seite der Organisation beim Dachverband (extern, aus dem Netzwerk) und /igmg */}
            <div className="fuge flex max-w-text flex-col gap-1">
              <h3 className="text-24 leading-tight font-bold">{t('dachverband.titel')}</h3>
              {inhalt.dachverband ? <Verweisliste eintraege={[inhalt.dachverband]} mitBeschreibung={false} /> : null}
              <Link
                href="/igmg"
                className="inline-flex min-h-12 items-center gap-2 self-start font-bold text-gruen-700 underline decoration-2 underline-offset-6"
              >
                {t('dachverband.mehr')}
                <ArrowRight aria-hidden className="size-5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {mission.text || vision.text ? (
        <div className={s.tint}>
          {/* Telefon: zwei Bögen – die Vision in voller Farbe schiebt sich beim Rollen über die Mission */}
          <div className={cn(SPIEGEL, 'gap-y-12 py-abschnitt max-md:gap-0 max-md:p-0 md:gap-y-16')}>
            {[
              { titel: t('about.mission'), feld: mission },
              { titel: t('about.vision'), feld: vision },
            ].map(({ titel, feld }, i) =>
              feld.text ? (
                <div
                  key={titel}
                  className={cn(
                    'grid gap-x-16 gap-y-3 border-t-4 pt-6 max-md:border-0 max-md:px-4 max-md:py-12 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:pt-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]',
                    s.akzent,
                    i ? cn('max-md:relative', s.vollTelefon) : cn('max-md:sticky max-md:top-0', s.tint),
                  )}
                >
                  <h3 className={cn('text-24 leading-tight font-bold md:text-30', s.ink, i && 'max-md:text-weiss')}>{titel}</h3>
                  <p
                    lang={feld.lang}
                    className="font-display text-24 leading-snug font-medium text-pretty md:text-30 md:leading-tight lg:text-36 lg:leading-tight"
                  >
                    {feld.text}
                  </p>
                </div>
              ) : null,
            )}
          </div>
        </div>
      ) : null}

      {inhalt.aktivitaeten.length ? (
        <section aria-labelledby={`${org}-aktiv`} className="bg-papier">
          <div className={cn(SPIEGEL, 'haus-wisch-rahmen gap-y-12 py-abschnitt max-md:gap-y-6')}>
            <div className="flex flex-col gap-2">
              <p className={cn('text-20 font-bold', s.ink)}>{t('activities.kennung')}</p>
              <h2 id={`${org}-aktiv`} className="text-display-2 font-bold text-balance">
                {t('activities.title')}
              </h2>
            </div>
            {/* Telefon: Karten zum Wischen; ohne Links darin, darum selbst mit der Tastatur erreichbar */}
            <ul
              tabIndex={0}
              aria-labelledby={`${org}-aktiv`}
              className="haus-wisch flex min-w-0 flex-col border-b-2 border-tinte [--karte:72vw]"
            >
              {inhalt.aktivitaeten.map((a, i) => {
                const Icon = SYMBOL[a.symbol];
                return (
                  <li
                    key={i}
                    className={cn(
                      'grid content-start gap-x-5 gap-y-1.5 border-t-2 border-tinte max-md:gap-y-3 max-md:border-0 max-md:p-5 max-md:pb-7 md:grid-cols-[8.5rem_minmax(0,1fr)] md:gap-x-10 md:py-4 lg:grid-cols-[8.5rem_minmax(0,6fr)_minmax(0,5fr)] lg:items-center',
                      MAX_TINT[org],
                    )}
                  >
                    {/* Ein Stern, aus dem Handwerk der Organisation geschnitten – jeder an einer anderen Stelle */}
                    <span aria-hidden className="relative block size-32 max-md:mb-2 md:row-span-2 md:size-34 lg:row-span-1">
                      <span className={cn('absolute inset-0 block sternform', s.voll)} />
                      <span className="absolute inset-[5%] block overflow-clip sternform">
                        <span
                          className={cn('absolute block', org === 'gt' ? 'size-52' : 'size-80')}
                          style={{
                            left: `${org === 'gt' ? i * -1.75 : i * -3.5 - 3}rem`,
                            top: `${(i % 2) * 5 - (org === 'gt' ? 5 : 9)}rem`,
                          }}
                        >
                          <Handwerk org={org} id={`aktiv-${org}-${i}`} />
                        </span>
                      </span>
                      <span className={cn('absolute inset-[27%] flex items-center justify-center sternform', s.voll)}>
                        <Icon className="size-7" />
                      </span>
                    </span>
                    <h3 className="text-24 leading-tight font-bold text-balance md:text-36 md:max-lg:self-end lg:text-48">
                      <Text feld={a.titel} sprache={sprache} als="span" />
                    </h3>
                    <Text
                      feld={a.text}
                      sprache={sprache}
                      als="p"
                      className="max-w-text text-18 leading-normal text-pretty text-tinte-2 md:text-20 md:max-lg:col-start-2"
                    />
                  </li>
                );
              })}
            </ul>
            <span aria-hidden className="wisch-schnur -mt-2" />
            {hinweis(inhalt.aktivitaeten.flatMap((a) => [a.titel, a.text]))}
          </div>
        </section>
      ) : null}

      {/* Programm: der Bruch der Seite, wieder ganz in der Farbe der Organisation; ihr Handwerk läuft als Borte darüber */}
      <section aria-labelledby={`${org}-termine`} className={s.voll}>
        <div aria-hidden className="relative h-28 border-y-8 border-papier md:h-44 md:border-y-12">
          <Handwerk org={org} id={`borte-${org}`} wand />
        </div>
        <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-8 px-4 py-abschnitt md:gap-12 md:px-8">
          <h2 id={`${org}-termine`} className="text-display-1 font-bold text-balance">
            {t('events.title')}
          </h2>
          {termine.length ? (
            <OrgTermine termine={termine} sprache={sprache} org={org} weiter={alleTermine} />
          ) : (
            <>
              <p className="max-w-text border-t-2 border-current pt-6 text-24 leading-snug font-medium">{t('events.leer')}</p>
              {alleTermine}
            </>
          )}
        </div>
      </section>

      <div className="bg-papier">
        {/* Ohne eigene Meldung nur eine leise Zeile, sonst Überschrift und Zeilen nebeneinander */}
        <section
          aria-labelledby={`${org}-news`}
          className={cn(SPIEGEL, meldungen.length ? 'py-abschnitt lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]' : 'py-abschnitt-klein')}
        >
          <div
            className={
              meldungen.length
                ? 'flex flex-col gap-4 lg:sticky lg:top-10 lg:self-start'
                : 'flex flex-wrap items-baseline gap-x-10 gap-y-1 border-y-2 border-tinte py-4'
            }
          >
            <h2 id={`${org}-news`} className={cn('font-bold text-balance', meldungen.length ? 'text-display-2' : 'text-30')}>
              {t('news.title')}
            </h2>
            {meldungen.length ? null : <p className="mr-auto max-w-text text-18 text-tinte-2">{t('news.leer')}</p>}
            <Link href="/nachrichten" className={MEHR_LINK}>
              {tStart('alleNeuigkeiten')}
              <ArrowRight aria-hidden className="size-5" />
            </Link>
          </div>
          {meldungen.length ? <OrgMeldungen meldungen={meldungen} sprache={sprache} org={org} /> : null}
        </section>
        {/* Marktstart P3: Einträge „Aus dem Dachverband“ der passenden Art (KT Frauen, GT Jugend, KGT junge Frauen; AT keine) */}
        <DachverbandAbschnitt variante="organisation" sprache={sprache} kuerzel={org} />
      </div>

      <section aria-labelledby={`${org}-kontakt`} className={s.tint}>
        <div className={cn(SPIEGEL, 'items-start py-abschnitt md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:max-lg:gap-x-10')}>
          <div className="flex flex-col gap-6">
            <h2 id={`${org}-kontakt`} className="text-display-2 font-bold text-balance">
              {t('contact.title')}
            </h2>
            {/* Ohne eigene Adresse, Telefonnummer und E-Mail: ein Satz und der Weg zur Kontaktseite der Gemeinde */}
            {adresse || telefon || mail ? null : (
              <p className="max-w-text text-20 leading-einleitung text-pretty">{t('contact.ueberGemeinde')}</p>
            )}
            {mail ? (
              <a href={`mailto:${mail}`} aria-label={`${t('contact.button')}: ${name}`} className={cn(KNOPF, s.voll)}>
                <Mail aria-hidden className="size-5" />
                {t('contact.button')}
              </a>
            ) : (
              <Link href="/kontakt" className={cn(KNOPF, s.voll)}>
                {t('contact.seite')}
                <ArrowRight aria-hidden className="size-5" />
              </Link>
            )}
          </div>
          {adresse || telefon || mail || zeiten.length ? (
            <div className="flex flex-col gap-4">
              <dl className="flex flex-col border-b-2 border-tinte">
                {adresse ? (
                  <div className={KONTAKT_ZEILE}>
                    <dt className={cn('text-20 font-bold', s.ink)}>{t('contact.address')}</dt>
                    <dd className={KONTAKT_WERT}>
                      {t('contact.gemeinde')}
                      <br />
                      {adresse}
                    </dd>
                  </div>
                ) : null}
                {telefon ? (
                  <div className={KONTAKT_ZEILE}>
                    <dt className={cn('text-20 font-bold', s.ink)}>{t('contact.phone')}</dt>
                    <dd className={KONTAKT_WERT}>{telefon}</dd>
                  </div>
                ) : null}
                {mail ? (
                  <div className={KONTAKT_ZEILE}>
                    <dt className={cn('text-20 font-bold', s.ink)}>{t('contact.email')}</dt>
                    <dd className={cn(KONTAKT_WERT, 'wrap-anywhere')}>
                      <a
                        href={`mailto:${mail}`}
                        className="inline-flex min-h-12 items-center text-tinte underline decoration-2 underline-offset-6"
                      >
                        {mail}
                      </a>
                    </dd>
                  </div>
                ) : null}
                {zeiten.length ? (
                  <div className={KONTAKT_ZEILE}>
                    <dt className={cn('text-20 font-bold', s.ink)}>{t('contact.hours')}</dt>
                    <dd className="m-0 flex flex-col gap-4">
                      {zeiten.map((zeile, i) => {
                        const { text, lang } = zeitInSprache(zeile, sprache);
                        const [tag, zeit] = tagUndZeit(text);
                        return (
                          <span
                            key={i}
                            lang={lang}
                            className="flex flex-col gap-0.5 max-md:flex-row max-md:flex-wrap max-md:items-baseline max-md:justify-between max-md:gap-x-4"
                          >
                            {tag ? <span className="text-20">{tag}</span> : null}
                            <span className="zeit text-24 leading-tight font-bold md:text-48">{zeit}</span>
                          </span>
                        );
                      })}
                    </dd>
                  </div>
                ) : null}
              </dl>
              {hinweis(zeiten.filter((zeile) => zeitInSprache(zeile, sprache).lang))}
            </div>
          ) : null}
        </div>
      </section>

      <section aria-labelledby={`${org}-orgs`} className="bg-papier">
        <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-10 px-4 py-abschnitt md:px-8">
          <div className="flex flex-col gap-2">
            <p className={cn('text-20 font-bold', s.ink)}>{t('orgs.kennung')}</p>
            <h2 id={`${org}-orgs`} className="text-display-2 font-bold text-balance">
              {t('orgs.title')}
            </h2>
          </div>
          <ul className="grid grid-cols-2 gap-x-2 gap-y-6 md:gap-x-4 lg:grid-cols-4">
            {KUERZEL_ALLE.map((k) => (
              <li key={k}>
                <OrgKarte
                  kuerzel={k}
                  name={t(`${KENNUNG[k]}.title`)}
                  kurz={tk(`org_${k}`)}
                  beschreibung={t('orgs.beschreibung')}
                  aktuell={k === org}
                  aktuellText={t('orgs.aktuell')}
                />
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
