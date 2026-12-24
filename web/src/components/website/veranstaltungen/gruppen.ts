import type { VeranstaltungsDaten } from '@/server/queries/veranstaltungen';

export const KATEGORIEN = ['gebet', 'bildung', 'gemeinde', 'kultur', 'jugend', 'frauen'] as const;
export type Kategorie = (typeof KATEGORIEN)[number];

type Einordnung = Pick<VeranstaltungsDaten, 'kategorie' | 'organisation'>;

/**
 * Unter welchen Filtern ein Termin steht: seine Kategorie und dazu, für wen die Gruppe da ist – die Frauen (KT) und die jungen Frauen
 * (KGT) unter „Frauen“, die Jugend (GT) und die jungen Frauen unter „Jugend“. Wer „Frauen“ antippt, findet so auch den Frauenkreis,
 * den die Redaktion unter „Bildung“ führt.
 */
export function kategorienVon({ kategorie, organisation }: Einordnung): Kategorie[] {
  const alle = new Set<Kategorie>([kategorie]);
  if (organisation === 'gt' || organisation === 'kgt') alle.add('jugend');
  if (organisation === 'kt' || organisation === 'kgt') alle.add('frauen');
  return KATEGORIEN.filter((k) => alle.has(k));
}

/** Filter mit Treffern; leer, solange weniger als zwei die Liste wirklich teilen – dann entfällt die Leiste. */
export function filterFuer(liste: readonly Einordnung[]): Kategorie[] {
  const zahl = (k: Kategorie) => liste.filter((v) => kategorienVon(v).includes(k)).length;
  const mitTreffern = KATEGORIEN.filter((k) => zahl(k) > 0);
  return mitTreffern.filter((k) => zahl(k) < liste.length).length > 1 ? mitTreffern : [];
}

/** Wochentage in der Reihenfolge der Woche: Montag zuerst (0 = Sonntag steht am Ende) */
const lage = (tag: number) => (tag + 6) % 7;

/** Wochentage eines Termins, der jede Woche stattfindet, Montag zuerst; sonst null */
export function wochentageVon(v: Pick<VeranstaltungsDaten, 'wiederholung'>): number[] | null {
  const w = v.wiederholung;
  return w.art === 'woechentlich' && w.intervall === 1 ? w.wochentage.toSorted((a, b) => lage(a) - lage(b)) : null;
}

/**
 * Trennt den Wochenrhythmus von den einzelnen Terminen. „Jede Woche“ steht nach Wochentag und Uhrzeit, die Woche beginnt mit
 * `abTag` (0 = Sonntag; Vorgabe Montag, die Seite gibt den heutigen Tag). Alles andere bleibt chronologisch, wie geliefert.
 */
export function teileNachRhythmus<T extends Pick<VeranstaltungsDaten, 'wiederholung' | 'beginn'>>(
  liste: readonly T[],
  abTag = 1,
): { jedeWoche: { v: T; tage: number[] }[]; einzeln: T[] } {
  const uhr = new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit' });
  const ab = (tag: number) => (tag - abTag + 7) % 7;
  const schluessel = (x: { v: T; tage: number[] }) => `${x.tage.map(ab).toSorted().join('')} ${uhr.format(new Date(x.v.beginn))}`;
  const jedeWoche: { v: T; tage: number[] }[] = [];
  const einzeln: T[] = [];
  for (const v of liste) {
    const tage = wochentageVon(v);
    if (tage) jedeWoche.push({ v, tage });
    else einzeln.push(v);
  }
  return { jedeWoche: jedeWoche.toSorted((a, b) => schluessel(a).localeCompare(schluessel(b))), einzeln };
}
