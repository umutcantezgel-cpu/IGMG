import { getTranslations } from 'next-intl/server';
import { cacheLife } from 'next/cache';
import type { CSSProperties } from 'react';
import { Achtstern } from '@/components/website/Icons';
import { Gitter } from '@/components/website/ornament/Gitter';
import { textMitSprache } from '@/components/website/Text';
import { Link } from '@/i18n/link';
import { minutenAus } from '@/lib/gebetszeiten/bogen';
import { GEBETE, type Gebet, type Tageszeiten } from '@/lib/gebetszeiten/typen';
import { datumLang, uhrzeitNackt, zeitspanne } from '@/lib/i18n/format';
import type { Sprache } from '@/lib/i18n/inhalt';
import { cn } from '@/lib/utils';
import { ladeGebetszeitenFenster } from '@/server/queries/gebetszeiten';
import { mitStrich } from '@/components/website/umbruch';
import { type WochenQuelle, type WochenTag, wochenband } from './wochenband';

const LOCALE: Record<Sprache, string> = { de: 'de-DE', tr: 'tr-TR', en: 'en-GB' };
/** Je Tag sichtbar höchstens so viele Termine; der Rest steht als „+n“ (Bildschirmleser hören alle). */
const SICHTBAR = 3;
/** Achse des Teppichs: 5 bis 24 Uhr */
const VON = 5 * 60;
const BIS = 24 * 60;
const STUNDEN = [6, 9, 12, 15, 18, 21];

/** Feld eines Termins in der Farbe der Organisation (weiße Schrift ≥ 5:1) */
const GLASUR = { at: 'bg-org-at-text', kt: 'bg-org-kt', gt: 'bg-org-gt-text', kgt: 'bg-org-kgt' } as const;

type Quelle = WochenQuelle & { organisation?: keyof typeof GLASUR | null };

/** Kalendertag (JJJJ-MM-TT) als Mittag UTC: für Wochentag und Tageszahl unabhängig von der Zeitzone des Servers. */
function mittag(datum: string): Date {
  return new Date(`${datum}T12:00:00Z`);
}

/** Ort einer Minute auf der Achse in Prozent */
const ort = (minute: number) => Math.round((Math.min(Math.max(minute - VON, 0), BIS - VON) / (BIS - VON)) * 10000) / 100;

