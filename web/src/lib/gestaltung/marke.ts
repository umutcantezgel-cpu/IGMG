import type { OrnamentArt } from '@/lib/ornament/geometrie';

/** Farben der Gestaltung für `/gestaltung` und `scripts/gestaltung/ausgeben.mts`; Werte wie in globals.css (das Skript prüft es). */
export type FarbId = 'kobalt' | 'tuerkis' | 'tuerkis-hell' | 'bolus' | 'gold' | 'tiefgruen' | 'papier';
export const FARBEN = [
  { id: 'kobalt', token: '--color-kobalt', hex: '#19479a', klasse: 'bg-kobalt text-weiss' },
  { id: 'tuerkis', token: '--color-tuerkis', hex: '#08707f', klasse: 'bg-tuerkis text-weiss' },
  { id: 'tuerkis-hell', token: '--color-tuerkis-hell', hex: '#5fcbd6', klasse: 'bg-tuerkis-hell text-gruen-950' },
  { id: 'bolus', token: '--color-koralle', hex: '#b23a1c', klasse: 'bg-koralle text-weiss' },
  { id: 'gold', token: '--color-gold', hex: '#d7ae58', klasse: 'bg-gold text-gruen-950' },
  { id: 'tiefgruen', token: '--color-gruen-950', hex: '#0e3929', klasse: 'bg-gruen-950 text-weiss' },
  { id: 'papier', token: '--color-papier', hex: '#f7fbfb', klasse: 'bg-papier text-gruen-950' },
] as const satisfies readonly { id: FarbId; token: string; hex: string; klasse: string }[];

/**
 * Muster zum Mitnehmen: `sterne` ist die Fliesenwand (Stern im Stern, vier Glasuren im Wechsel), `band` ein Flechtband, das
 * über und unter sich läuft, `felder` ein ausgelegtes Sternnetz.
 */
type Muster =
  | { id: string; bau: 'sterne'; grund: FarbId; sterne: readonly (readonly [FarbId, FarbId])[] }
  | { id: string; bau: 'band'; art: OrnamentArt; grund: FarbId; rand: FarbId; band: FarbId }
  | { id: string; bau: 'felder'; art: OrnamentArt; winkel: number; haupt: FarbId; stern: FarbId; grund: FarbId; fuge: FarbId };
export const MUSTER = [
  {
    id: 'sternwand',
    bau: 'sterne',
    grund: 'kobalt',
    sterne: [
      ['gold', 'kobalt'],
      ['tuerkis-hell', 'papier'],
      ['papier', 'bolus'],
      ['tuerkis', 'gold'],
    ],
  },
  { id: 'flechtband', bau: 'band', art: 'acht', grund: 'bolus', rand: 'tiefgruen', band: 'gold' },
  { id: 'zehnstern', bau: 'felder', art: 'quadrat10', winkel: 54, haupt: 'gold', stern: 'tuerkis-hell', grund: 'tiefgruen', fuge: 'gold' },
  { id: 'holztuer', bau: 'band', art: 'tuer72', grund: 'tuerkis', rand: 'tiefgruen', band: 'papier' },
] as const satisfies readonly Muster[];
