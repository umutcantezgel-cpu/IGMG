import { istFreitag } from './freitag';
import { tagNach } from './jahr';

/**
 * Freitag in der Mittagspause (Welle 24): An welchen Freitagen des Jahres liegt der Beginn der Mittagszeit in der eigenen Pause?
 * Gerechnet wird nur mit gelieferten Zeiten (K-08) in Ortszeit, die Umstellung der Uhr steckt schon darin. Alles in Minuten seit
 * Mitternacht. Reine Funktionen.
 */
export type Pause = { von: number; bis: number; /** Weg je Strecke */ weg: number };
export type Freitag = { tag: number; minute: number };
export type Lage = 'passt' | 'vorher' | 'danach';
export type Zeitraum = { lage: Lage; von: number; bis: number; frueh: number; spaet: number; anzahl: number };

export const SCHRITT = 5;
export const MINDESTENS = 15;
export const VORGABE: Pause = { von: 12 * 60, bis: 13 * 60, weg: 0 };

/** Alle Freitage des Jahresbilds; mit gepflegter Freitagszeit gilt an jedem diese. */
export function freitageAus(von: string, mittag: readonly number[], fest: number | null): Freitag[] {
  return mittag.flatMap((minute, tag) => (istFreitag(tagNach(von, tag)) ? [{ tag, minute: fest ?? minute }] : []));
}

export function lageVon(minute: number, { von, bis, weg }: Pause): Lage {
  if (minute < von + weg) return 'vorher';
  return minute > bis - weg ? 'danach' : 'passt';
}

/** Aufeinanderfolgende Freitage mit derselben Lage, mit frühestem und spätestem Beginn darin. */
export function zeitraeume(freitage: readonly Freitag[], pause: Pause): Zeitraum[] {
  const raeume: Zeitraum[] = [];
  for (const { tag, minute } of freitage) {
    const lage = lageVon(minute, pause);
    const offen = raeume.at(-1);
    if (offen?.lage === lage) {
      offen.bis = tag;
      offen.frueh = Math.min(offen.frueh, minute);
      offen.spaet = Math.max(offen.spaet, minute);
      offen.anzahl += 1;
    } else raeume.push({ lage, von: tag, bis: tag, frueh: minute, spaet: minute, anzahl: 1 });
  }
  return raeume;
}

/** Gleich lange Pause, so verschoben, dass der ganze Zeitraum hineinpasst; null, wenn sie dafür zu kurz ist. */
export function vorschlag({ frueh, spaet }: Zeitraum, { von, bis, weg }: Pause): { von: number; bis: number } | null {
  const laenge = bis - von;
  // So wenig verschieben wie nötig: nach hinten bis zum spätesten, nach vorn bis zum frühesten Beginn
  const neu = spaet + weg > bis ? Math.ceil((spaet + weg - laenge) / SCHRITT) * SCHRITT : Math.floor((frueh - weg) / SCHRITT) * SCHRITT;
  return neu + weg <= frueh && spaet <= neu + laenge - weg ? { von: neu, bis: neu + laenge } : null;
}

/** Gemerkte Werte prüfen: nur ganze Schritte in den Grenzen des Bilds. */
export function gueltigePause(roh: unknown, min: number, max: number): Pause {
  const p = (roh && typeof roh === 'object' ? roh : {}) as Partial<Pause>;
  const zahl = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n % SCHRITT === 0;
  if (!zahl(p.von) || !zahl(p.bis) || !zahl(p.weg)) return VORGABE;
  if (p.von < min || p.bis > max || p.bis - p.von < MINDESTENS || p.weg < 0 || p.weg > 60) return VORGABE;
  return { von: p.von, bis: p.bis, weg: p.weg };
}

/** Beginn einer gepflegten Angabe wie „13:30 – 14:15“; null, wenn sie nicht mit einer Uhrzeit beginnt. */
export function beginnAus(zeiten: string | null | undefined): number | null {
  const m = /^\s*(\d{1,2})[:.](\d{2})(?!\d)/.exec(zeiten ?? '');
  const minute = m ? Number(m[1]) * 60 + Number(m[2]) : NaN;
  return minute >= 0 && minute < 1440 && Number(m?.[2]) < 60 ? minute : null;
}
