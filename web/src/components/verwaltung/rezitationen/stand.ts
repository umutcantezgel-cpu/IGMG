import type { RezitationKopf, SurenStand } from '@/server/queries/verwaltung/rezitationen';

/** Empfohlene Reihenfolge (ADR 0029): Al-Fatiha, dann Cüz 30 (Suren 78–114). */
export const ZUERST = [1, ...Array.from({ length: 37 }, (_, i) => 78 + i)];
/** Reihenfolge der Werkstatt-Navigation: erst die Empfehlung, dann 2–77. */
export const REIHENFOLGE = [...ZUERST, ...Array.from({ length: 76 }, (_, i) => 2 + i)];

export type Wegschritt = 'vereinbarung' | 'aufnahmen' | 'abgleich' | 'freigabe';

/** Wie weit ist eine Rezitation? Zahlen, die nächste offene Sure und der Schritt, der jetzt ansteht (keiner: alles fertig). */
export function wegstand({ vereinbarung, aktiv, suren }: Pick<RezitationKopf, 'vereinbarung' | 'aktiv'> & { suren: SurenStand[] }) {
  const mitVereinbarung = Boolean(vereinbarung && !vereinbarung.imPapierkorb);
  const mitTon = suren.filter((s) => s.stufe !== 'leer').length;
  const fertig = suren.filter((s) => s.stufe === 'fertig').length;
  const je = new Map(suren.map((s) => [s.nr, s]));
  const naechste = REIHENFOLGE.map((nr) => je.get(nr)).find((s) => s && s.stufe !== 'fertig');
  let schritt: Wegschritt | undefined;
  if (!mitVereinbarung) schritt = 'vereinbarung';
  else if (fertig > 0 && !aktiv) schritt = 'freigabe';
  else if (naechste) schritt = naechste.stufe === 'leer' ? 'aufnahmen' : 'abgleich';
  return { mitVereinbarung, aktiv, mitTon, fertig, naechste, schritt };
}

const einheit = (unit: string) => new Intl.NumberFormat('de-DE', { style: 'unit', unit, unitDisplay: 'short' });
const sekunden = einheit('second');
const minuten = einheit('minute');
const stunden = einheit('hour');

/** Gesamte Dauer aller Aufnahmen: „6 Sek.“, „12 Min.“, „1 Std. 13 Min.“ */
export function gesamtdauer(suren: SurenStand[]): string | null {
  const ms = suren.reduce((summe, s) => summe + s.dauerMs, 0);
  if (!ms) return null;
  if (ms < 60_000) return sekunden.format(Math.max(1, Math.round(ms / 1000)));
  const min = Math.round(ms / 60_000);
  if (min < 60) return minuten.format(min);
  return `${stunden.format(Math.floor(min / 60))}${min % 60 ? ` ${minuten.format(min % 60)}` : ''}`;
}