/** Abschnitte des Tages auf der Achse: vor İmsak Nacht, danach je Gebet bis zum nächsten. */
function abschnitte(zeiten: Tageszeiten | undefined): { licht: Gebet; von: number; breite: number }[] {
  if (!zeiten) return [{ licht: 'ogle', von: 0, breite: 100 }];
  const beginn = minutenAus(zeiten.imsak);
  const marken = GEBETE.map((g) => {
    const m = minutenAus(zeiten[g]);
    return { licht: g, m: m < beginn ? m + 1440 : m };
  });
  return [{ licht: 'yatsi' as Gebet, m: 0 }, ...marken]
    .map(({ licht, m }, i, alle) => ({ licht, von: ort(m), bis: ort(alle[i + 1]?.m ?? BIS) }))
    .filter((a) => a.bis > a.von)
    .map(({ licht, von, bis }) => ({ licht, von, breite: Math.round((bis - von) * 100) / 100 }));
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

/** Goldfaden: feine Schussfäden über die Dauer eines Termins */
const GEWEBE =
  'repeating-linear-gradient(to right, var(--color-gold) 0 5px, color-mix(in oklab, var(--color-gold), var(--color-koralle) 45%) 5px 6px)';

/** Endet ein Termin rechts dieser Marke (Prozent der Achse), steht sein Schild links vom goldenen Feld – rechts fehlt der Platz. */
const SCHILD_LINKS_AB = 62;

/**
 * Wochenteppich (Veranstaltungsseite und Startseite; ADR 0055, Muster 18): ein Himmel über die ganze Woche, von 5 bis 24 Uhr in den
 * Farben der Gebetszeiten (Zeiten des ersten Tages; bis zum siebten sind es wenige Minuten), darüber sieben Reihen, eine je
 * Tag ab heute. Ab lg liegt jeder Termin als goldenes Feld genau dort, wo er stattfindet, und so breit, wie er dauert; das
 * Schild daneben nennt Zeit und Titel. Darunter ist die Woche eine Liste: Schild über die ganze Breite, die Lage im Tag
 * zeigt der goldene Faden darunter. Statisch und ohne Bewegung, reines HTML ohne JavaScript. „Heute“ kommt aus dem
 * stündlich erneuerten Datum (`heuteBerlin`), die Termine aus `ladeVeranstaltungen`. Himmel und Achse sind Bild
 * (`aria-hidden`); Bildschirmleser hören je Tag das Datum und die Termine bzw. „kein Termin“.
 */
export async function Wochenband({
  liste,
  heute,
  sprache,
  stufe = 2,
}: {
  liste: readonly Quelle[];
  heute: string;
  sprache: Sprache;
  /** Überschriftenebene: 3 unter einem eigenen Abschnittskopf (Startseite) */
  stufe?: 2 | 3;
}) {
  const H = `h${stufe}` as const;
  const [t, tl, fenster] = await Promise.all([getTranslations('wochenband'), getTranslations('leiste'), ladeGebetszeitenFenster()]);
  const tage = await wocheGecacht(liste, heute);
  const quelle = new Map(liste.map((v) => [v.id, v]));
  const himmel = abschnitte(fenster.tage.find((d) => d.datum === tage[0].datum));
  const locale = LOCALE[sprache];
  const wochentag = new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' });
  const wochentagKurz = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' });
  const tagZahl = new Intl.DateTimeFormat(locale, { day: 'numeric', timeZone: 'UTC' });
  const spanne = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', timeZone: 'UTC' });
  const zeitraum = spanne.formatRange(mittag(tage[0].datum), mittag(tage[tage.length - 1].datum));
  return (
    <section aria-labelledby="wochenband-titel" className="relative [--tag:--spacing(14)] md:[--tag:--spacing(52)]">
      <Fransen className="right-full" />
      <Fransen className="left-full" />
      <div className="relative overflow-clip rounded-sm bg-koralle px-2 text-weiss md:px-8">
        <Borte className="-mx-2 h-8 md:-mx-8" />
        <Borte className="absolute inset-y-8 left-0 w-8 max-md:hidden" />
        <Borte className="absolute inset-y-8 right-0 w-8 max-md:hidden" />
        <div className="px-2 pt-4 pb-3 md:px-6 md:pt-8 md:pb-4">
          <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1">
            <H
              id="wochenband-titel"
              className={cn('font-bold text-balance', stufe === 2 ? 'text-display-2' : 'text-30 leading-tight md:text-36')}
            >
              {t('kennung')}
            </H>
            <p className="zeit text-20 md:text-24">{zeitraum}</p>
          </div>
          <div aria-hidden className="mt-6 pl-(--tag) max-xl:hidden">
            <div className="relative h-6 text-16">
              {/* Der Rest der Nacht am linken Rand trägt keinen Namen: Isha hat dort nicht begonnen */}
              {himmel
                .filter((a) => a.von > 0 && a.breite >= 6)
                .map((a) => (
                  <span
                    key={`${a.licht}-${a.von}`}
                    className="absolute border-l-2 border-gold pl-2 leading-snug whitespace-nowrap"
                    style={{ left: `${a.von}%` }}
                  >
                    {tl(a.licht)}
                  </span>
                ))}
            </div>
          </div>
        </div>
        <div className="relative md:mx-6">
          <div aria-hidden className="absolute inset-y-0 right-0 left-(--tag) overflow-clip">
            {himmel.map((a) => (
              <span
                key={`${a.licht}-${a.von}`}
                data-licht={a.licht}
                className="absolute inset-y-0 buehne-himmel"
                style={{ left: `${a.von}%`, width: `calc(${a.breite}% + 1px)` }}
              />
            ))}
          </div>
          <ol className="relative">
            {tage.map((tag, i) => {
              const istHeute = i === 0;
              const mehr = tag.termine.length - SICHTBAR;
              return (
                <li
                  key={tag.datum}
                  aria-current={istHeute ? 'date' : undefined}
                  className="group/tag grid grid-cols-[var(--tag)_minmax(0,1fr)] items-stretch"
                >
                  <span className="sr-only">{datumLang(mittag(tag.datum), sprache)}</span>
                  <span
                    aria-hidden
                    className={cn(
                      'flex flex-col justify-center px-2 py-1.5 md:flex-row md:items-center md:justify-start md:gap-3 md:px-4',
                      istHeute ? 'bg-papier text-tinte' : 'text-weiss',
                    )}
                  >
                    <span className="zeit text-30 leading-none md:w-12 md:text-36">{tagZahl.format(mittag(tag.datum))}</span>
                    <span className="flex flex-wrap items-center gap-x-1 md:contents">
                      <span className={cn('text-16 leading-snug md:text-18', istHeute && 'font-bold')}>
                        {istHeute ? (
                          t('heute')
                        ) : (
                          <>
                            <span className="md:hidden">{wochentagKurz.format(mittag(tag.datum))}</span>
                            <span className="max-md:hidden">{wochentag.format(mittag(tag.datum))}</span>
                          </>
                        )}
                      </span>
                      {tag.termine.length ? (
                        <Achtstern
                          viewBox="3.5 3.5 17 17"
                          className={cn('size-3.5 shrink-0 md:ml-auto md:size-5', istHeute ? 'text-koralle' : 'text-gold')}
                        />
                      ) : null}
                    </span>
                  </span>
                  {/* Die Fuge zwischen den Tagen in der Farbe des Teppichs */}
                  <div className="relative border-koralle group-not-first/tag:border-t-4">
                    {tag.termine.length ? (
                      <ul className="@container flex flex-col gap-1.5 p-1.5 pb-1 lg:gap-2 lg:px-0 lg:py-3">
                        {tag.termine.map((termin, j) => {
                          const titel = textMitSprache(termin.titel, sprache);
                          const v = quelle.get(termin.id);
                          const beginn = new Date(termin.beginn);
                          const dauer = v?.ende ? Date.parse(v.ende) - Date.parse(v.beginn) : null;
                          const ende = dauer !== null ? new Date(beginn.getTime() + dauer) : null;
                          const minute = termin.ganztaegig ? VON : minutenAus(uhrzeitNackt(beginn, 'de'));
                          const links = ort(minute);
                          const bis = termin.ganztaegig ? 100 : ort(minute + (dauer ?? 0) / 60000);
                          const breite = Math.round((bis - links) * 100) / 100;
                          const linksSchild = !termin.ganztaegig && bis > SCHILD_LINKS_AB;
                          const zeit = termin.ganztaegig ? t('ganztaegig') : zeitspanne(beginn, ende, sprache);
                          if (j >= SICHTBAR)
                            return (
                              <li key={`${termin.id}-${termin.beginn}`} className="sr-only">
                                {zeit} <span lang={titel.lang}>{titel.text}</span>
                              </li>
                            );
                          return (
                            <li key={`${termin.id}-${termin.beginn}`} className="relative flex max-lg:pb-3">
                              <Link
                                href={{ pathname: '/veranstaltungen/[slug]', params: { slug: termin.slug } }}
                                className={cn(
                                  'group/feld flex min-w-0 items-stretch text-weiss no-underline outline-tinte hover:text-weiss max-lg:w-full lg:border-2 lg:border-papier',
                                  linksSchild ? 'lg:mr-(--rechts) lg:ml-auto lg:flex-row-reverse' : 'lg:ml-(--links)',
                                )}
                                style={
                                  { '--links': `${links}cqw`, '--rechts': `${100 - bis}cqw`, '--breite': `${breite}cqw` } as CSSProperties
                                }
                              >
                                <span aria-hidden className="w-(--breite) min-w-2 shrink-0 max-lg:hidden" style={{ background: GEWEBE }} />
                                <span
                                  className={cn(
                                    'flex min-w-0 flex-col justify-center px-3 py-2 max-lg:w-full lg:px-4',
                                    GLASUR[v?.organisation ?? 'at'],
                                  )}
                                >
                                  <span className="block zeit text-18 leading-snug md:text-20">
                                    {termin.ganztaegig ? zeit : <time dateTime={termin.beginn}>{zeit}</time>}
                                  </span>
                                  <span
                                    lang={titel.lang}
                                    className="block text-18 leading-snug font-bold decoration-2 underline-offset-4 group-hover/feld:underline"
                                  >
                                    {mitStrich(titel.text)}
                                  </span>
                                </span>
                              </Link>
                              {breite > 0 ? (
                                <span
                                  aria-hidden
                                  className="absolute bottom-0.5 h-2 bg-gold ring-1 ring-tinte lg:hidden"
                                  style={{ left: `${links}%`, width: `${breite}%` }}
                                />
                              ) : null}
                            </li>
                          );
                        })}
                        {mehr > 0 ? (
                          <li aria-hidden className="self-start bg-papier px-3 zeit text-20 text-tinte">
                            {t('mehr', { anzahl: mehr })}
                          </li>
                        ) : null}
                      </ul>
                    ) : (
                      <span className="flex min-h-11 items-center md:min-h-12">
                        <span className="sr-only">{t('keinTermin')}</span>
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
        <div aria-hidden className="pt-2 pb-4 md:px-6 md:pb-6">
          <div className="relative ml-(--tag) h-6">
            {STUNDEN.map((h) => (
              <span
                key={h}
                className={cn('absolute -translate-x-1/2 zeit text-16', h % 6 !== 0 && 'max-md:hidden')}
                style={{ left: `${ort(h * 60)}%` }}
              >
                {h}
              </span>
            ))}
          </div>
        </div>
        <Borte className="-mx-2 h-8 md:-mx-8" />
      </div>
    </section>
  );
}
