import '@/app/gestaltung/werkstueck.css';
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
import { Werkbuehne } from './handwerk/Werkbuehne';
import { Teil, werkgang, Werkstueck, werkzeit } from './handwerk/Werkstueck';
import { OrgKarte } from './OrgKarte';
import { OrgKopf } from './OrgKopf';
import { OrgMeldungen } from './OrgMeldungen';
import { OrgTermine } from './OrgTermine';
import { KENNUNG, KUERZEL_ALLE, type Kuerzel, MEHR_LINK, STIL } from './stil';

/** Termine und Meldungen je Organisation (Blatt C11: drei Meldungen; vom Programm die nächsten sechs). */
const ANZAHL = 3;
const TERMINE = 6;

const KNOPF =
  'inline-flex min-h-14 items-center justify-center gap-3 self-start rounded-pill px-7 text-20 font-bold no-underline transition duration-(--dauer-rueckmeldung) hover:text-weiss hover:brightness-90 druck max-md:self-stretch';

const SPIEGEL = 'mx-auto grid w-full max-w-(--container-inhalt) gap-x-16 gap-y-8 px-4 md:px-8';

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
 * Holztür, Papierschnitt, Kilim, Ebru) – der Kopf und das Programm stehen ganz darin, dazwischen liegt ruhiges Papier. Reihenfolge: Über, Mission und Vision,
 * Aktivitäten – daneben entsteht beim Rollen das Werkstück (`handwerk/Werkstueck.tsx`) –, dann geht es groß auf und gibt das Programm mit
 * Uhrzeiten und Öffnungszeiten frei (`handwerk/Werkbuehne.tsx`), eigene Nachrichten, falls es welche gibt, und am Ende die übrigen
 * Organisationen: Sie sind das Ende dieser Seiten, „Weiter mit“ entfällt (Liste `OHNE` in `WeiterMit.tsx`).
 * Reine Server-Komponente ohne Interaktion; Farben nur über Tokens, alle Texte aus messages/Seiteninhalt.
 * Marktstart (E-044): Unter Mission und Vision die Zeile „Teil der IGMG“ mit der Seite beim Dachverband (Seiteninhalt
 * `dachverband`, nur ein Link, K-14) und dem internen Link auf /igmg; darunter (P3) die Einträge „Aus dem Dachverband“
 * zur Organisation, falls vorhanden.
 * Platzhalter der Gemeinde „[…]“ erscheinen nicht (`src/lib/inhalt/platzhalter.ts`): Im Kontaktblock entfällt jede Angabe
 * ohne Wert samt Beschriftung; ohne eigene Adresse, Telefonnummer und E-Mail stehen auf der Bühne ein Satz und der Weg zur Kontaktseite.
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
  const eigenerKontakt = Boolean(adresse || telefon || mail);
  const zeiten = inhalt.oeffnungszeiten.filter((zeile) => textMitSprache(zeile, sprache, { platzhalter: true }).text);
  const mission = textMitSprache(inhalt.mission, sprache, { platzhalter: true });
  const vision = textMitSprache(inhalt.vision, sprache, { platzhalter: true });
  const leitsaetze = [
    { titel: t('about.mission'), feld: mission },
    { titel: t('about.vision'), feld: vision },
  ].filter((l) => l.feld.text);
  // `farbe`: auf der Bühne die Schriftfarbe der Fläche, Tinte wäre dort nicht zu lesen
  const hinweis = (felder: (Mehrsprachig | null | undefined)[], farbe = 'text-tinte-2') =>
    brauchtRueckfall(sprache, felder) ? <p className={cn('text-16', farbe)}>{ta('nurDeutsch')}</p> : null;

  const alleTermine = (
    <Link href="/veranstaltungen" className={MEHR_LINK}>
      {t('events.all')}
      <ArrowRight aria-hidden className="size-5" />
    </Link>
  );

  return (
    <>
      <OrgKopf
        org={org}
        kennung={kennung}
        titel={name}
        untertitel={t(`${kennung}.subtitle`)}
        logoAlt={t('logoAlt', { name })}
        termin={termine[0]}
      />

      {/* Von „Über die …“ bis zur letzten Aktivität baut die Gruppe daneben ihr Handwerk (`werkstueck.css`); am Telefon ab den Aktivitäten */}
      <section aria-labelledby={`${org}-ueber`} className="bg-papier">
        <div className="mx-auto max-w-(--container-inhalt) px-4 pt-abschnitt md:px-8 md:pb-abschnitt">
          <div className="werkgang" style={werkgang(inhalt.aktivitaeten.length)}>
            <div style={werkzeit(0)} className="werkgang-station flex min-w-0 flex-col gap-6 pb-abschnitt md:col-start-2">
              <div className="flex flex-col gap-2">
                <p className={cn('text-20 font-bold', s.ink)}>{t('about.kennung')}</p>
                <h2 id={`${org}-ueber`} className="text-display-2 font-bold text-balance">
                  {t(`${kennung}.aboutTitle`)}
                </h2>
              </div>
              <Text
                feld={inhalt.beschreibung}
                sprache={sprache}
                als="p"
                platzhalter
                className="max-w-text text-24 leading-snug font-medium text-pretty max-md:text-20 max-md:leading-einleitung max-md:font-normal"
              />
              {hinweis([inhalt.beschreibung, inhalt.mission, inhalt.vision])}
              {/* Teil der IGMG (E-044): Seite der Organisation beim Dachverband (extern, aus dem Netzwerk) und /igmg */}
              <div className="fuge mt-2 flex max-w-text flex-col gap-1">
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

            {/* Zwei Bögen; am Telefon schiebt sich die Vision beim Rollen über die Mission */}
            {leitsaetze.length ? (
              <div className="min-w-0 max-md:-mx-4 md:col-start-2">
                {leitsaetze.map(({ titel, feld }, i) => (
                  <div
                    key={titel}
                    style={werkzeit(1 + i)}
                    className={cn(
                      'werkgang-station werkgang-satz flex flex-col gap-3 px-4 py-12 md:justify-center md:p-10',
                      i ? cn('relative', s.voll) : cn('max-md:sticky max-md:top-0', s.tint),
                    )}
                  >
                    <h3 className={cn('text-24 leading-tight font-bold', !i && s.ink)}>{titel}</h3>
                    <p lang={feld.lang} className="font-display text-24 leading-snug font-medium text-pretty lg:text-30 lg:leading-tight">
                      {feld.text}
                    </p>
                  </div>
                ))}
              </div>
            ) : null}

            <Werkstueck
              org={org}
              davor={1 + leitsaetze.length}
              zahl={inhalt.aktivitaeten.length}
              legende={
                <>
                  <span lang="tr" className="font-bold">
                    {t(`handwerk.${org}.name`)}
                  </span>
                  , {t(`handwerk.${org}.art`)}
                </>
              }
            />

            {inhalt.aktivitaeten.length ? (
              <section aria-labelledby={`${org}-aktiv`} className="min-w-0 max-md:pt-6 max-md:pb-abschnitt md:col-start-2 md:pt-abschnitt">
                <div className="flex flex-col gap-2 pb-4 md:pb-10">
                  <p className={cn('text-20 font-bold', s.ink)}>{t('activities.kennung')}</p>
                  <h2 id={`${org}-aktiv`} className="text-display-2 font-bold text-balance">
                    {t('activities.title')}
                  </h2>
                </div>
                <ul aria-labelledby={`${org}-aktiv`} className="werkgang-liste flex flex-col">
                  {inhalt.aktivitaeten.map((a, i) => (
                    <li
                      key={i}
                      style={werkzeit(1 + leitsaetze.length + i)}
                      className="werkgang-station grid grid-cols-[4rem_minmax(0,1fr)] content-start gap-x-4 gap-y-2 border-t-2 border-tinte pt-5 pb-8 md:pt-7 lg:grid-cols-[5rem_minmax(0,1fr)] lg:gap-x-6"
                    >
                      <div className="row-span-2 size-16 lg:size-20">
                        <Teil org={org} nr={i} davor={1 + leitsaetze.length} zahl={inhalt.aktivitaeten.length} />
                      </div>
                      <h3 className="min-w-0 self-center text-30 leading-tight font-bold text-balance wrap-anywhere hyphens-auto md:text-24 lg:min-h-20 lg:content-center lg:text-36 xl:text-48">
                        <Text feld={a.titel} sprache={sprache} als="span" />
                      </h3>
                      <Text
                        feld={a.text}
                        sprache={sprache}
                        als="p"
                        className="max-w-text text-18 leading-normal text-pretty text-tinte-2 md:text-20"
                      />
                    </li>
                  ))}
                </ul>
                {hinweis(inhalt.aktivitaeten.flatMap((a) => [a.titel, a.text]))}
              </section>
            ) : null}
          </div>
        </div>
      </section>

      {/* Programm mit den Öffnungszeiten: der Bruch der Seite, ganz in der Farbe der Organisation; davor geht das fertige Werkstück auf */}
      <Werkbuehne org={org} titel={`${org}-termine`}>
        <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-8 px-4 py-abschnitt md:px-8">
          <h2 id={`${org}-termine`} className="scroll-mt-abschnitt text-display-1 font-bold text-balance">
            {t('events.title')}
          </h2>
          <div className={cn('grid gap-x-16 gap-y-12', (zeiten.length || !eigenerKontakt) && 'lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)]')}>
            <div className="flex min-w-0 flex-col gap-8">
              {termine.length ? (
                <OrgTermine termine={termine} sprache={sprache} org={org} weiter={alleTermine} />
              ) : (
                <>
                  <p className="max-w-text border-t-2 border-current pt-6 text-24 leading-snug font-medium">{t('events.leer')}</p>
                  {alleTermine}
                </>
              )}
            </div>
            <div className="flex flex-col gap-8 empty:hidden">
              {zeiten.length ? (
                <div className="flex flex-col gap-5 border-t-2 border-current pt-6 md:pt-8">
                  <h3 className="text-24 leading-tight font-bold">{t('contact.hours')}</h3>
                  <ul className="flex flex-col gap-3 md:max-lg:flex-row md:max-lg:flex-wrap md:max-lg:gap-x-12">
                    {zeiten.map((zeile, i) => {
                      const { text, lang } = zeitInSprache(zeile, sprache);
                      const [tag, zeit] = tagUndZeit(text);
                      return (
                        <li key={i} lang={lang} className="flex flex-wrap items-baseline justify-between gap-x-4 md:max-xl:flex-col">
                          {tag ? <span className="text-20">{tag}</span> : null}
                          <span className={cn('zeit text-24 leading-tight font-bold md:max-xl:text-30', tag && 'ml-auto md:max-xl:ml-0')}>
                            {zeit}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                  {hinweis(
                    zeiten.filter((zeile) => zeitInSprache(zeile, sprache).lang),
                    'text-current',
                  )}
                </div>
              ) : null}
              {/* Ohne eigene Adresse, Telefonnummer und E-Mail: ein Satz und der Weg zur Kontaktseite der Gemeinde */}
              {eigenerKontakt ? null : (
                <section aria-labelledby={`${org}-kontakt`} className="flex flex-col items-start gap-4 border-t-2 border-current pt-6">
                  <h3 id={`${org}-kontakt`} className="scroll-mt-abschnitt text-24 leading-tight font-bold">
                    {t('contact.title')}
                  </h3>
                  <p className="max-w-text text-20 leading-normal text-pretty">{t('contact.ueberGemeinde')}</p>
                  <Link
                    href="/kontakt"
                    className="inline-flex min-h-14 druck items-center justify-center gap-3 self-start rounded-pill bg-gold px-7 text-20 font-bold text-tinte no-underline outline-weiss transition duration-(--dauer-rueckmeldung) hover:bg-weiss hover:text-tinte max-md:self-stretch"
                  >
                    {t('contact.seite')}
                    <ArrowRight aria-hidden className="size-5" />
                  </Link>
                </section>
              )}
            </div>
          </div>
        </div>
      </Werkbuehne>

      {/* Ohne eigene Meldung entfällt der Block; der Abstand steht am Rahmen, damit er mit dem Inhalt verschwindet */}
      <div className="bg-papier pt-abschnitt empty:hidden">
        {meldungen.length ? (
          <section aria-labelledby={`${org}-news`} className={cn(SPIEGEL, 'pb-abschnitt lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]')}>
            <div className="flex flex-col gap-4 lg:sticky lg:top-10 lg:self-start">
              <h2 id={`${org}-news`} className="text-display-2 font-bold text-balance">
                {t('news.title')}
              </h2>
              <Link href="/nachrichten" className={MEHR_LINK}>
                {tStart('alleNeuigkeiten')}
                <ArrowRight aria-hidden className="size-5" />
              </Link>
            </div>
            <OrgMeldungen meldungen={meldungen} sprache={sprache} org={org} />
          </section>
        ) : null}
        {/* Marktstart P3: Einträge „Aus dem Dachverband“ der passenden Art (KT Frauen, GT Jugend, KGT junge Frauen; AT keine) */}
        <DachverbandAbschnitt variante="organisation" sprache={sprache} kuerzel={org} />
      </div>

      {eigenerKontakt ? (
        <section aria-labelledby={`${org}-kontakt`} className={s.tint}>
          <div className={cn(SPIEGEL, 'items-start py-abschnitt md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:max-lg:gap-x-10')}>
            <h2 id={`${org}-kontakt`} className="text-display-2 font-bold text-balance">
              {t('contact.title')}
            </h2>
            <dl className="flex flex-col border-b-2 border-tinte md:row-span-2">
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
            </dl>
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
        </section>
      ) : null}

      <section aria-labelledby={`${org}-orgs`} className="bg-papier">
        <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-8 px-4 py-abschnitt-klein md:px-8">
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
                  flach
                />
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
