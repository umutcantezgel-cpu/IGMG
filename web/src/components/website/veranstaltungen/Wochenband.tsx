import '@/app/gestaltung/woche.css';
import { getTranslations } from 'next-intl/server';
import { cacheLife } from 'next/cache';
import type { CSSProperties } from 'react';
import { Gitter } from '@/components/website/ornament/Gitter';
import { textMitSprache } from '@/components/website/Text';
import { Link } from '@/i18n/link';
import { minutenAus } from '@/lib/gebetszeiten/bogen';
import { datumLang, uhrzeitNackt, zeitspanne } from '@/lib/i18n/format';
import type { Sprache } from '@/lib/i18n/inhalt';
import { stern } from '@/lib/ornament/stern';
import { cn } from '@/lib/utils';
import { ladeGebetszeitenAbHeute } from '@/server/queries/gebetszeiten';
import { mitStrich } from '@/components/website/umbruch';
import { type Kategorie, kategorienVon } from './gruppen';
import { type WochenQuelle, type WochenTag, wochenband } from './wochenband';
import { lichtabschnitte, spurenVon, wochenachse } from './wochenachse';

const LOCALE: Record<Sprache, string> = { de: 'de-DE', tr: 'tr-TR', en: 'en-GB' };
/** So lange steht ein Termin ohne Ende auf der Achse; sein Feld läuft unten offen aus */
const OHNE_ENDE = 60;
/** Anteil der Breite: ein freier Tag ist schmaler, einer mit gleichzeitigen Terminen breiter */
const BREITE = { frei: 0.6, einer: 1, zwei: 1.75 };

/** Feld eines Termins in der Farbe der Organisation (weiße Schrift ≥ 5:1) */
const GLASUR = { at: 'bg-org-at-text', kt: 'bg-org-kt', gt: 'bg-org-gt-text', kgt: 'bg-org-kgt' } as const;

type Quelle = WochenQuelle & { organisation?: keyof typeof GLASUR | null; kategorie?: Kategorie };

/** Kalendertag (JJJJ-MM-TT) als Mittag UTC: für Wochentag und Tageszahl unabhängig von der Zeitzone des Servers. */
function mittag(datum: string): Date {
  return new Date(`${datum}T12:00:00Z`);
}

/**
 * Die sieben Tage gecacht (stündlich, wie `heuteBerlin`): `TZDate` ruft intern `new Date()` auf – beim Vorrendern
 * statischer Seiten ist das nur in einem Cache erlaubt (Cache Components).
 */
async function wocheGecacht(liste: readonly WochenQuelle[], heute: string): Promise<WochenTag[]> {
  'use cache';
  cacheLife('hours');
  return wochenband(liste, heute);
}

/** Lage eines Termins auf der Achse, dazu seine Uhrzeiten als Text */
function lageVon(termin: WochenTag['termine'][number], quelle: Quelle | undefined) {
  const beginn = new Date(termin.beginn);
  const dauer = quelle?.ende ? Date.parse(quelle.ende) - Date.parse(quelle.beginn) : null;
  const von = minutenAus(uhrzeitNackt(beginn, 'de'));
  return {
    termin,
    organisation: quelle?.organisation ?? 'at',
    fuer: quelle?.kategorie
      ? kategorienVon({ kategorie: quelle.kategorie, organisation: quelle.organisation ?? null }).join(' ')
      : undefined,
    beginn,
    ende: dauer === null ? null : new Date(beginn.getTime() + dauer),
    offen: dauer === null,
    von,
    bis: Math.min(1440, von + (dauer === null ? OHNE_ENDE : Math.max(15, dauer / 60000))),
  };
}

/** Fransen an den Schmalseiten */
function Fransen({ className }: { className: string }) {
  return (
    <span
      aria-hidden
      className={cn('absolute inset-y-2 w-3 md:w-6', className)}
      style={{ background: 'repeating-linear-gradient(to bottom, var(--color-gold) 0 3px, transparent 3px 8px)' }}
    />
  );
}

/** Borte: eine Reihe Achtsterne in Gold, je Seite eigene Fläche, damit die Reihe ganz bleibt */
function Borte({ className }: { className: string }) {
  return (
    <div aria-hidden className={className}>
      <Gitter art="acht" groesse={32} winkel={67.5} strich={1.4} className="block size-full text-gold opacity-80" />
    </div>
  );
}

