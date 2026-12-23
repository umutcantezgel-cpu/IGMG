'use client';

import '@/app/gestaltung/ramadan.css';
import type { CSSProperties, ReactNode } from 'react';
import { Achtstern } from '@/components/website/Icons';
import { minutenAus } from '@/lib/gebetszeiten/bogen';
import { berlinerDatum, uhrzeitBerlin } from '@/lib/gebetszeiten/naechstes';
import { klassen } from '@/lib/klassen';
import { useJetzt } from '@/lib/zeit/useJetzt';
import { useNachRuhe } from '@/lib/zeit/useNachRuhe';

/**
 * Fastenbogen (B-20, Ramadan-Variante des Tagesbogens B-06): ein Halbbogen von Imsak (links) bis Akşam/Iftar (rechts).
 * Der Server zeigt den Bogen des Referenztags ohne Fortschritt; im Browser zeichnet sich die Linie bis „jetzt“ einmal
 * (`linie-zeichnet`, erst nach der Hydrierung zur Ruhe), dann tritt der Achtstern als Marke hervor. Reduzierte
 * Bewegung: Endzustand sofort. Keine Restzeit, keine hochzählenden Zahlen – nur die Uhrzeiten als Text.
 * `vorschau`: außerhalb des Ramadan statisch (kein Fortschritt). Texte mit einfachen Platzhaltern {imsak}/{iftar}.
 * `gross` (Seite /ramadan, ADR 0055): das Paar aus Morgen und Abend über die ganze Breite – links Imsak im Licht der
 * Dämmerung, rechts Iftar im Licht des Abends, beide Uhrzeiten riesig, der Bogen spannt sich darüber.
 * Startseite (H-B09): `className` für das Raster, `children` am Ende der Karte (Link zur Ramadan-Seite, Vorschau-Hinweis).
 */
export type FastenTag = { datum: string; imsak: string; aksam: string };
export type FastenbogenTexte = {
  titel: string;
  beschreibung: string;
  imsak: string;
  iftar: string;
  vorImsak: string;
  fastet: string;
  nachIftar: string;
  label: string;
  /** Datumszeile je Tag, auf dem Server formatiert */
  datum: Record<string, string>;
};

/** Zeichenfeld: flacher Bogen (Ellipse) von Imsak (links) bis Akşam (rechts), Horizont unten. */
const B = 320;
const H = 132;
const MX = 160;
const MY = 116;
const R = 136;
const RY = 96;

function punkt(anteil: number): { x: number; y: number } {
  const winkel = Math.PI * (1 - anteil);
  return { x: MX + R * Math.cos(winkel), y: MY - RY * Math.sin(winkel) };
}

const BOGEN_PFAD = `M${MX - R} ${MY} A${R} ${RY} 0 0 1 ${MX + R} ${MY}`;

function ersetze(text: string, werte: Record<string, string>): string {
  return text.replace(/\{(\w+)\}/g, (_, k: string) => werte[k] ?? '');
}

