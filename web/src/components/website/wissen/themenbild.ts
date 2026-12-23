import type { DingName } from '@/components/website/ornament/Dinge';

/**
 * Zu jedem Thema ein Gegenstand (ADR 0055, Welle 13). Nur Dinge des Alltags, keine Aussage über den Inhalt. Für „Allah“ gibt es
 * bewusst kein Ding: Dort steht reine Geometrie, ebenso bei Themen, die später dazukommen.
 */
const DING: Partial<Record<string, DingName>> = {
  fivestoesarz: 'saeulen',
  mosque: 'gebetsraum',
  jihad: 'weg',
  worship: 'teppich',
  faith: 'laterne',
  islam: 'tuer',
  quran: 'buch',
  prophet: 'handschrift',
  sunnah: 'datteln',
  community: 'tee',
  ummah: 'kompass',
  'hajj-umrah': 'koffer',
  'islamic-calendar': 'kalender',
  'zakat-fitra-qurban': 'sadakastein',
  'friday-prayer': 'kanzel',
};

/** Das Ding eines Themas; ohne Eintrag `null` (dann die Fliese) */
export function dingFuerThema(slug: string): DingName | null {
  return DING[slug] ?? null;
}
