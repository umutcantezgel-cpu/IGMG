import type { Bereich } from '../navigation';

const GLASUREN: Partial<Record<Bereich, string>> = {
  islam: 'bg-kobalt text-weiss',
  bildung: 'bg-tuerkis text-weiss',
  organisationen: 'bg-koralle text-weiss',
};

/** Glasur eines Bereichs in den Menüs, dieselbe wie in „Weiter mit“; Moschee und alles ohne eigene Farbe grün */
export const menueGlasur = (bereich: Bereich) => GLASUREN[bereich] ?? 'bg-gruen-950 text-weiss';
