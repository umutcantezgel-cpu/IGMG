import type { CSSProperties } from 'react';

/** Wolle der gelösten Aufgaben, der Reihe nach: Grund und Muster wie im Teppich des Kurses */
export const WOLLE = [
  'bg-zypresse text-gold',
  'bg-gold text-koralle',
  'bg-salbei text-weiss',
  'bg-koralle text-gold',
  'bg-gruen-700 text-weiss',
];

/** Zeit, bis der Knoten von der Tafel im Band ankommt (`knoten-wandert` in `aufgabe.css`); so lange wartet das Stück */
const KNOTEN_WEG = '520ms';

/**
 * Lektionsleiste (B-28): füllt sich je abgeschlossener Aufgabe vom Zeilenanfang aus (`scale` auf der Füllung, Ursprung
 * am Anfang; in Rechts-nach-links wird die Leiste über `rtl:` gespiegelt). Bei reduzierter Bewegung ohne Übergang.
 * Ist die laufende Aufgabe gelöst, wandert der Knoten von der Tafel an seine Stelle im Band und webt das Stück. Mit „Weiter“
 * gleitet die Marke darunter zur nächsten Aufgabe.
 * `role="progressbar"` mit Wert in Prozent und lesbarem Text.
 */
export function Fortschrittsleiste({
  anteil,
  beschriftung,
  wertText,
  fliesen,
}: {
  anteil: number;
  beschriftung: string;
  wertText?: string;
  /** Gewebtes Band (ADR 0055): je Aufgabe ein Stück, gelöst = gewebt, davor die Kettfäden; `hier` ist die laufende. Bis 40 Aufgaben, sonst die Leiste. */
  fliesen?: { gesetzt: readonly boolean[]; hier: number };
}) {
  const a = Math.max(0, Math.min(1, Number.isFinite(anteil) ? anteil : 0));
  if (fliesen && fliesen.gesetzt.length <= 40) {
    return (
      <div
        role="progressbar"
        aria-label={beschriftung}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(a * 100)}
        aria-valuetext={wertText}
        className="webleiste relative flex h-6 w-full gap-px md:h-8"
        style={{ '--hier': fliesen.hier, '--n': fliesen.gesetzt.length } as CSSProperties}
      >
        {fliesen.gesetzt.map((da, i) => {
          const eben = da && i === fliesen.hier;
          return (
            <span
              key={i}
              className="kettfaden relative flex-1 rtl:-scale-x-100"
              style={{ '--ort': (i + 0.5) / fliesen.gesetzt.length } as CSSProperties}
            >
              <span
                className={`webband block h-full transition-transform duration-(--dauer-wechsel) ease-standard motion-reduce:transition-none ${WOLLE[i % WOLLE.length]}`}
                style={{ scale: da ? '1 1' : '0 1', transformOrigin: '0 50%', transitionDelay: eben ? KNOTEN_WEG : undefined }}
              />
              {eben ? <span aria-hidden className="wanderknoten sternform" /> : null}
            </span>
          );
        })}
        <span aria-hidden className="webmarke" />
      </div>
    );
  }
  return (
    <div
      role="progressbar"
      aria-label={beschriftung}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(a * 100)}
      aria-valuetext={wertText}
      className="relative h-3 w-full overflow-hidden rounded-pill bg-gruen-100 rtl:-scale-x-100"
    >
      <div
        className="absolute inset-0 rounded-pill bg-gruen-700 transition-transform duration-(--dauer-wechsel) ease-standard motion-reduce:transition-none"
        style={{ scale: `${a} 1`, transformOrigin: '0 50%' }}
      />
    </div>
  );
}
