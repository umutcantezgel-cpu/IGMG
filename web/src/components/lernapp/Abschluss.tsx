import type de from '../../../messages/lernapp/de.json';
import type { AbzeichenTexte } from './Abzeichen';
import type { SerieTexte } from './Serie';

/*
 * Abschluss einer Lektion in zwei Teilen (KERN 4.0 §9: Spieler-Budget): Ring und Tagesziel-Ring hier, klein und im
 * Spieler-Chunk; Tagesziel-Text, Serie und neue Abzeichen in `AbschlussInhalt.tsx`, einem eigenen Chunk, den die Insel
 * nach der Lektion zusammen mit der Ableitung lädt (`nachDerLektion`).
 */

/** Achtstern (Geometrie wie `LernStern`, 24er-Raster). */
const STERN = 'M12 3.5 14.5 6H18v3.5l2.5 2.5-2.5 2.5V18h-3.5L12 20.5 9.5 18H6v-3.5L3.5 12 6 9.5V6h3.5z';
/** Derselbe Stern, kleiner um die Mitte */
const INNEN = 'translate(12 12) scale(0.58) translate(-12 -12)';

/** Texte des Abschlussbildschirms (Namensräume `abschluss`, `serie`, `abzeichen`). */
export type AbschlussTexte = {
  abschluss: (typeof de)['abschluss'];
  serie: SerieTexte;
  abzeichen: AbzeichenTexte;
  /** Unterschrift am Teppich (Namensraum `lernpfad`), nur nach einer Lektion eines Kurses */
  teppich?: Pick<(typeof de)['lernpfad'], 'einheit' | 'fortschritt'>;
};

/**
 * Lektion abgeschlossen (B-30, großer Moment, KERN 4.0 §10): Der Achtstern-Ring zeichnet sich einmal (`linie-zeichnet`
 * mit `--dauer-moment` = 1,2 s, also ≤ 1,6 s); Ergebnis, XP und Tagesziel stehen daneben statisch – nichts zählt hoch.
 * Reduziert: Endzustand (globals.css setzt die Animation von `linie-zeichnet` aus). Rein dekorativ (`aria-hidden`).
 */
export function AbschlussRing() {
  return (
    <svg aria-hidden viewBox="2 2 20 20" fill="none" strokeLinejoin="round" className="size-16 shrink-0 text-gold md:size-24">
      <path d={STERN} stroke="currentColor" strokeWidth={0.75} className="opacity-25" />
      <path d={STERN} stroke="currentColor" strokeWidth={1.5} pathLength={1} className="linie-zeichnet" />
    </svg>
  );
}

/**
 * Tagesziel als Achtstern (statisch, ohne Übergang): Sein Umriss läuft von der oberen Spitze im Uhrzeigersinn (in `rtl`
 * gespiegelt) bis zum Anteil 0–1 des Ziels, ist es erreicht, liegt das Gold auch in der Mitte. Dekorativ, der Text daneben
 * sagt dasselbe. `klein`: vor einer Zeile.
 */
export function ZielRing({ anteil, klein = false }: { anteil: number; klein?: boolean }) {
  const a = Math.max(0, Math.min(1, anteil));
  return (
    <svg
      aria-hidden
      viewBox="2 2 20 20"
      fill="none"
      strokeLinejoin="round"
      strokeLinecap="round"
      strokeWidth={2}
      className={`${klein ? 'size-9' : 'size-24 md:size-36'} shrink-0 rtl:-scale-x-100`}
    >
      {a < 1 ? <path d={STERN} className="stroke-gruen-700" /> : null}
      {a > 0 ? <path d={STERN} pathLength={1} strokeDasharray={`${a} 1`} className="stroke-gold" /> : null}
      {a >= 1 ? <path d={STERN} transform={INNEN} className="fill-gold" /> : null}
    </svg>
  );
}
