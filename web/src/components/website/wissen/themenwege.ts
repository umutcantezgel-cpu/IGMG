import type { NetzwerkSchluessel } from '@/lib/dachverband/netzwerk';
import { OHNE_ZEICHNUNG, TUERZIELE, type Tuerziel } from '../weiter/ziele';
import { dingFuerThema } from './themenbild';

/** Wege von einem Thema weiter (Welle 20): Seiten im Haus als Schlüssel des Menüs (`baueMenues`), Seiten beim Dachverband */
export type Themenwege = { haus: readonly string[]; verband: readonly NetzwerkSchluessel[] };

/** Nur Verweise auf vorhandene Seiten, keine Aussage über das Thema. „Fragen Sie uns“ kommt überall dazu (`Themenbuch`). */
const WEGE: Partial<Record<string, Themenwege>> = {
  allah: { haus: ['quran'], verband: ['islamSchnellErklaert', 'derIslam'] },
  fivestoesarz: { haus: ['gebetszeiten', 'ramadan', 'hadsch-umra'], verband: ['islamSchnellErklaert'] },
  mosque: { haus: ['moschee-entdecken', 'ueber-uns', 'gebetszeiten'], verband: ['struktur'] },
  jihad: { haus: [], verband: ['derIslam', 'islamSchnellErklaert', 'freitagspredigt'] },
  worship: { haus: ['gebetszeiten', 'moschee-entdecken', 'tesbih'], verband: ['islamSchnellErklaert'] },
  faith: { haus: ['quran', 'hadith'], verband: ['islamSchnellErklaert', 'derIslam'] },
  islam: { haus: ['quran', 'moschee-entdecken'], verband: ['islamSchnellErklaert', 'derIslam'] },
  quran: { haus: ['quran', 'elifbe', 'korankurse'], verband: ['qalam'] },
  prophet: { haus: ['hadith'], verband: ['derIslam', 'islamSchnellErklaert'] },
  sunnah: { haus: ['hadith'], verband: ['derIslam', 'islamSchnellErklaert'] },
  community: { haus: ['veranstaltungen', 'projekte', 'ueber-uns'], verband: ['struktur'] },
  ummah: { haus: ['igmg'], verband: ['struktur', 'hasene'] },
  'hajj-umrah': { haus: ['hadsch-umra'], verband: ['reisenWasIstHadsch', 'reisenWasIstUmra', 'umreYoldasim'] },
  'islamic-calendar': { haus: ['kalender', 'ramadan', 'unser-jahr'], verband: ['feste'] },
  'zakat-fitra-qurban': { haus: ['spenden'], verband: ['zakatRechner', 'hasene'] },
  'friday-prayer': { haus: ['gebetszeiten', 'moschee-entdecken'], verband: ['freitagspredigt'] },
};
/** Themen, die in der Verwaltung dazukommen */
const SONST: Themenwege = { haus: [], verband: ['islamSchnellErklaert', 'derIslam'] };

export function wegeFuerThema(slug: string): Themenwege {
  return WEGE[slug] ?? SONST;
}

/** Klappe und Futter der Gegenstände, die kein Menüpunkt zeigt */
const FUTTER: Partial<Record<Tuerziel['ding'], Pick<Tuerziel, 'tuer' | 'raum'>>> = {
  saeulen: { tuer: 'bolus', raum: 'minze' },
  weg: { tuer: 'nuss', raum: 'gold' },
  teppich: { tuer: 'salbei', raum: 'lampe' },
  kompass: { tuer: 'minze', raum: 'zypresse' },
  kanzel: { tuer: 'nuss', raum: 'minze' },
};
const FARBEN = new Map([...Object.values(TUERZIELE)].reverse().map((z) => [z.ding, { tuer: z.tuer, raum: z.raum }]));

/** Was unter der Klappe des Einbands liegt: der Gegenstand des Themas; ohne Gegenstand („Allah“, neue Themen) reine Geometrie */
export function einbandFuerThema(slug: string): Tuerziel {
  const ding = dingFuerThema(slug);
  if (!ding) return { ...OHNE_ZEICHNUNG, ding: 'sternfliese' };
  return { ding, ...(FARBEN.get(ding) ?? FUTTER[ding] ?? { tuer: OHNE_ZEICHNUNG.tuer, raum: OHNE_ZEICHNUNG.raum }) };
}
