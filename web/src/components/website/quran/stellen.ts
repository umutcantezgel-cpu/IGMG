import { useSyncExternalStore } from 'react';
import { fuelle, SPEICHER, type Stelle } from './leser-typen';

/** Beide Stellen als ein stabiler Text (Weiterlesen, Lesezeichen); ohne Speicher leer. */
function liesBeide(): string {
  try {
    return `${window.localStorage.getItem(SPEICHER.weiterlesen) ?? ''}\n${window.localStorage.getItem(SPEICHER.lesezeichen) ?? ''}`;
  } catch {
    return '\n';
  }
}

function abonniere(neu: () => void) {
  window.addEventListener('storage', neu);
  return () => window.removeEventListener('storage', neu);
}

/** Adressen als Muster vom Server (`__s__`, `__n__`), Surennamen als Liste (Umschrift aus der Quelle), Texte als rohe Vorlagen */
export type StellenAngaben = {
  namen: string[];
  pfadSure: string;
  pfadCuz: string;
  texte: { stelle: string; stelleCuz: string };
};
export type StelleAnzeige = { name: string; zeile: string; ziel: string };

/**
 * Letzte Lesestelle und Lesezeichen aus dem Gerät (localStorage), fertig für die Anzeige. Auf dem Server und beim ersten Zeichnen
 * gibt es keine.
 */
export function useStellen({ namen, pfadSure, pfadCuz, texte }: StellenAngaben): { weiter?: StelleAnzeige; zeichen?: StelleAnzeige } {
  const roh = useSyncExternalStore(abonniere, liesBeide, () => null);
  const stelle = (text: string | undefined): StelleAnzeige | undefined => {
    try {
      const s = text ? (JSON.parse(text) as Stelle) : null;
      if (!s || !(s.sure >= 1 && s.sure <= namen.length && s.vers >= 1)) return undefined;
      const { sure, vers, cuz } = s;
      return {
        name: namen[sure - 1],
        zeile: cuz ? fuelle(texte.stelleCuz, { cuz, sure, vers }) : fuelle(texte.stelle, { sure, vers }),
        ziel: cuz ? `${pfadCuz.replace('__n__', String(cuz))}#v${sure}-${vers}` : `${pfadSure.replace('__s__', String(sure))}#v${vers}`,
      };
    } catch {
      return undefined;
    }
  };
  const [weiter, zeichen] = roh?.split('\n') ?? [];
  return { weiter: stelle(weiter), zeichen: stelle(zeichen) };
}
