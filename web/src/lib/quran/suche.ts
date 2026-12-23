/**
 * Surensuche der Übersicht (clientseitig, ohne Server): Name in Umschrift oder arabisch, oder die Nummer.
 * Die Umschrift der Quelle schreibt lange Vokale doppelt („Al-Faatiha“, „Yaseen“); Suchende tippen „Fatiha“,
 * „Yasin“ oder türkisch „Bakara“. Beide Seiten werden deshalb gleich vereinfacht. Reine Funktionen.
 */

/** Vereinfachte Form: klein, ohne Akzente und arabische Vokalzeichen, ohne Zeichen; lange Vokale einfach, q → k. */
export function sucheNormal(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f\u064b-\u065f\u0670\u06d6-\u06ed]/g, '')
    .toLocaleLowerCase('de')
    .replace(/ı/g, 'i')
    .replace(/[^\p{L}\p{N}]/gu, '')
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/([aiu])\1+/g, '$1')
    .replace(/q/g, 'k');
}

/** Suchschlüssel einer Sure für das Attribut `data-suche`: Umschrift und arabischer Name, vereinfacht. */
export function surenSchluessel(umschrift: string, nameAr: string): string {
  return `${sucheNormal(umschrift)} ${sucheNormal(nameAr)}`;
}

/** Passt die Sure zur Eingabe? Ziffern: genau diese Nummer; sonst Teilstück des Schlüssels. Leere Eingabe: alle. */
export function passt(eingabe: string, nr: number, schluessel: string): boolean {
  const roh = eingabe.trim();
  if (!roh) return true;
  if (/^\d+$/.test(roh)) return Number(roh) === nr;
  const q = sucheNormal(roh);
  return q.length > 0 && schluessel.includes(q);
}

/**
 * Stelle im Koran, wie man sie schreibt oder sagt: „2:255“, „2/255“, „Sure 2, Vers 255“, „Bakara 255“, „Yasin, 12. ayet“. `sure` ist die
 * Nummer oder der vereinfachte Name (`sucheNormal`); ohne Versnummer null. Ob es den Vers gibt, prüft, wer die Suren kennt.
 */
export function versStelle(begriff: string): { sure: number | string; vers: number } | null {
  const roh = begriff
    .trim()
    .replace(/(^|[\s,])(?:sure|sura|surah|suresi|vers|verse|ayet|ayah|aya)(?=[\s,.]|$)/giu, '$1 ')
    .trim();
  const zahlen = /^(\d{1,3})\.?[\s,]*[:/,\s][\s,]*(\d{1,3})\.?$/u.exec(roh);
  if (zahlen) return { sure: Number(zahlen[1]), vers: Number(zahlen[2]) };
  const name = /^(\D{2,}?)[\s,:]+(\d{1,3})\.?$/u.exec(roh);
  const sure = sucheNormal(name?.[1] ?? '');
  return name && (sure.length > 2 || /\p{Script=Arabic}/u.test(sure)) ? { sure, vers: Number(name[2]) } : null;
}

/** Meint der vereinfachte Name `gesucht` diese Schreibweise? „kehf“ trifft „alkehf“, „tag“ nicht „attagabun“. */
export const nenntSure = (form: string, gesucht: string) =>
  form === gesucht || form.endsWith(gesucht) || (gesucht.length > 3 && form.startsWith(gesucht));
