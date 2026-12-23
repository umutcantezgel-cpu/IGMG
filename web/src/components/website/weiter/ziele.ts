import type { DingName } from '../ornament/Dinge';
import type { FliesenTon } from '../ornament/Fliese';
import type * as Gegenstaende from './Gegenstaende';

/** Bogen der Tür (`haus.css`) */
export type Torform = 'tor-kiel' | 'tor-faecher' | 'tor-stufen' | 'tor-rund';
/** Holz und Glasur der Flügel (`gabe.css`) */
export type Tuerton = 'tanne' | 'zypresse' | 'salbei' | 'minze' | 'bolus' | 'nuss' | 'kt' | 'gt' | 'kgt';
/** Wandfarbe des Raums dahinter: Alle Farben des Gegenstands stehen darauf */
export type Raumton = 'lampe' | 'minze' | 'gold' | 'salbei' | 'zypresse';
export type Tuerziel = {
  /** Zeichnung aus dem Bilderschatz oder eine der eigenen */
  ding: DingName | keyof typeof Gegenstaende;
  tuer: Tuerton;
  raum: Raumton;
  form?: Torform;
  /** Fliesen der Wand; ohne Angabe die des Bereichs */
  wand?: FliesenTon;
};

/**
 * Was hinter der Tür steht (ADR 0055, Welle 13), je Menüpunkt: sein Gegenstand, dazu ein Türblatt, von dem er sich abhebt. Kein Ziel sieht
 * aus wie sein Nachbar im Menü. Die Organisationen tragen Bogen und Farbe ihres Tors (`organisation/handwerk`).
 */
export const TUERZIELE: Record<string, Tuerziel> = {
  // Moschee
  'ueber-uns': { ding: 'tee', tuer: 'salbei', raum: 'lampe' },
  vorstand: { ding: 'diwan', tuer: 'nuss', raum: 'lampe' },
  projekte: { ding: 'plan', tuer: 'zypresse', raum: 'gold' },
  veranstaltungen: { ding: 'zelt', tuer: 'bolus', raum: 'gold' },
  nachrichten: { ding: 'aushang', tuer: 'minze', raum: 'lampe' },
  'unser-jahr': { ding: 'jahresrad', tuer: 'salbei', raum: 'minze' },
  spenden: { ding: 'sadakastein', tuer: 'tanne', raum: 'zypresse' },
  newsletter: { ding: 'brief', tuer: 'minze', raum: 'zypresse' },
  kontakt: { ding: 'briefkasten', tuer: 'bolus', raum: 'minze' },
  igmg: { ding: 'teller', tuer: 'nuss', raum: 'gold' },
  // Islam
  gebetszeiten: { ding: 'uhr', tuer: 'salbei', raum: 'lampe' },
  quran: { ding: 'buch', tuer: 'tanne', raum: 'minze' },
  hadith: { ding: 'handschrift', tuer: 'nuss', raum: 'lampe' },
  kalender: { ding: 'kalender', tuer: 'minze', raum: 'salbei' },
  ramadan: { ding: 'datteln', tuer: 'bolus', raum: 'lampe' },
  'hadsch-umra': { ding: 'koffer', tuer: 'tanne', raum: 'gold' },
  hatim: { ding: 'baende', tuer: 'salbei', raum: 'minze' },
  'islamisches-wissen': { ding: 'regal', tuer: 'nuss', raum: 'lampe' },
  tesbih: { ding: 'gebetskette', tuer: 'minze', raum: 'lampe' },
  muster: { ding: 'sternfliese', tuer: 'bolus', raum: 'minze' },
  astrolabium: { ding: 'astrolab', tuer: 'nuss', raum: 'minze' },
  // Nicht im Menü, nur im eigenen Seitenkopf
  'hadith-auswahl': { ding: 'handschrift', tuer: 'bolus', raum: 'minze' },
  grusskarte: { ding: 'brief', tuer: 'nuss', raum: 'lampe' },
  // Bildung
  lernen: { ding: 'tafel', tuer: 'nuss', raum: 'minze' },
  elifbe: { ding: 'kloetze', tuer: 'bolus', raum: 'lampe' },
  korankurse: { ding: 'lesepulte', tuer: 'tanne', raum: 'minze' },
  voranmeldung: { ding: 'klemmbrett', tuer: 'zypresse', raum: 'gold' },
  'moschee-entdecken': { ding: 'gebetsraum', tuer: 'tanne', raum: 'lampe' },
  fliesenwerkstatt: { ding: 'mosaik', tuer: 'minze', raum: 'salbei' },
  ramadankalender: { ding: 'laterne', tuer: 'bolus', raum: 'gold' },
  urkunde: { ding: 'klemmbrett', tuer: 'nuss', raum: 'minze' },
  // Organisationen
  'ana-teskilati': { ding: 'brunnen', tuer: 'tanne', raum: 'lampe', wand: 'gruen' },
  'kadin-teskilati': { ding: 'granatzweig', tuer: 'kt', raum: 'lampe', form: 'tor-faecher', wand: 'kt' },
  'genclik-teskilati': { ding: 'rucksack', tuer: 'gt', raum: 'gold', form: 'tor-stufen', wand: 'gt' },
  'kadin-genclik-teskilati': { ding: 'ebru', tuer: 'kgt', raum: 'lampe', form: 'tor-rund', wand: 'kgt' },
  organisationen: { ding: 'vierTore', tuer: 'nuss', raum: 'minze' },
};
/** Seiten aus dem Menü der Verwaltung ohne eigene Zeichnung */
export const OHNE_ZEICHNUNG: Tuerziel = { ding: 'tuer', tuer: 'tanne', raum: 'minze' };
