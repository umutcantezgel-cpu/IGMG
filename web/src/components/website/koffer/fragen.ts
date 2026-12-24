import type { DingName } from '../ornament/Dinge';

/**
 * Zehn Fragen an die Älteren (Welle 24), je Ding im Koffer eine: von der Ankunft bis zu dem, was bleiben soll. Die Texte stehen in
 * `messages/bereiche/koffer.json` (`fragen.<id>`). `grund` = Farbe der Bühne, auf der das Ding neben seiner Frage steht.
 */
export const FRAGEN = [
  { id: 'fahrkarte', ding: 'fahrkarte', grund: 'bg-salbei' },
  { id: 'schluessel', ding: 'schluessel', grund: 'minzbuehne' },
  { id: 'brief', ding: 'brief', grund: 'bg-salbei' },
  { id: 'telefon', ding: 'telefon', grund: 'minzbuehne' },
  { id: 'teppich', ding: 'teppich', grund: 'bg-salbei' },
  { id: 'tee', ding: 'tee', grund: 'minzbuehne' },
  { id: 'topf', ding: 'kessel', grund: 'bg-salbei' },
  { id: 'werkzeug', ding: 'werkzeug', grund: 'minzbuehne' },
  { id: 'foto', ding: 'foto', grund: 'bg-salbei' },
  { id: 'notizbuch', ding: 'notizbuch', grund: 'minzbuehne' },
] as const satisfies readonly { id: string; ding: DingName; grund: string }[];

export type FrageId = (typeof FRAGEN)[number]['id'];

/** Was jemand zu einer Frage notiert hat; leere Felder fehlen */
export type Notiz = { jahr?: string; ort?: string; text?: string };
export type Kofferinhalt = Partial<Record<FrageId, Notiz>>;

/** Nur in diesem Browser; nichts davon geht von selbst irgendwohin */
export const KOFFER_SPEICHER = 'igmg-koffer';
export const FELDLAENGE = { jahr: 20, ort: 60, text: 500 } as const;

/** Steht im HTML hinter dem Koffer: Was schon erzählt ist, hat seine Farbe, bevor etwas gezeichnet wird. */
export const KOFFER_VORAB = `(function(){try{document.currentScript.parentElement.dataset.da=Object.keys(JSON.parse(localStorage.getItem('${KOFFER_SPEICHER}')||'{}')).join(' ')}catch(e){}})()`;
