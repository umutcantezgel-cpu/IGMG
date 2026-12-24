/**
 * Ein Brief, den eine andere Seite vorbereitet hat (Welle 24: „Der Gemeinde geben“ beim Koffer, „Anfrage schreiben“ bei der Führung).
 * Er liegt nur im Speicher dieses Tabs, nie in der Adresse, und `kontakt/Mitgebracht` nimmt ihn genau einmal heraus. Gesendet wird
 * erst mit dem Knopf des Kontaktformulars.
 */
const SPEICHER = 'igmg-brief';
/** Länge des Felds „Nachricht“ im Kontaktformular (`lib/validierung`) */
export const BRIEF_HOECHSTENS = 2000;

export type Brief = { betreff: string; text: string };

/** Legt den Brief bereit und geht zum Formular; `false`, wenn der Browser nichts speichern lässt. */
export function schickeZumFormular(brief: Brief, kontakt: string): boolean {
  try {
    sessionStorage.setItem(SPEICHER, JSON.stringify(brief));
  } catch {
    return false;
  }
  // Ganz neu laden statt im Haus zu wechseln: Sonst stünde nach einem schon gesendeten Brief noch der Dank statt des Formulars da
  window.location.assign(kontakt);
  return true;
}

/** Nimmt den Brief heraus; danach ist der Speicher leer. */
export function nimmBrief(): Brief | null {
  try {
    const roh = sessionStorage.getItem(SPEICHER);
    if (!roh) return null;
    sessionStorage.removeItem(SPEICHER);
    const { betreff, text } = JSON.parse(roh) as Partial<Brief>;
    return typeof betreff === 'string' && typeof text === 'string'
      ? { betreff: betreff.slice(0, 100), text: text.slice(0, BRIEF_HOECHSTENS) }
      : null;
  } catch {
    return null;
  }
}

/** Schreibt in ein Feld, das der Server gerendert hat; was schon darin steht, bleibt. */
export function fuelleFeld(feld: Element | RadioNodeList | null | undefined, wert: string) {
  if (!(feld instanceof HTMLInputElement || feld instanceof HTMLTextAreaElement) || feld.value.trim()) return;
  feld.value = wert;
  feld.dispatchEvent(new Event('input', { bubbles: true }));
}
