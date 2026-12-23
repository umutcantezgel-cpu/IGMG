import { Check } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { StufenStern } from '@/components/website/ornament/StufenStern';
import type { FortschrittStatus } from '@/lib/lernen/ansicht';
import { cn } from '@/lib/utils';

export type LernwegStationAnsicht = {
  schluessel: string;
  nr: number;
  titel: string;
  /** Sprache des Titels, wenn er auf Deutsch zurückfällt. */
  titelLang?: string;
  status: FortschrittStatus | null;
  statusText: string;
};

/** Station als Fliese: erreicht = glasiert mit Haken, hier = glasiert mit Nummer (größer), offen = ohne Glasur. */
function Marke({
  s,
  i,
  aktuell,
  anzahl,
  gross,
}: {
  s: LernwegStationAnsicht;
  i: number;
  aktuell: number;
  anzahl: number;
  gross?: boolean;
}) {
  const erreicht = i < aktuell || (i === aktuell && s.status === 'abgeschlossen');
  const hier = i === aktuell;
  return (
    <span aria-hidden className={cn('flex shrink-0 items-center justify-center', gross ? 'size-24' : 'size-14')}>
      <StufenStern
        nr={s.nr}
        offen={!erreicht && !hier}
        className={cn(
          gross ? (hier ? 'size-24 text-36' : 'size-16 text-24') : hier ? 'size-14 text-24' : 'size-11',
          i <= aktuell && anzahl > 0 && 'lernweg-station',
        )}
        style={{ '--i': i } as CSSProperties}
      >
        {erreicht ? <Check className={gross ? 'size-7' : 'size-5'} strokeWidth={3} /> : undefined}
      </StufenStern>
    </span>
  );
}

/**
 * Lernweg (Bewegungsregister B-24, ADR 0055): glasierte Fliesen an einer Linie, die sich beim ersten Bild bis zur aktuellen
 * Station zeichnet; jede erreichte Station tritt hervor, wenn die Linie sie erreicht. Der Rest des Weges liegt ruhig
 * grau daneben. Nur CSS (`lernweg-*` in globals.css), bei reduzierter Bewegung steht der Endzustand sofort.
 * Telefon: senkrecht mit Titeln; ab md (bis 8 Stationen) waagerecht, der Titel der aktuellen Station darunter.
 */
export function Lernweg({
  stationen,
  aktuell,
  listenLabel,
  jetztText,
  stationText,
  zusatz,
}: {
  stationen: LernwegStationAnsicht[];
  aktuell: number;
  listenLabel: string;
  jetztText: string;
  /** „Station {nr}“ bzw. „Stufe {nr}“ – fertig gefüllt je Station. */
  stationText: (nr: number) => string;
  zusatz?: ReactNode;
}) {
  const anzahl = stationen.length;
  const n = Math.max(aktuell, 0);
  const waagerecht = anzahl <= 8;
  const breite = anzahl * 100;
  const hier = stationen[aktuell];
  return (
    <div className="flex flex-col gap-5" style={{ '--n': Math.max(n, 1) } as CSSProperties}>
      {/* Senkrecht (Telefon) */}
      <ol aria-label={listenLabel} className={cn('flex flex-col', waagerecht && 'md:hidden')}>
        {stationen.map((s, i) => (
          <li key={s.schluessel} aria-current={i === aktuell ? 'step' : undefined} className="flex gap-4">
            <div className="flex shrink-0 flex-col items-center">
              <Marke s={s} i={i} aktuell={aktuell} anzahl={n} />
              {i < anzahl - 1 ? (
                <span
                  aria-hidden
                  className={cn('-my-1 min-h-6 w-1 flex-1', i < aktuell ? 'lernweg-abschnitt bg-tinte' : 'bg-gruen-100')}
                  style={{ '--i': i } as CSSProperties}
                />
              ) : null}
            </div>
            {i === aktuell ? (
              <div className={cn('flex min-w-0 flex-1 flex-col gap-0.5 pt-2.5', i < anzahl - 1 ? 'pb-5' : 'pb-0')}>
                <span className="text-16 font-bold text-gruen-800">{stationText(s.nr)}</span>
                <span lang={s.titelLang} className="font-display text-24 font-bold text-pretty text-tinte">
                  {s.titel}
                </span>
                <span className="text-16 text-tinte-2">{s.statusText}</span>
                <span className="mt-1 self-start rounded-pill bg-gruen-950 px-3 py-0.5 text-16 font-bold text-weiss">{jetztText}</span>
              </div>
            ) : (
              // Übrige Stationen in einer Zeile (Telefon: kurzer Weg); der Titel bleibt für Screenreader
              <div className={cn('flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2 pt-3', i < anzahl - 1 ? 'pb-4' : 'pb-0')}>
                <span className={cn('text-16 font-bold', i < aktuell ? 'text-gruen-800' : 'text-tinte-2')}>{stationText(s.nr)}</span>
                <span className="text-16 text-tinte-2">{s.statusText}</span>
                <span lang={s.titelLang} className="sr-only">
                  {s.titel}
                </span>
              </div>
            )}
          </li>
        ))}
      </ol>

      {/* Waagerecht (ab md) */}
      {waagerecht ? (
        <div className="relative hidden md:block">
          <svg
            aria-hidden
            viewBox={`0 0 ${breite} 24`}
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-x-0 top-9 h-6 w-full"
          >
            <path d={`M50 12H${breite - 50}`} className="stroke-gruen-100" strokeWidth={4} vectorEffect="non-scaling-stroke" fill="none" />
            {aktuell > 0 ? (
              <path
                d={`M50 12H${aktuell * 100 + 50}`}
                pathLength={1}
                className="lernweg-welle stroke-current text-tinte"
                strokeWidth={4}
                fill="none"
              />
            ) : null}
          </svg>
          <ol aria-label={listenLabel} className="relative grid" style={{ gridTemplateColumns: `repeat(${anzahl}, minmax(0, 1fr))` }}>
            {stationen.map((s, i) => (
              <li
                key={s.schluessel}
                aria-current={i === aktuell ? 'step' : undefined}
                className="flex flex-col items-center gap-2 px-1 text-center"
              >
                <Marke s={s} i={i} aktuell={aktuell} anzahl={n} gross />
                <span className={cn('text-16 font-bold', i <= aktuell ? 'text-tinte' : 'text-tinte-2')}>{stationText(s.nr)}</span>
                {/* Schmale Spalten (Tablet): nur an der aktuellen Station, sonst sagt es der Haken */}
                <span className={cn('text-16 leading-snug text-tinte-2', i !== aktuell && 'max-xl:sr-only')}>{s.statusText}</span>
                <span className="sr-only" lang={s.titelLang}>
                  {s.titel}
                </span>
              </li>
            ))}
          </ol>
          {hier ? (
            <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2">
              <span className="rounded-pill bg-gruen-950 px-3 py-0.5 text-16 font-bold text-weiss">{jetztText}</span>
              <span lang={hier.titelLang} className="font-display text-24 font-bold text-pretty text-tinte">
                {hier.titel}
              </span>
            </div>
          ) : null}
        </div>
      ) : null}
      {zusatz}
    </div>
  );
}
