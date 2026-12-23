import { hijriDatum } from '@/lib/gebetszeiten/hijri';
import type { KalenderTag } from './abgleich';
import { tagPlus, wochentagMontag } from './raster';

/**
 * Jahreswand (ADR 0055): ein Jahr als Fliesenwand. Jede Spalte ist eine Woche, jede Reihe ein Wochentag – darum laufen die
 * Freitage als ein Band durch das ganze Jahr. Reine Funktionen; „vergangen“ heißt: bis einschließlich heute.
 */
export type TagesArt = 'tag' | 'freitag' | 'ramadan' | 'fest';
export type WandTag = {
  datum: string;
  /** Woche ab 0 und Wochentag ab Montag = 0 */
  spalte: number;
  reihe: number;
  /** Monat 1–12 */
  monat: number;
  art: TagesArt;
  ramadan: boolean;
  vergangen: boolean;
};
export type JahresWand = {
  jahr: number;
  tage: WandTag[];
  /** Spalte, in der der Erste jedes Monats liegt */
  monate: { monat: number; spalte: number }[];
  zahlen: { tage: number; vergangen: number; freitage: number; ramadan: number; feste: number };
};

/** Wochen je Wandstück: vier Stücke decken jedes Jahr (höchstens 54 Wochen) */
export const STUECK = 14;
export const STUECKE = [0, 1, 2, 3] as const;

export function jahresWand(jahr: number, heute: string, besondere: readonly Pick<KalenderTag, 'art' | 'datum' | 'tage'>[]): JahresWand {
  const feste = new Set(
    besondere
      .filter((b) => b.art !== 'ramadan_beginn' && b.art !== 'ramadan_ende')
      .flatMap((b) => Array.from({ length: b.tage }, (_, i) => tagPlus(b.datum, i))),
  );
  const erster = `${jahr}-01-01`;
  const versatz = wochentagMontag(erster);
  const tage: WandTag[] = [];
  for (let d = erster, i = 0; d <= `${jahr}-12-31`; d = tagPlus(d, 1), i++) {
    const reihe = (versatz + i) % 7;
    const ramadan = hijriDatum(d).monat === 9;
    tage.push({
      datum: d,
      spalte: Math.floor((versatz + i) / 7),
      reihe,
      monat: Number(d.slice(5, 7)),
      art: feste.has(d) ? 'fest' : reihe === 4 ? 'freitag' : ramadan ? 'ramadan' : 'tag',
      ramadan,
      vergangen: d <= heute,
    });
  }
  return {
    jahr,
    tage,
    monate: tage.filter((t) => t.datum.endsWith('-01')).map((t) => ({ monat: t.monat, spalte: t.spalte })),
    zahlen: {
      tage: tage.length,
      vergangen: tage.filter((t) => t.vergangen).length,
      freitage: tage.filter((t) => t.reihe === 4).length,
      ramadan: tage.filter((t) => t.ramadan).length,
      feste: tage.filter((t) => t.art === 'fest').length,
    },
  };
}

/** Die Felder eines Wandstücks als ein Pfad aus Quadraten (100 je Feld), z. B. „M300 400h100v100h-100z“. */
export function felderPfad(tage: readonly WandTag[], stueck: number, wahl: (t: WandTag) => boolean): string {
  return tage
    .filter((t) => Math.floor(t.spalte / STUECK) === stueck && wahl(t))
    .map((t) => `M${(t.spalte % STUECK) * 100} ${t.reihe * 100}h100v100h-100z`)
    .join('');
}
