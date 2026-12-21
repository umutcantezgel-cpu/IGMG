/**
 * Künftige Tage für Termine in den E2E-Abläufen. Feste Daten liegen irgendwann in der Vergangenheit; Vorschau, Liste und
 * Anmeldung zeigen dann nichts mehr, und der Test scheitert am Kalender statt an der App (gefunden am 21.12.2026).
 */
const iso = (d: Date) => d.toISOString().slice(0, 10);

/** „JJJJ-MM-TT“ heute plus `tage`. */
export function inTagen(tage: number): string {
  return iso(new Date(Date.now() + tage * 86_400_000));
}

/** „7. November 2026“ wie in der Oberfläche. */
export function langesDatum(tag: string): string {
  return new Intl.DateTimeFormat('de-DE', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${tag}T12:00:00Z`));
}

/** Drei Samstage hintereinander ab dem ersten im nächsten November (weit genug weg, um immer „kommend“ zu sein). */
export function novemberSamstage(): [string, string, string] {
  const heute = new Date();
  const jahr = heute.getUTCFullYear() + (heute.getUTCMonth() >= 9 ? 1 : 0);
  const tag = new Date(Date.UTC(jahr, 10, 1, 12));
  while (tag.getUTCDay() !== 6) tag.setUTCDate(tag.getUTCDate() + 1);
  const plus = (n: number) => iso(new Date(tag.getTime() + n * 7 * 86_400_000));
  return [iso(tag), plus(1), plus(2)];
}