/** Öllampe in der Nische: Sie brennt an Tagen, an denen etwas stattfindet; `fuer` nennt die Filter, unter denen das gilt */
function Nischenlampe({ termine }: { termine: readonly { fuer?: string }[] }) {
  const an = termine.length > 0;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 48 88"
      data-fuer={an ? termine.map((x) => x.fuer).join(' ') : undefined}
      className={cn('woche-lampe', an && 'woche-lampe-an')}
    >
      {an ? <circle cx="24" cy="66" r="22" className="woche-lampe-schein fill-lampe" fillOpacity="0.6" /> : null}
      <path d="M24 0V28M24 28 12 45M24 28 36 45" fill="none" strokeWidth="1.6" className="stroke-gold-tief" />
      <path d="M10 44H38L32 56C43 61 43 74 30 80H18C5 74 5 61 16 56Z" className={an ? 'woche-lampe-glas' : 'fill-gold-tief'} />
      <path d="M18 80H30L34 86H14Z" className={an ? 'woche-lampe-glas' : 'fill-gold-tief'} />
      {an ? <path d={stern(8, 7.5, 5.6)} transform="translate(24 67)" className="woche-lampe-schein fill-lampe" /> : null}
    </svg>
  );
}

/**
 * Wochenteppich (Veranstaltungsseite und Startseite; ADR 0055, Muster 18): ein Reihenteppich mit sieben Nischen, eine je Tag ab
 * heute. Hinter allen steht derselbe Himmel in den Farben der Gebetszeiten (Zeiten des ersten Tages; bis zum siebten sind es
 * wenige Minuten), oben der früheste, unten der späteste Termin der Woche (`wochenachse`). Jedes Feld liegt genau dort, wo der
 * Termin stattfindet, und ist so hoch, wie er dauert; gleichzeitige Termine stehen nebeneinander (`spurenVon`), was dann noch
 * fehlt, zählt „+n“ (Bildschirmleser hören alle). In den Nischen mit Terminen brennt die Lampe.
 *
 * Auf der Veranstaltungsseite greift der Filter in den Teppich (`.woche-wahl`, `data-fuer`): Was nicht dazugehört, zieht sich auf einen
 * schmalen Streifen seiner Farbe zurück, und an Tagen ohne Treffer geht die Lampe aus.
 *
 * Unter 80rem ist die Woche eine Liste: Uhrzeit groß, Titel, darunter ein Strich, der die Lage im Tag maßstäblich zeigt. Am Telefon
 * steht davor derselbe Teppich klein (`Wochenbild`): sieben Nischen, die Uhrzeit im Feld; die Liste nennt dann nur Tage mit Termin.
 * Mit `nurBild` hören sie nur Bildschirmleser, denn darunter folgt ein Register mit denselben Terminen; bei großer Schrift
 * (`gross`) ist es umgekehrt: Liste statt Bild. Statisch und
 * ohne Bewegung, reines HTML ohne JavaScript. „Heute“ kommt aus dem stündlich erneuerten Datum (`heuteBerlin`), die Termine aus
 * `ladeVeranstaltungen`. Himmel und Achsen sind Bild (`aria-hidden`); Bildschirmleser hören je Tag das Datum und die Termine
 * bzw. „kein Termin“. Maße in `gestaltung/woche.css`.
 */
