import type { CSSProperties, ReactNode } from 'react';
import { kachel } from '@/lib/ornament/geometrie';
import type { SureKurz } from '@/server/queries/quran';

/** Glasierte Felder des Zierbands: Hauptstern, zweite und dritte Form */
const FELDER = ['var(--color-gold)', 'var(--color-tuerkis)', 'var(--color-koralle)'];

/**
 * Zierband über dem Text (Unwan der osmanischen Handschriften): Sternmuster in Grün und Gold. Steht nur im Kopf der
 * Seite und an Surenköpfen, nie hinter Verstext. `id` eindeutig je Seite. Dekorativ.
 */
export function Unwan({ id, className }: { id: string; className?: string }) {
  const k = kachel('quadrat10', 92);
  return (
    <svg aria-hidden="true" className={className}>
      <defs>
        <pattern id={id} width={k.breite} height={k.hoehe} patternUnits="userSpaceOnUse" x="50%" y="50%">
          {k.flaechen.map((d, i) => (
            <path key={i} d={d} style={{ fill: FELDER[Math.min(i, 2)] }} />
          ))}
          <path d={k.linien} fill="none" strokeWidth={1.6} strokeLinejoin="round" className="stroke-papier" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" className="fill-zypresse" />
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

/** Anteil der Verse, die vor dieser Stelle liegen (0 … 1): so dick ist der gelesene Blattstapel. */
export function gelesenerAnteil(suren: readonly SureKurz[], sure: number, vers = 1): number {
  const ganz = suren.reduce((n, s) => n + s.verseAnzahl, 0);
  const davor = suren.filter((s) => s.nr < sure).reduce((n, s) => n + s.verseAnzahl, 0) + vers - 1;
  return ganz ? davor / ganz : 0;
}

/**
 * Aufgeschlagenes Buch (ADR 0055, Welle 6): Der Text steht auf Papierseiten im Rahmen (cetvel) auf dem Einband in Grün.
 * Breit liegt eine Doppelseite da – rechts Arabisch, links die Übersetzung, Vers neben Vers, dazwischen der Bund. Im Bund
 * läuft der Heftfaden bis zur Mitte des Fensters mit: So weit ist gelesen (nur CSS, `position: sticky`). Die Kanten
 * rechts und links zeigen den Blattstapel: Das arabische Buch wächst beim Lesen rechts.
 */
export function Buch({ gelesen, children }: { gelesen: number; children: ReactNode }) {
  return (
    <div className="buch" style={{ '--gelesen': gelesen.toFixed(3) } as CSSProperties}>
      <span aria-hidden className="buch-stapel" data-seite="links" />
      <span aria-hidden className="buch-stapel" data-seite="rechts" />
      <span aria-hidden className="buch-rahmen" data-seite="links">
        <Unwan id="unwan-links" className="size-full" />
      </span>
      <span aria-hidden className="buch-rahmen" data-seite="rechts">
        <Unwan id="unwan-rechts" className="size-full" />
      </span>
      {/* Lesebändchen: hängt, sobald auf dieser Seite ein Lesezeichen liegt (`buchband.ts`); unten drei Stücke, die nachschwingen */}
      <span aria-hidden className="buchband">
        <span className="buchband-stoff">
          <i>
            <i>
              <i />
            </i>
          </i>
        </span>
      </span>
      <span aria-hidden className="buch-faden">
        <i />
      </span>
      {children}
    </div>
  );
}
