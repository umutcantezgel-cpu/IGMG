/**
 * Kurze Namen für eine Gruppe, in der Reihenfolge der Eingabe: der Vorname, bei gleichen Vornamen mit dem Anfang des Nachnamens
 * („Emre K.“). Hilft auch das nicht, bleibt der ganze Name.
 */
export function rufnamen(namen: readonly string[]): string[] {
  const teile = namen.map((n) => n.trim().split(/\s+/));
  const erste = teile.map(([vorname]) => vorname);
  const lang = teile.map((t) => (t.length > 1 ? `${t[0]} ${Array.from(t.at(-1)!)[0].toLocaleUpperCase('tr')}.` : t[0]));
  const oft = (liste: string[], w: string) => liste.filter((x) => x === w).length > 1;
  return namen.map((n, i) => (!oft(erste, erste[i]) ? erste[i] : !oft(lang, lang[i]) ? lang[i] : n.trim()));
}

/**
 * Trennstellen für lange Vornamen in schmalen Feldern („Abdurrah-man“): nach der Sprechsilbe, vorn und hinten mindestens drei
 * Buchstaben. Selbst gesetzt, weil nicht jeder Browser türkische Trennregeln kennt und sonst ein einzelner Buchstabe übrig bleibt.
 */
export const trennbar = (name: string): string =>
  name.replace(/(?<=\p{L}{3})(?=[^\P{L}aeıioöuüâîû][aeıioöuüâîû]\p{L})/gu, '\u00AD');
