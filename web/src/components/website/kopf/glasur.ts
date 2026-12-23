import type { Bereich } from '../navigation';

const GLASUREN: Partial<Record<Bereich, string>> = {
  islam: 'bg-zypresse text-weiss',
  bildung: 'bg-salbei text-weiss',
  organisationen: 'bg-gruen-800 text-weiss',
};

/** Glasur eines Bereichs in den Menüs, dieselbe wie in „Weiter mit“; Moschee und alles ohne eigene Farbe grün */
export const menueGlasur = (bereich: Bereich) => GLASUREN[bereich] ?? 'bg-gruen-950 text-weiss';
