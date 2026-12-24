import type gebetszeiten from '../../../../../messages/bereiche/gebetszeiten.json';

/** Texte der Freitagspause als rohe Vorlagen (`{n}`, `{zeit}` …); `satz` und `hinweis` je nachdem, ob eine Freitagszeit gepflegt ist */
type Roh = (typeof gebetszeiten)['de']['gebetszeiten']['freitagspause'];
export type FreitagspauseTexte = Omit<Roh, 'marke' | 'text' | 'satzFest' | 'hinweisFest'>;
