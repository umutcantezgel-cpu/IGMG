/**
 * Speicher des Übungsblatts (Karalama): ein Eintrag auf diesem Gerät. Eigene kleine Datei, damit die Sternwand ihn mit löschen kann,
 * ohne das Zeichnen zu laden. Ist der Speicher gesperrt oder voll, lebt das Blatt bis zum Schließen der Seite.
 */
export const BLATT_SCHLUESSEL = 'igmg-elifbe-blatt';

const hoerer = new Set<() => void>();
/** Nur gesetzt, wenn der Speicher nicht mitmacht */
let merker: string | null | undefined;

export function abonniereBlatt(rueckruf: () => void) {
  hoerer.add(rueckruf);
  addEventListener('storage', rueckruf);
  return () => {
    hoerer.delete(rueckruf);
    removeEventListener('storage', rueckruf);
  };
}

export function blattRoh(): string | null {
  if (merker !== undefined) return merker;
  try {
    return localStorage.getItem(BLATT_SCHLUESSEL);
  } catch {
    return null;
  }
}

/** Ohne Wert wird das Blatt gelöscht. */
export function speichereBlatt(roh: string | null) {
  try {
    if (roh === null) localStorage.removeItem(BLATT_SCHLUESSEL);
    else localStorage.setItem(BLATT_SCHLUESSEL, roh);
    merker = undefined;
  } catch {
    merker = roh;
  }
  hoerer.forEach((h) => h());
}
