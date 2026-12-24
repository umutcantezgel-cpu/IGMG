import { useSyncExternalStore } from 'react';

/** Höhe des Blatts am Telefon: nur die Zeile oben, das halbe Fenster, fast das ganze */
export type Blatthoehe = 'klein' | 'halb' | 'gross';
export type Blattstand = { offen: boolean; hoehe: Blatthoehe };

/**
 * Ist das Blatt „So geht das“ offen? Das Band im Seitenkopf und das Blatt im Layout teilen sich die Antwort, ohne dass die Seite
 * dazwischen davon weiß. Sie bleibt für die Sitzung auf diesem Gerät (`sessionStorage`).
 */
const ORT = 'igmg-hilfe';
const ZU: Blattstand = { offen: false, hoehe: 'halb' };
let stand: Blattstand | undefined;
const hoerer = new Set<() => void>();

function lies(): Blattstand {
  if (stand) return stand;
  let gemerkt: string | null = null;
  try {
    gemerkt = sessionStorage.getItem(ORT);
  } catch {
    // Speicher gesperrt: Das Blatt beginnt zu
  }
  stand = gemerkt === 'klein' || gemerkt === 'halb' || gemerkt === 'gross' ? { offen: true, hoehe: gemerkt } : ZU;
  return stand;
}

export function setzeBlatt(neu: Partial<Blattstand>): void {
  stand = { ...lies(), ...neu };
  try {
    if (stand.offen) sessionStorage.setItem(ORT, stand.hoehe);
    else sessionStorage.removeItem(ORT);
  } catch {
    // dann gilt es bis zum Neuladen
  }
  for (const h of hoerer) h();
}

const hoere = (h: () => void) => {
  hoerer.add(h);
  return () => void hoerer.delete(h);
};
export const useBlattstand = (): Blattstand => useSyncExternalStore(hoere, lies, () => ZU);

/** Das Band, an dem gezogen wurde. Next hält besuchte Seiten versteckt im Dokument: Es zählt nur eines, das man sieht. */
export const sichtbaresBand = () =>
  [...document.querySelectorAll<HTMLElement>('[data-hilfeband]')].find((b) => b.getClientRects().length > 0);

/** So viel vom Fenster bleibt über dem Blatt frei: Am Telefon deckt es unten, am Schreibtisch liegt es daneben */
export const freieHoehe = () =>
  matchMedia('(width < 64rem)').matches
    ? Math.min(innerHeight, document.getElementById('hilfeblatt')?.getBoundingClientRect().top ?? innerHeight)
    : innerHeight;

/**
 * Seite, von der man ins Regal kommt: Dort steht dann ihr Kapitel obenauf. Gemerkt wird sie, solange das Fenster offen ist.
 */
const VON = 'igmg-hilfe-von';
export const merkeHerkunft = (pfad: string) => {
  try {
    sessionStorage.setItem(VON, pfad);
  } catch {
    // dann fehlt der Vorschlag im Regal
  }
};
export const herkunft = (): string | null => {
  try {
    return sessionStorage.getItem(VON);
  } catch {
    return null;
  }
};

/** Sternchen auf der Seite: Escape räumt zuerst sie weg, dann erst das Blatt */
let aufraeumen: (() => void) | undefined;
export const merkeSterne = (weg: (() => void) | undefined) => {
  aufraeumen = weg;
};
export function raeumeSterne(): boolean {
  if (!aufraeumen) return false;
  aufraeumen();
  return true;
}

/** „?“ öffnet das Blatt; wer das nicht möchte, schaltet es im Blatt ab (WCAG 2.1.4) */
const TASTE = 'igmg-hilfe-taste';
export const tasteAn = () => {
  try {
    return localStorage.getItem(TASTE) !== 'aus';
  } catch {
    return true;
  }
};
export const schalteTaste = (an: boolean) => {
  try {
    if (an) localStorage.removeItem(TASTE);
    else localStorage.setItem(TASTE, 'aus');
  } catch {
    // ohne Speicher bleibt sie an
  }
};