export async function Wochenband({
  liste,
  heute,
  sprache,
  stufe = 2,
  nurBild = false,
}: {
  liste: readonly Quelle[];
  heute: string;
  sprache: Sprache;
  /** Überschriftenebene: 3 unter einem eigenen Abschnittskopf (Startseite) */
  stufe?: 2 | 3;
  /** Telefon: nur das Bild, weil ein Register mit denselben Terminen folgt */
  nurBild?: boolean;
}) {
  const H = `h${stufe}` as const;
  const [t, tl, te, fenster] = await Promise.all([
    getTranslations('wochenband'),
    getTranslations('leiste'),
    getTranslations('terminliste'),
    ladeGebetszeitenAbHeute(),
  ]);
  const quelle = new Map(liste.map((v) => [v.id, v]));
  const woche = (await wocheGecacht(liste, heute)).map((tag) => ({
    datum: tag.datum,
    termine: tag.termine.map((termin) => lageVon(termin, quelle.get(termin.id))),
  }));
  const achse = wochenachse(woche.flatMap((tag) => tag.termine.filter((x) => !x.termin.ganztaegig)));
  const stunden = (achse.bis - achse.von) / 60;
  /** Höhe einer Stunde in rem: kurze Wochen großzügig, lange dichter */
  const stunde = Math.round((Math.min(stunden * 4.25, 33 + Math.max(0, stunden - 8) * 1.5) / stunden) * 100) / 100;
  const ort = (minute: number) => Math.round(((minute - achse.von) / 60) * 1000) / 1000;
  const anteil = (minute: number) => `${Math.round(((minute - achse.von) / (achse.bis - achse.von)) * 10000) / 100}%`;

  const tage = woche.map((tag) => {
    const lagen = tag.termine.map((x) => (x.termin.ganztaegig ? { ...x, offen: false, ...achse } : x));
    const spuren = spurenVon(lagen);
    return { datum: tag.datum, termine: lagen.map((x, i) => ({ ...x, ...spuren[i]! })) };
  });
  const spalten = tage
    .map(({ termine }) => (!termine.length ? BREITE.frei : termine.some((x) => x.spuren > 1) ? BREITE.zwei : BREITE.einer))
    .map((fr) => `minmax(0, ${fr}fr)`)
    .join(' ');
  // Telefon: Tage mit Termin sind breit genug für die Uhrzeit, freie rücken zusammen; heute hat immer Platz für sein Wort
  const spaltenBild = tage
    .map(({ termine }, i) => (termine.some((x) => x.spuren > 1) ? 1.9 : termine.length || !i ? 1.25 : 0.75))
    .map((fr) => `minmax(0, ${fr}fr)`)
    .join(' ');
  const zeiten = fenster.tage.find((d) => d.datum === tage[0]!.datum);
  const himmel = zeiten ? lichtabschnitte(zeiten, achse) : [{ licht: 'ogle' as const, ...achse }];
  const skala = Array.from({ length: stunden + 1 }, (_, i) => achse.von / 60 + i);

  const titel = tage.flatMap((tag) => tag.termine.map((x) => textMitSprache(x.termin.titel, sprache)));

  const locale = LOCALE[sprache];
  const wochentag = new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' });
  const wochentagKurz = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' });
  const tagZahl = new Intl.DateTimeFormat(locale, { day: 'numeric', timeZone: 'UTC' });
  const spanne = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', timeZone: 'UTC' });
  const zeitraum = spanne.formatRange(mittag(tage[0]!.datum), mittag(tage[tage.length - 1]!.datum));

  return (
    <section aria-labelledby="wochenband-titel" className="woche relative">
      <Fransen className="right-full" />
      <Fransen className="left-full" />
      <div className="woche-grund relative overflow-clip rounded-sm px-2 text-weiss md:px-8">
        <Borte className="-mx-2 h-8 md:-mx-8" />
        <Borte className="absolute inset-y-8 left-0 w-8 max-md:hidden" />
        <Borte className="absolute inset-y-8 right-0 w-8 max-md:hidden" />
        <div className="flex flex-wrap items-baseline justify-between gap-x-8 px-2 pt-3 pb-3 md:gap-y-1 md:px-6 md:pt-7 md:pb-6">
          <H
            id="wochenband-titel"
            className={cn('font-bold text-balance max-md:text-24', stufe === 2 ? 'md:text-display-2' : 'md:text-36 md:leading-tight')}
          >
            {t('kennung')}
          </H>
          <p className="zeit text-20 md:text-24 gross:text-18 gross:whitespace-normal">{zeitraum}</p>
          {/* Fehlt allen Titeln die Übersetzung, steht das einmal hier statt an jedem Feld (K-02) */}
          {sprache !== 'de' && titel.length && titel.every((x) => x.lang === 'de') ? (
            <p className="basis-full text-16">{te('namenDeutsch')}</p>
          ) : null}
        </div>
        <div
          aria-hidden
          className={cn('wochenbild', !nurBild && 'max-md:mb-3')}
          style={{ '--stunde': `${Math.max(1.375, 11 / stunden)}rem`, '--stunden': stunden, '--spalten': spaltenBild } as CSSProperties}
        >
          <div className="wochenbild-himmel">
            {himmel.map((a) => (
              <span
                key={a.von}
                data-licht={a.licht}
                className="wochenbild-licht"
                style={{ '--ab': ort(a.von), '--dauer': ort(a.bis) - ort(a.von) } as CSSProperties}
              />
            ))}
          </div>
          {tage.map((tag, i) => (
            <div key={tag.datum} className="wochenbild-tag">
              <span data-taglicht={i ? undefined : true} className={cn('wochenbild-datum', !i && 'woche-heute')}>
                {i ? null : <b className="text-16">{t('heute')}</b>}
                <span className="text-16">{wochentagKurz.format(mittag(tag.datum)).replace('.', '')}</span>
                <span className={cn('zeit leading-7', tag.termine.length || !i ? 'text-24' : 'text-20')}>
                  {tagZahl.format(mittag(tag.datum))}
                </span>
              </span>
              <div className="wochenbild-nische">
                <Nischenlampe termine={tag.termine} />
                {/* Ohne Tastatur und Vorlesen: Beides führt die Liste. Wer die Nische antippt, landet beim Termin */}
                <div>
                  {tag.termine.map((x) =>
                    x.spur === null ? null : (
                      <Link
                        key={`${x.termin.id}-${x.termin.beginn}`}
                        href={{ pathname: '/veranstaltungen/[slug]', params: { slug: x.termin.slug } }}
                        tabIndex={-1}
                        data-morph-karte={`v-${x.termin.slug}`}
                        data-fuer={x.fuer}
                        className="wochenbild-feld zeit text-weiss no-underline hover:text-weiss"
                        style={
                          {
                            '--ab': ort(x.von),
                            '--dauer': ort(x.bis) - ort(x.von),
                            '--spur': x.spur,
                            '--spuren': x.spuren,
                          } as CSSProperties
                        }
                      >
                        <span
                          data-morph="feld"
                          data-offen={x.offen || undefined}
                          className={cn('wochenbild-farbe', GLASUR[x.organisation])}
                        />
                        {x.termin.ganztaegig ? null : (
                          <span data-morph="zeit" className="wochenbild-zeit">
                            {uhrzeitNackt(x.beginn, sprache)}
                          </span>
                        )}
                      </Link>
                    ),
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
        <div
          className={cn('woche-feld relative', nurBild && 'min-[19rem]:max-md:not-focus-within:sr-only')}
          style={{ '--stunde': `${stunde}rem`, '--stunden': stunden, '--spalten': spalten } as CSSProperties}
        >
          {/* Links die Stunden, rechts die Gebetszeiten; dazwischen der Himmel der Woche */}
          <div aria-hidden className="woche-stunden">
            {skala.map((h, i) => (
              <span key={h} className="woche-marke zeit" style={{ '--ab': i } as CSSProperties}>
                {h}
              </span>
            ))}
          </div>
          <div aria-hidden className="woche-himmel">
            {himmel.map((a, i) => (
              <span
                key={a.von}
                data-licht={a.licht}
                className="woche-licht"
                style={{ '--ab': ort(a.von), '--dauer': ort(a.bis) - ort(a.von), ...(i ? {} : { '--weich': '0rem' }) } as CSSProperties}
              />
            ))}
            {himmel.slice(1).map((a) => (
              <span key={a.von} className="woche-linie" style={{ '--ab': ort(a.von) } as CSSProperties} />
            ))}
          </div>
          <ol className="woche-tage">
            {tage.map((tag, i) => {
              const istHeute = i === 0;
              const rest = tag.termine.filter((x) => x.spur === null).length;
              return (
                <li
                  key={tag.datum}
                  aria-current={istHeute ? 'date' : undefined}
                  className={cn('woche-tag', tag.termine.length === 0 && 'max-md:sr-only')}
                >
                  <span className="sr-only">{datumLang(mittag(tag.datum), sprache)}</span>
                  <span aria-hidden data-taglicht={istHeute || undefined} className={cn('woche-datum', istHeute && 'woche-heute')}>
                    <span className="zeit text-36 leading-none">{tagZahl.format(mittag(tag.datum))}</span>
                    <span className={cn('text-16 leading-snug', istHeute && 'font-bold')}>
                      {istHeute ? (
                        t('heute')
                      ) : (
                        <>
                          <span className="woche-knapp">{wochentagKurz.format(mittag(tag.datum))}</span>
                          <span className="woche-lang">{wochentag.format(mittag(tag.datum))}</span>
                        </>
                      )}
                    </span>
                  </span>
                  <div className="woche-nische">
                    <Nischenlampe termine={tag.termine} />
                    {tag.termine.length ? (
                      <ul className="woche-termine">
                        {tag.termine.map((x) => {
                          const titel = textMitSprache(x.termin.titel, sprache);
                          const ab = uhrzeitNackt(x.beginn, sprache);
                          const bis = x.ende ? `–${uhrzeitNackt(x.ende, sprache)}` : '';
                          const zeit = x.termin.ganztaegig ? t('ganztaegig') : zeitspanne(x.beginn, x.ende, sprache);
                          const schluessel = `${x.termin.id}-${x.termin.beginn}`;
                          if (x.spur === null)
                            return (
                              <li key={schluessel} className="sr-only">
                                {zeit} <span lang={titel.lang}>{titel.text}</span>
                              </li>
                            );
                          const hoehe = ((x.bis - x.von) / 60) * stunde;
                          return (
                            <li
                              key={schluessel}
                              data-morph-karte={`v-${x.termin.slug}`}
                              data-fuer={x.fuer}
                              className="woche-termin"
                              style={
                                {
                                  '--ab': ort(x.von),
                                  '--dauer': ort(x.bis) - ort(x.von),
                                  '--spur': x.spur,
                                  '--spuren': x.spuren,
                                  '--zeilen': Math.max(1, Math.floor((hoehe - 2.5) / 1.4)),
                                } as CSSProperties
                              }
                            >
                              <Link
                                href={{ pathname: '/veranstaltungen/[slug]', params: { slug: x.termin.slug } }}
                                data-morph="feld"
                                data-kurz={hoehe < 3.8 || undefined}
                                data-offen={x.offen || undefined}
                                className={cn(
                                  'woche-block group/feld text-weiss no-underline outline-offset-2 outline-weiss hover:text-weiss',
                                  GLASUR[x.organisation],
                                )}
                              >
                                <span className="woche-zeit zeit">
                                  {x.termin.ganztaegig ? (
                                    zeit
                                  ) : (
                                    <time dateTime={x.termin.beginn}>
                                      <span data-morph="zeit" className="inline-block">
                                        {ab}
                                      </span>
                                      {bis}
                                      {/* „Uhr“ nur gesprochen: Im Feld zählt jedes Zeichen */}
                                      <span className="sr-only">{zeit.slice(ab.length + bis.length)}</span>
                                    </time>
                                  )}
                                </span>
                                <span lang={titel.lang} className="woche-titel decoration-2 underline-offset-4 group-hover/feld:underline">
                                  {mitStrich(titel.text)}
                                </span>
                                {x.termin.ganztaegig ? null : (
                                  <span aria-hidden className="woche-strich">
                                    <span style={{ left: anteil(x.von), right: `calc(100% - ${anteil(x.bis)})` }} />
                                  </span>
                                )}
                              </Link>
                            </li>
                          );
                        })}
                        {rest > 0 ? (
                          <li aria-hidden className="woche-mehr zeit">
                            {t('mehr', { anzahl: rest })}
                          </li>
                        ) : null}
                      </ul>
                    ) : (
                      <span className="sr-only">{t('keinTermin')}</span>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
          <div aria-hidden className="woche-gebete">
            {himmel.slice(1).map((a) => (
              <span key={a.von} className="woche-marke" style={{ '--ab': ort(a.von) } as CSSProperties}>
                {tl(a.licht)}
              </span>
            ))}
          </div>
          {/* Telefon: Maßstab der Striche */}
          <div aria-hidden className="woche-skala zeit">
            <div>
              {skala
                .filter((h) => (h - skala[0]!) % (stunden > 9 ? 3 : 2) === 0)
                .map((h) => (
                  <span key={h} style={{ left: anteil(h * 60) }}>
                    {h}
                  </span>
                ))}
            </div>
          </div>
        </div>
        <Borte className="-mx-2 mt-4 h-8 md:-mx-8 md:mt-8" />
      </div>
    </section>
  );
}
