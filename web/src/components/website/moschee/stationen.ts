/**
 * Stationen im gezeichneten Gebetsraum (`Raumbild`, 2400 × 1000): Mitte und Ausschnitt der Kamera, dazu der Platz des
 * goldenen Sterns und der Rahmen (x, y, Breite, Höhe) für das Ding allein (`Dingbild`). Reihenfolge wie beim Hineingehen: Hof, Tür,
 * Raum, Wand nach Mekka.
 */
export const RAUM = { b: 2400, h: 1000 } as const;

export const STATIONEN = [
  { id: 'brunnen', x: 232, y: 600, naehe: 2.1, stern: [232, 396], bild: [10, 310, 444, 446] },
  { id: 'tuer', x: 620, y: 520, naehe: 1.9, stern: [620, 372], bild: [470, 240, 300, 710] },
  { id: 'buecher', x: 960, y: 600, naehe: 2.5, stern: [960, 452], bild: [840, 398, 240, 364] },
  { id: 'fenster', x: 1000, y: 260, naehe: 2.5, stern: [1000, 250], bild: [810, 98, 370, 270] },
  { id: 'kuersue', x: 1190, y: 610, naehe: 2.5, stern: [1190, 456], bild: [1050, 378, 232, 398] },
  { id: 'leuchter', x: 1480, y: 170, naehe: 2.2, stern: [1480, 62], bild: [1090, 0, 780, 270] },
  { id: 'mihrab', x: 1480, y: 500, naehe: 1.9, stern: [1480, 322], bild: [1244, 196, 472, 580] },
  { id: 'minbar', x: 1815, y: 440, naehe: 1.6, stern: [1968, 300], bild: [1704, 62, 332, 714] },
  { id: 'mahfil', x: 2215, y: 560, naehe: 2.1, stern: [2215, 428], bild: [2050, 430, 324, 346] },
  { id: 'uhr', x: 2215, y: 240, naehe: 2.8, stern: [2215, 330], bild: [2068, 142, 294, 236] },
  { id: 'teppich', x: 1700, y: 880, naehe: 2.4, stern: [1700, 880], bild: [1200, 772, 430, 228] },
  { id: 'rahle', x: 1130, y: 860, naehe: 3, stern: [1130, 800], bild: [1040, 800, 280, 152] },
] as const;

export type Station = (typeof STATIONEN)[number]['id'];

/** Besuchte Stationen, mit Leerzeichen getrennt, nur in diesem Browser */
export const GLASUR_SPEICHER = 'igmg-raum-besucht';

/**
 * Setzt den Stand der Glasur (`data-glasur`, alle zwölf: `data-ganz`) am umgebenden `.raum`, bevor etwas gezeichnet ist. Ohne
 * Skript oder ohne Speicher fehlt das Attribut, und der ganze Raum steht in Farbe.
 */
export const GLASUR_VORAB = `(function(){try{var r=document.currentScript.parentElement,s=localStorage.getItem('${GLASUR_SPEICHER}')||'';r.dataset.glasur=s;if(s.split(' ').length>=${STATIONEN.length})r.dataset.ganz=''}catch(e){}})()`;
