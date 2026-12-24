import 'server-only';
import type { getTranslations } from 'next-intl/server';
import type { Blatttexte, Kapiteltexte } from './texte';

/** Die Texte der Bausteine aus einem Namensraum mit `kapitel` und `blatt` (Verwaltung: `verwaltung.hilfe`) */
type Leser = Pick<Awaited<ReturnType<typeof getTranslations>>, 'raw' | 'has'>;

const roh = (t: Leser, k: string): string => String(t.raw(k));

export const holeKapiteltexte = (t: Leser, sprache = 'de'): Kapiteltexte => ({
  hinweis: roh(t, 'kapitel.hinweis'),
  imBild: roh(t, 'kapitel.imBild'),
  vergroessern: roh(t, 'kapitel.vergroessern'),
  schliessen: roh(t, 'kapitel.schliessen'),
  ...(sprache === 'de' ? {} : { bildDeutsch: roh(t, 'kapitel.bildDeutsch') }),
});

export const holeBlatttexte = (t: Leser): Blatttexte => ({
  band: roh(t, 'blatt.band'),
  schliessen: roh(t, 'blatt.schliessen'),
  groesser: roh(t, 'blatt.groesser'),
  kleiner: roh(t, 'blatt.kleiner'),
  laedt: roh(t, 'blatt.laedt'),
  fehler: roh(t, 'blatt.fehler'),
  nochmal: roh(t, 'blatt.nochmal'),
  zeigen: roh(t, 'blatt.zeigen'),
  wegnehmen: roh(t, 'blatt.wegnehmen'),
  zurStelle: roh(t, 'blatt.zurStelle'),
  // Der Vertrag erlaubt höchstens fünf Ziffern je Bild
  markiert: [0, 1, 2, 3, 4, 5].map((n) => roh(t, `blatt.markiert${n}`)),
  mehr: roh(t, 'blatt.mehr'),
  zurueck: roh(t, 'blatt.zurueck'),
  ganzerBand: roh(t, 'blatt.ganzerBand'),
  taste: roh(t, 'blatt.taste'),
  entwurf: roh(t, 'blatt.entwurf'),
  // Die Verwaltung spricht nur Deutsch
  ...(t.has('blatt.nurDeutsch') ? { nurDeutsch: roh(t, 'blatt.nurDeutsch') } : {}),
});