export function FastenbogenLive({
  tage,
  referenz,
  vorschau = false,
  texte,
  gross = false,
  stand,
  kante,
  muster,
  className,
  children,
}: {
  tage: FastenTag[];
  referenz: string;
  vorschau?: boolean;
  texte: FastenbogenTexte;
  gross?: boolean;
  /** Stand der Zeiten („berechnet (vorläufig)“), nur mit `gross` */
  stand?: ReactNode;
  /** Farbe der Fliesenkante darüber: Beide Hälften wachsen aus ihr heraus, der Titel steht auf einer Fläche (nur mit `gross`) */
  kante?: string;
  /** Fliesen der beiden Hälften, auf dem Server gerechnet, nur mit `gross` */
  muster?: { imsak: ReactNode; aksam: ReactNode };
  className?: string;
  children?: ReactNode;
}) {
  const jetztRoh = useJetzt();
  const ruhe = useNachRuhe(!vorschau && jetztRoh !== null);
  const jetzt = vorschau ? null : ruhe ? jetztRoh : null;
  const heute = jetzt ? berlinerDatum(jetzt) : referenz;
  const tag = tage.find((t) => t.datum === heute) ?? tage.find((t) => t.datum === referenz) ?? tage[0];
  if (!tag) return null;
  const morgen = tage[tage.indexOf(tag) + 1] ?? null;
  const live = jetzt !== null && tag.datum === heute;
  const minuten = live ? minutenAus(uhrzeitBerlin(jetzt)) : null;
  const von = minutenAus(tag.imsak);
  const bis = minutenAus(tag.aksam);
  const anteil = minuten === null ? null : Math.min(1, Math.max(0, (minuten - von) / (bis - von)));
  const zustand = minuten === null ? null : minuten < von ? 'vor' : minuten >= bis ? 'nach' : 'fastet';
  const ende = anteil !== null && anteil > 0 ? punkt(anteil) : null;
  const werte = { imsak: tag.imsak, iftar: tag.aksam, datum: texte.datum[tag.datum] ?? tag.datum };
  const status =
    zustand === 'vor'
      ? ersetze(texte.vorImsak, werte)
      : zustand === 'fastet'
        ? ersetze(texte.fastet, werte)
        : zustand === 'nach'
          ? ersetze(texte.nachIftar, { ...werte, imsak: morgen?.imsak ?? tag.imsak })
          : '';

  if (gross) {
    // Bogen in Prozent der Fläche: gleiche Rechnung wie oben, über die volle Breite gespannt
    const marke =
      anteil !== null && anteil > 0 && anteil < 1
        ? { x: 50 - 49 * Math.cos(Math.PI * anteil), y: 100 - 92 * Math.sin(Math.PI * anteil) }
        : null;
    const pfad = (x: number, y: number) => `M1 100 A49 92 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)}`;
    return (
      <figure className={klassen('relative isolate overflow-clip text-weiss', className)}>
        <div aria-hidden="true" className="absolute inset-0 -z-10 grid grid-cols-2">
          <div data-licht="imsak" className="relative buehne-himmel">
            {muster?.imsak}
          </div>
          <div data-licht="aksam" className="relative buehne-himmel">
            {muster?.aksam}
          </div>
          {kante ? <span className="absolute inset-x-0 top-0 h-36 mask-b-from-45% md:h-44" style={{ background: kante }} /> : null}
        </div>
        <div className="mx-auto flex max-w-(--container-inhalt) flex-col px-4 pt-8 pb-28 md:px-8 md:pt-12 md:pb-40">
          <figcaption className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <span className="font-display text-24 leading-tight font-bold md:text-30">{texte.titel}</span>
            <span className="text-18 font-bold md:text-20">{werte.datum}</span>
          </figcaption>
          <div role="img" aria-label={ersetze(texte.label, werte)} className="relative mt-8 mb-5 h-24 md:h-44">
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="absolute inset-0 size-full overflow-visible"
            >
              <path
                d={pfad(99, 100)}
                fill="none"
                className="stroke-weiss"
                strokeWidth={vorschau ? 5 : 3}
                strokeDasharray={vorschau ? undefined : '1 9'}
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
              {anteil !== null && anteil > 0 ? (
                <path
                  d={marke ? pfad(marke.x, marke.y) : pfad(99, 100)}
                  fill="none"
                  className="blendet-ein stroke-gold"
                  strokeWidth="7"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
              ) : null}
            </svg>
            <span
              aria-hidden="true"
              className="absolute bottom-0 left-[1%] size-5 -translate-x-1/2 translate-y-1/2 rounded-pill bg-weiss"
            />
            <span
              aria-hidden="true"
              className="absolute right-[1%] bottom-0 size-5 translate-x-1/2 translate-y-1/2 rounded-pill bg-weiss"
            />
            {/* Vorschau: Die Sonne steht im Scheitel; beim Scrollen wandert sie von Imsak dorthin und weiter bis zum Iftar */}
            {vorschau ? (
              <span aria-hidden="true" className="fastenbogen-sonne text-gold">
                <Achtstern size={56} />
              </span>
            ) : null}
            {marke ? (
              <span
                aria-hidden="true"
                className="marke-tritt-hervor absolute -translate-1/2 text-gold"
                style={{ left: `${marke.x.toFixed(2)}%`, top: `${marke.y.toFixed(2)}%` }}
              >
                <Achtstern size={56} />
              </span>
            ) : null}
          </div>
          <dl className="grid grid-cols-2 gap-x-6 md:gap-x-16">
            <div className="@container flex min-w-0 flex-col gap-3 md:gap-5">
              <dt className="text-18 font-bold md:text-24">{texte.imsak}</dt>
              <dd className="uhr-mass">{tag.imsak}</dd>
            </div>
            <div className="@container flex min-w-0 flex-col items-end gap-3 text-right md:gap-5">
              <dt className="text-18 font-bold md:text-24">{texte.iftar}</dt>
              <dd className="uhr-mass">{tag.aksam}</dd>
            </div>
          </dl>
          <div className="mt-6 grid gap-x-16 gap-y-3 md:mt-9 md:grid-cols-2 md:items-start">
            {/* Die Beschreibung erklärt den Fortschritt des Tages – ohne laufenden Fastentag gibt es keinen */}
            {vorschau ? null : <p className="max-w-text text-18">{texte.beschreibung}</p>}
            <div className="flex flex-col gap-1 md:col-start-2 md:items-end md:text-right">
              {stand}
              {vorschau ? null : (
                <p role="status" className="min-h-8 zeit text-24 leading-snug">
                  {status}
                </p>
              )}
            </div>
          </div>
        </div>
        {children}
      </figure>
    );
  }

  return (
    <figure className={klassen('flex flex-col gap-4 rounded-lg border border-linie bg-weiss p-5 shadow-s1 md:p-6', className)}>
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <span className="font-display text-20 font-semibold text-gruen-800">{texte.titel}</span>
        <span className="text-16 text-tinte-2">{werte.datum}</span>
      </figcaption>
      <div className="relative">
        <svg viewBox={`0 0 ${B} ${H}`} role="img" aria-label={ersetze(texte.label, werte)} className="block h-auto w-full overflow-visible">
          <line x1="8" x2={B - 8} y1={MY} y2={MY} className="stroke-linie" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          {/* Vorschau: der ganze Fastentag als ruhige Fläche des Bogens (ohne „jetzt“) */}
          {vorschau ? <path d={BOGEN_PFAD} fill="none" className="stroke-gruen-100" strokeWidth="10" strokeLinecap="round" /> : null}
          <path
            d={BOGEN_PFAD}
            fill="none"
            className={vorschau ? 'stroke-gruen-700' : 'stroke-rand'}
            strokeWidth="2"
            strokeDasharray={vorschau ? undefined : '1 6'}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
          {ende ? (
            <path
              key={`${tag.datum}-${anteil}`}
              d={`M${MX - R} ${MY} A${R} ${RY} 0 0 1 ${ende.x.toFixed(2)} ${ende.y.toFixed(2)}`}
              fill="none"
              pathLength={1}
              className="linie-zeichnet stroke-gruen-700"
              strokeWidth="4"
              strokeLinecap="round"
              style={{ '--dauer': 'var(--dauer-moment)' } as CSSProperties}
            />
          ) : null}
          <circle cx={MX - R} cy={MY} r="6" className="fill-gruen-700" />
          <circle cx={MX + R} cy={MY} r="6" className={anteil === 1 ? 'fill-gruen-700' : 'fill-weiss stroke-gruen-700'} strokeWidth="2" />
        </svg>
        {ende && anteil !== null && anteil < 1 ? (
          <span
            aria-hidden="true"
            className="marke-tritt-hervor absolute flex size-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-pill bg-weiss text-gruen-700 shadow-s2"
            style={
              {
                left: `${(ende.x / B) * 100}%`,
                top: `${(ende.y / H) * 100}%`,
                '--verzoegerung': 'calc(var(--dauer-moment) - var(--dauer-wechsel))',
              } as CSSProperties
            }
          >
            <Achtstern size={24} />
          </span>
        ) : null}
      </div>
      <dl className="grid grid-cols-2 gap-3">
        <div className="flex flex-col">
          <dt className="text-16 font-bold text-tinte-2">{texte.imsak}</dt>
          <dd className="text-24 font-bold text-gruen-800 tabular-nums">{tag.imsak}</dd>
        </div>
        <div className="flex flex-col items-end text-right">
          <dt className="text-16 font-bold text-tinte-2">{texte.iftar}</dt>
          <dd className="text-24 font-bold text-gruen-800 tabular-nums">{tag.aksam}</dd>
        </div>
      </dl>
      <p className="text-16 text-tinte-2">{texte.beschreibung}</p>
      {/* Eigene Zeile mit fester Höhe: erscheint erst im Browser, ohne das Layout zu verschieben (CLS) */}
      {vorschau ? null : (
        <p role="status" className="min-h-6 font-bold text-gruen-800">
          {status}
        </p>
      )}
      {children}
    </figure>
  );
}
