import '@/app/gestaltung/jahr.css';
import { ChevronDown } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import { Text } from '@/components/website/Text';
import type { Locale } from '@/i18n/routing';
import { hijriDatum, hijriText } from '@/lib/gebetszeiten/hijri';
import { deckt } from '@/lib/kalender/abgleich';
import { beleuchtet, mondAmAbend, mondstand, mondUmriss } from '@/lib/kalender/mond';
import { hijriMonatText, tagPlus } from '@/lib/kalender/raster';
import { klassen } from '@/lib/klassen';
import { ladeBesondereTage } from '@/server/queries/kalender';
import { MeinTag } from './MeinTag';
import { LOCALE } from './MonatsKalender';

const ARABISCH = new Intl.DateTimeFormat('ar-u-ca-islamic-umalqura-nu-latn', { month: 'long', timeZone: 'UTC' });
const mittag = (datum: string) => new Date(`${datum}T12:00:00Z`);

/** Dunkle Ebenen (Maria) auf der Einheitsscheibe, Norden oben: Lage nach der Mondkarte, vereinfacht. */
const MARIA = [
  [-28, -48, 27, 24],
  [24, -44, 17, 16],
  [40, -14, 22, 17],
  [78, -29, 9, 12],
  [68, 12, 13, 19],
  [50, 26, 9, 9],
  [-62, -12, 26, 38],
  [-60, 40, 11, 11],
  [-24, 34, 20, 14],
  [-6, -76, 38, 6],
] as const;

/** Der Mond von heute Abend: beleuchteter Teil mit den Ebenen, dahinter die dunkle Scheibe */
function Mond({ phase }: { phase: number }) {
  return (
    <svg aria-hidden="true" viewBox="-112 -112 224 224" className="mond-schein block aspect-square w-full">
      <defs>
        <filter id="mond-weich" x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="3" seed="7" result="rauschen" />
          <feDisplacementMap in="SourceGraphic" in2="rauschen" scale="16" />
          <feGaussianBlur stdDeviation="2.2" />
        </filter>
        <filter id="mond-rand" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="1.6" />
        </filter>
        <radialGradient id="mond-licht" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0.6" stopColor="var(--color-lampe)" />
          <stop offset="1" stopColor="var(--color-gold)" />
        </radialGradient>
        <clipPath id="mond-scheibe">
          <circle r="100" />
        </clipPath>
        <mask id="mond-phase">
          <path id="mond-form" data-phase={phase} d={mondUmriss(phase, 0, 0, 100)} fill="#fff" filter="url(#mond-rand)" />
        </mask>
      </defs>
      <circle r="100" className="fill-licht-text/10" />
      <g mask="url(#mond-phase)" clipPath="url(#mond-scheibe)">
        <circle r="100" fill="url(#mond-licht)" />
        <g filter="url(#mond-weich)" className="fill-gold-tief/45">
          {MARIA.map(([x, y, rx, ry]) => (
            <ellipse key={`${x}${y}`} cx={x} cy={y} rx={rx} ry={ry} />
          ))}
        </g>
        {/* Tycho mit Strahlen */}
        <g className="fill-weiss/60 stroke-weiss/30" strokeWidth="1.4">
          <circle cx="-11" cy="70" r="3.4" />
          <path d="M-11 70L-46 22M-11 70L22 8M-11 70L38 78M-11 70L-58 66M-11 70L-20 24" />
        </g>
      </g>
    </svg>
  );
}

/**
 * Mondjahr (ADR 0055): zwölf Hidschri-Monate ab dem laufenden, jeder Tag als Mond in seiner Phase – ein Monat ist ein
 * Umlauf. Die Phasen sind gerechnet (`lib/kalender/mond`), die Monatsanfänge kommen aus demselben Kalender wie die ganze
 * Seite. Offen steht der laufende Monat, die übrigen elf klappen auf (Welle 21, B4). Die Monde sind Bild; Name, Zeitraum und besondere Tage jedes Monats stehen als Text daneben.
 */
