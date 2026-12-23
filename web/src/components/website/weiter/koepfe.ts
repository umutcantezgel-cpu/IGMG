import { stern } from '@/lib/ornament/stern';

/** Umriss der Öffnung: osmanischer Kielbogen, flacher Spitzbogen, Hufeisen, Bursa-Bogen, Zwillingsbogen, Rundfenster, Sternfenster */
export type Bogenform = 'kiel' | 'spitz' | 'hufeisen' | 'bursa' | 'doppel' | 'rund' | 'stern';
export type Kopfszene = {
  form: Bogenform;
  /** `stein`: schmales Gewände; `ablaq`: Keilsteine in zwei Farben; `portal`: hohe Platte mit Zwickeln und Gesims */
  rahmen: 'stein' | 'ablaq' | 'portal';
  /** Wo der Gegenstand steht: im Raum, vor dem Bogen, als Einbau über die ganze Öffnung oder an der Kette */
  platz: 'drin' | 'davor' | 'voll' | 'haengt';
  /**
   * Woher das Licht kommt: Fenster gegenüber (Sonnenfleck mit Sprossen), Holzgitter, Glaslampe, tief stehende Sonne, Strahlenkranz,
   * die offene Tür oder schräg von draußen auf den Einbau
   */
  licht: 'fenster' | 'gitter' | 'lampe' | 'sonne' | 'strahlen' | 'tuer' | 'schraeg';
  /** Die folgende Fläche schiebt sich über den Fuß des Kopfs: um so viel höher steht alles (rem, Telefon und Rechner) */
  verdeckt?: readonly [number, number];
};

/** Öffnung in einem Feld von 100 Einheiten Breite; die Schenkel laufen nach unten aus dem Kopf hinaus */
export const OEFFNUNG: Record<Bogenform, string> = {
  kiel: 'M0 320V46C0 30 13 19 29 13.500C40 9.700 47 6 50 0c3 6 10 9.700 21 13.500C87 19 100 30 100 46V320z',
  spitz: 'M0 320V52C0 31 15 17 50 0C85 17 100 31 100 52V320z',
  hufeisen: 'M8 320V83.100A50 50 0 1 1 92 83.100V320z',
  bursa: 'M0 320V30A24 24 0 0 0 24 6H76A24 24 0 0 0 100 30V320z',
  doppel: 'M0 320V36C0 20 11 12 23 0C35 12 46 20 46 36V320zM54 320V36C54 20 65 12 77 0C89 12 100 20 100 36V320z',
  rund: 'M50 0A50 50 0 0 1 50 100A50 50 0 0 1 50 0z',
  stern: stern(8, 54, 41.3).replace(/^M(-?[\d.]+) ?(-?[\d.]+)/, (_, x, y) => `M${+x + 50} ${+y + 50}`),
};

/**
 * Bogen im Seitenkopf (ADR 0055, Welle 15), je Menüpunkt: Gegenstand, Holz und Raumfarbe stehen in `ziele.ts`, hier stehen
 * Umriss, Mauer, Standort und Licht. Keine zwei Seiten eines Bereichs gleichen sich.
 */
export const KOPFSZENEN: Record<string, Kopfszene> = {
  // Moschee
  'ueber-uns': { form: 'kiel', rahmen: 'stein', platz: 'drin', licht: 'tuer' },
  vorstand: { form: 'doppel', rahmen: 'stein', platz: 'davor', licht: 'gitter' },
  veranstaltungen: { form: 'hufeisen', rahmen: 'ablaq', platz: 'davor', licht: 'sonne', verdeckt: [0, 1.5] },
  nachrichten: { form: 'bursa', rahmen: 'portal', platz: 'drin', licht: 'schraeg' },
  'unser-jahr': { form: 'rund', rahmen: 'stein', platz: 'voll', licht: 'strahlen' },
  kontakt: { form: 'spitz', rahmen: 'portal', platz: 'davor', licht: 'tuer', verdeckt: [1.25, 1.5] },
  igmg: { form: 'spitz', rahmen: 'ablaq', platz: 'drin', licht: 'strahlen' },
  // Islam
  quran: { form: 'spitz', rahmen: 'ablaq', platz: 'davor', licht: 'lampe' },
  hadith: { form: 'spitz', rahmen: 'portal', platz: 'drin', licht: 'gitter', verdeckt: [2, 4] },
  kalender: { form: 'bursa', rahmen: 'stein', platz: 'drin', licht: 'fenster' },
  hatim: { form: 'kiel', rahmen: 'stein', platz: 'voll', licht: 'schraeg' },
  'hadsch-umra': { form: 'hufeisen', rahmen: 'stein', platz: 'davor', licht: 'tuer' },
  'islamisches-wissen': { form: 'kiel', rahmen: 'portal', platz: 'voll', licht: 'schraeg' },
  muster: { form: 'stern', rahmen: 'stein', platz: 'davor', licht: 'strahlen' },
  astrolabium: { form: 'rund', rahmen: 'ablaq', platz: 'davor', licht: 'sonne' },
  'hadith-auswahl': { form: 'kiel', rahmen: 'ablaq', platz: 'drin', licht: 'fenster' },
  grusskarte: { form: 'bursa', rahmen: 'portal', platz: 'davor', licht: 'sonne' },
  // Bildung
  urkunde: { form: 'bursa', rahmen: 'ablaq', platz: 'davor', licht: 'fenster' },
  lernen: { form: 'spitz', rahmen: 'stein', platz: 'davor', licht: 'schraeg' },
  korankurse: { form: 'doppel', rahmen: 'portal', platz: 'davor', licht: 'lampe' },
  'moschee-entdecken': { form: 'hufeisen', rahmen: 'portal', platz: 'voll', licht: 'schraeg' },
  ramadankalender: { form: 'kiel', rahmen: 'ablaq', platz: 'haengt', licht: 'lampe' },
};

/**
 * Endet der Bogen auf einem Sims? Immer, wenn der Gegenstand davor steht, und dort, wo der Kopf in Papier ausläuft. Nur vor einer
 * farbigen Fläche (`kante`) oder einem Blatt (`verdeckt`) reicht er bis dahinter.
 */
export const aufSims = (seite: string, kante: boolean): boolean => {
  const szene = KOPFSZENEN[seite];
  return szene?.platz === 'davor' || (!kante && !szene?.verdeckt);
};
