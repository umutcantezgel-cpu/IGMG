import type { KalenderTag } from './abgleich';
import type { BesondererSchluessel } from './besondere-tage';
import { tagPlus } from './raster';

type Gruss = {
  /** Text der Lichtschrift, wie man ihn sich in der Gemeinde wünscht */
  text: string;
  /** Vorauswahl auf der Grußkarte */
  karte: 'kandil' | 'ramazan' | 'bayram';
  /** So viele Tage vorher hängt die Schrift schon */
  vorher: number;
};

const KANDIL: Gruss = { text: 'Kandiliniz mübarek olsun', karte: 'kandil', vorher: 2 };
const BAYRAM: Gruss = { text: 'Bayramınız mübarek olsun', karte: 'bayram', vorher: 1 };
const GRUESSE: Partial<Record<BesondererSchluessel, Gruss>> = {
  mevlid: KANDIL,
  regaib: KANDIL,
  mirac: KANDIL,
  berat: KANDIL,
  kadir: { ...KANDIL, text: 'Kadir Geceniz mübarek olsun' },
  ramadanBeginn: { text: 'Hoş geldin Ramazan', karte: 'ramazan', vorher: 3 },
  ramazanBayrami: BAYRAM,
  kurbanBayrami: BAYRAM,
};

export type Festgruss = Pick<Gruss, 'text' | 'karte'> & { tag: KalenderTag; von: string; bis: string };

/**
 * Gruß der Startseite an Kandil, Ramadan und Bayram (ADR 0055): der nächste besondere Tag, dessen Lichtschrift am Tag
 * `heute` hängt oder morgen aufgehängt wird. Den Tag davor braucht der Browser, falls die Seite noch von gestern stammt.
 */
export function festgruss(tage: readonly KalenderTag[], heute: string): Festgruss | null {
  for (const tag of tage.toSorted((a, b) => a.datum.localeCompare(b.datum))) {
    const gruss = tag.schluessel ? GRUESSE[tag.schluessel] : undefined;
    if (!gruss) continue;
    const von = tagPlus(tag.datum, -gruss.vorher);
    const bis = tagPlus(tag.datum, tag.tage - 1);
    if (heute >= tagPlus(von, -1) && heute <= bis) return { text: gruss.text, karte: gruss.karte, tag, von, bis };
  }
  return null;
}

/**
 * Der Freitag, dessen Gruß am Tag `heute` hängt oder morgen aufgehängt wird (statische Seite, siehe `festgruss`). Hängt an
 * diesem Freitag schon ein Festgruß, bleibt es bei einem.
 */
export function freitagsgruss(heute: string, fest: Pick<Festgruss, 'von' | 'bis'> | null): string | null {
  const tag = new Date(`${heute}T00:00:00Z`).getUTCDay();
  if (tag !== 4 && tag !== 5) return null;
  const freitag = tag === 5 ? heute : tagPlus(heute, 1);
  return fest && freitag >= fest.von && freitag <= fest.bis ? null : freitag;
}