export async function Mondjahr({ heute }: { heute: string }) {
  const sprache = (await getLocale()) as Locale;
  const locale = LOCALE[sprache];
  const t = await getTranslations('kalender');
  const monate: string[][] = [];
  for (let d = tagPlus(heute, 1 - hijriDatum(heute).tag); ; d = tagPlus(d, 1)) {
    if (hijriDatum(d).tag === 1) {
      if (monate.length === 12) break;
      monate.push([]);
    }
    monate.at(-1)!.push(d);
  }
  const tage = await ladeBesondereTage(monate[0]![0]!, monate[11]!.at(-1)!);
  const phase = mondAmAbend(heute);
  const prozent = Math.round(beleuchtet(phase) * 100);
  const kurz = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' });
  /** Ein Mondmonat: Name und Zeitraum, daneben jeder Tag in seiner Phase (am Telefon sechs Monde in einer Reihe) */
  const monatszeile = (m: string[], nr: number) => {
    const besondere = tage.filter((b) => m.includes(b.datum));
    const ramadan = hijriDatum(m[0]!).monat === 9;
    const monde = m.map((d, i) => ({ d, i, p: mondAmAbend(d), gold: tage.some((b) => deckt(b, d)) }));
    return (
      <div
        className={klassen(
          'mondmonat grid items-center gap-x-8 gap-y-2 border-licht-text/30 max-md:grid-rows-[auto_1fr] max-md:items-start max-md:gap-y-4 max-md:border-t-4 max-md:p-4 md:border-t md:py-4 lg:grid-cols-[minmax(0,4fr)_minmax(0,11fr)]',
          ramadan ? 'bg-licht-text/14 md:-mx-8 md:bg-licht-text/10 md:px-8' : 'max-md:bg-licht-text/6',
        )}
      >
        <h3 className="flex flex-wrap items-baseline justify-between gap-x-4">
          <span className="font-display text-24 leading-tight font-bold">{hijriMonatText(m[0]!, locale).replace(/\s+\d.*$/, '')}</span>
          <span lang="ar" dir="rtl" className="font-kufi text-24 leading-tight text-gold">
            {ARABISCH.format(mittag(m[0]!))}
          </span>
          <span className="basis-full zeit text-16">
            {kurz.format(mittag(m[0]!))} – {kurz.format(mittag(m.at(-1)!))}
          </span>
        </h3>
        <div className="flex flex-col gap-3 md:gap-1.5">
          <div aria-hidden="true" className="flex flex-col gap-1 md:hidden">
            {[0, 60, 120, 180, 240].map((x) => (
              <svg key={x} viewBox={`${x} 0 60 11`} className="block w-full">
                <use href={`#mondreihe-${nr}`} />
              </svg>
            ))}
          </div>
          <svg aria-hidden="true" viewBox="0 0 300 11" className="block w-full overflow-visible max-md:hidden">
            <g id={`mondreihe-${nr}`}>
              <path d={m.map((_, i) => `M${i * 10 + 1} 5.5a4 4 0 1 0 8 0a4 4 0 1 0-8 0`).join('')} className="fill-licht-text/12" />
              {[false, true].map((gold) => (
                <path
                  key={String(gold)}
                  d={monde
                    .filter((x) => x.gold === gold)
                    .map((x) => mondUmriss(x.p, x.i * 10 + 5, 5.5, 4))
                    .join('')}
                  className={gold ? 'fill-gold' : 'fill-lampe'}
                />
              ))}
              {monde.map(({ d, i, gold }) =>
                d === heute || gold ? (
                  <circle
                    key={d}
                    data-nur-heute={d === heute && !gold ? '' : undefined}
                    cx={i * 10 + 5}
                    cy={5.5}
                    r={4.9}
                    fill="none"
                    strokeWidth={d === heute ? 0.9 : 0.4}
                    className={d === heute ? 'stroke-weiss' : 'stroke-gold'}
                  />
                ) : null,
              )}
            </g>
          </svg>
          {besondere.length ? (
            <ul className="flex flex-col gap-x-6 gap-y-1 text-18 md:flex-row md:flex-wrap md:text-16">
              {besondere.map((b) => (
                <li key={b.id}>
                  <strong className="zeit text-gold">{hijriDatum(b.datum).tag}.</strong>{' '}
                  {b.schluessel ? t(`tage.${b.schluessel}`) : <Text feld={b.titel} sprache={sprache} />}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    );
  };
  return (
    <section aria-labelledby="mondjahr" data-licht="yatsi" className="relative isolate overflow-clip bg-licht-1 text-licht-text">
      <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-8 px-4 py-abschnitt max-md:pt-0 md:gap-20 md:px-8">
        <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-x-16 gap-y-6 md:gap-y-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          {/* Am Telefon geht der Mond groß hinter dem oberen Rand auf */}
          <div className="mx-auto w-full max-md:-mx-8 max-md:-mt-[42vw] max-md:w-[108vw] max-md:self-start max-md:justify-self-center md:max-w-80 lg:max-w-none lg:pe-8">
            <Mond phase={phase} />
          </div>
          <div className="flex flex-col gap-4 md:gap-6">
            <h2 id="mondjahr" className="text-display-1 font-bold text-balance">
              {t('mond.titel')}
            </h2>
            <p className="max-w-text text-18 leading-einleitung text-pretty md:text-20">{t('mond.text')}</p>
            <MeinTag
              locale={locale}
              heute={heute}
              texte={{
                ...(Object.fromEntries(
                  (['frage', 'text', 'datum', 'wieder', 'laden', 'zurueck', 'rechnung'] as const).map((s) => [s, t(`mond.eigen.${s}`)]),
                ) as Record<'frage' | 'text' | 'datum' | 'wieder' | 'laden' | 'zurueck' | 'rechnung', string>),
                seitdem: t('mond.eigen.seitdem', { sonne: '{sonne}', mond: '{mond}' }),
                licht: t('mond.licht', { prozent: '{prozent}' }),
                stand: { voll: t('mond.voll'), neu: t('mond.neu'), zunehmend: t('mond.zunehmend'), abnehmend: t('mond.abnehmend') },
              }}
            >
              <div data-nur-heute>
                <p className="text-18">{t('mond.heute')}</p>
                <p className="font-display text-30 leading-tight font-bold text-gold md:text-48">{hijriText(heute, locale)}</p>
                <p className="pt-2 zeit text-20">
                  {t('mond.licht', { prozent })} · {t(`mond.${mondstand(phase)}`)}
                </p>
              </div>
            </MeinTag>
          </div>
        </div>
        <div className="flex flex-col gap-4 md:gap-0">
          <div className="md:border-b md:border-licht-text/30">{monatszeile(monate[0]!, 0)}</div>
          {/* Die übrigen elf Monate, zugeklappt; am Telefon ein Monat je Blatt zum Wischen */}
          <details className="group">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 text-20 font-bold outline-licht-text md:text-24 [&::-webkit-details-marker]:hidden">
              {t('mond.alle')}
              <ChevronDown
                aria-hidden
                className="size-7 shrink-0 text-gold group-open:rotate-180 motion-safe:transition motion-safe:duration-(--dauer-wechsel) motion-safe:ease-eintritt"
              />
            </summary>
            <ol
              tabIndex={0}
              aria-labelledby="mondjahr"
              className="wischreihe gap-3 outline-licht-text [--wischbreite:76vw] md:flex md:flex-col md:gap-0 md:border-b md:border-licht-text/30"
            >
              {monate.slice(1).map((m, i) => (
                <li key={m[0]}>{monatszeile(m, i + 1)}</li>
              ))}
            </ol>
          </details>
        </div>
        <p className="max-w-text text-16">{t('mond.hinweis')}</p>
      </div>
    </section>
  );
}
