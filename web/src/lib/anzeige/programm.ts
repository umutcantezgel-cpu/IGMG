import type { Mehrsprachig } from '@/lib/db/schema/typen';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import type { BesondererSchluessel } from '@/lib/kalender/besondere-tage';
import type { AnzeigeFolie } from './folien';
import { aktiveFolien, type FolieZeitplan } from './plan';

/**
 * Das Programm des Foyer-Bildschirms (ADR 0055, Welle 11): Folien, die niemand anlegen muss. Der Server liefert den Stoff für
 * die nächsten Wochen (`server/queries/anzeige.ts`: veröffentlichte Termine, besondere Tage, QR-Code), welche Folien daraus gerade gelten,
 * rechnet der Bildschirm an der Uhrzeit – so stimmen „Heute“ und „Noch 12 Tage“ auch nach Tagen ohne Netz, und alle Bildschirme
 * zeigen dasselbe. Reine Funktionen, auch im Browser.
 */

/** Farbfamilie der Fliese; dieselbe wie im Veranstaltungskalender der Website */
export type TerminTon = 'gruen' | 'kt' | 'gt' | 'kgt' | 'bunt';

export type ProgrammVeranstaltung = {
  titel: Mehrsprachig;
  ort: Mehrsprachig | null;
  ton: TerminTon;
  /** wöchentliche und tägliche Treffen; alles andere ist ein besonderer Termin und darf früher hängen */
  serie: boolean;
  bild: { url: string; breite: number; hoehe: number } | null;
  fliese: string;
};
export type Vorkommen = { kennung: string; beginn: string; ende: string | null; ganztaegig: boolean };
export type ProgrammTag = {
  schluessel: BesondererSchluessel | null;
  titel: Mehrsprachig | null;
  datum: string;
  tage: number;
  /** Nächte (Kandil) beginnen am Abend des genannten Tages */
  abend: boolean;
  vorlaeufig: boolean;
};
export type ProgrammCode = { adresse: string; pfad: string; groesse: number; fliese: string };

export type AnzeigeProgramm = {
  veranstaltungen: Record<string, ProgrammVeranstaltung>;
  /** alle Vorkommen der nächsten Wochen, nach Beginn */
  vorkommen: Vorkommen[];
  tage: ProgrammTag[];
  code: ProgrammCode | null;
  /** feines Liniennetz für Bühnen ohne Fliese */
  netz: string;
};

export type Termin = Vorkommen & Omit<ProgrammVeranstaltung, 'fliese'> & { abstand: number; laeuft: boolean };

export type ProgrammFolie = { id: string } & (
  | { art: 'termin'; termin: Termin; fliese: string }
  | { art: 'termine'; spanne: 'heute' | 'woche' | 'tage'; termine: Termin[]; weitere: number; fliese: string }
  | { art: 'tag'; tag: ProgrammTag; abstand: number; fliese: string }
  | { art: 'code'; code: ProgrammCode; fliese: string }
);
export type Folie = (AnzeigeFolie | ProgrammFolie) & { id: string };

const STUNDE = 3_600_000;
const TAG = 24 * STUNDE;
/** Zeilen einer Liste: mehr ist aus acht Metern nicht zu lesen */
export const ZEILEN = 5;

/** Kalendertage zwischen zwei Daten (JJJJ-MM-TT) */
export function tageBis(von: string, bis: string): number {
  return Math.round((Date.parse(`${bis}T12:00:00Z`) - Date.parse(`${von}T12:00:00Z`)) / TAG);
}

/** Ohne Ende gilt ein Termin eine Stunde lang als laufend, ein ganztägiger bis Mitternacht. */
function ende(v: Vorkommen): number {
  return v.ende ? Date.parse(v.ende) : Date.parse(v.beginn) + (v.ganztaegig ? TAG : STUNDE);
}

/** Folien des Programms zu diesem Zeitpunkt, in der Reihenfolge der Runde; der QR-Code steht immer am Schluss. */
export function programmFolien(p: AnzeigeProgramm, jetzt: Date): ProgrammFolie[] {
  const t = jetzt.getTime();
  const heute = berlinerDatum(jetzt);
  const kommend = p.vorkommen
    .filter((v) => ende(v) > t && p.veranstaltungen[v.kennung])
    .map((v): Termin => {
      const { fliese: _, ...angaben } = p.veranstaltungen[v.kennung];
      const beginn = Date.parse(v.beginn);
      return { ...angaben, ...v, abstand: Math.max(0, tageBis(heute, berlinerDatum(new Date(beginn)))), laeuft: beginn <= t };
    });
  const plakat = (id: string, termin: Termin): ProgrammFolie => ({
    id,
    art: 'termin',
    termin,
    fliese: p.veranstaltungen[termin.kennung].fliese,
  });
  const liste = (spanne: 'heute' | 'woche' | 'tage', termine: Termin[]): ProgrammFolie => ({
    id: `programm-${spanne === 'heute' ? 'heute' : 'woche'}`,
    art: 'termine',
    spanne,
    termine: termine.slice(0, ZEILEN),
    weitere: Math.max(0, termine.length - ZEILEN),
    fliese: p.netz,
  });

  const folien: ProgrammFolie[] = [];
  const naechster = kommend[0];
  if (naechster) folien.push(plakat('programm-naechster', naechster));

  const amTag = kommend.filter((v) => v.abstand === 0);
  if (amTag.length > 1) folien.push(liste('heute', amTag));

  const tag = p.tage.find((d) => tageBis(heute, d.datum) + d.tage > 0);
  if (tag) folien.push({ id: 'programm-tag', art: 'tag', tag, abstand: Math.max(0, tageBis(heute, tag.datum)), fliese: p.netz });

  // Ein einmaliger Termin hängt schon Wochen vorher, so wie ein Plakat
  const besonders = kommend.find((v) => !v.serie && v.kennung !== naechster?.kennung);
  if (besonders) folien.push(plakat('programm-besonders', besonders));

  // Jede Veranstaltung einmal, auch wenn sie täglich stattfindet
  const tage = kommend.filter((v, i) => v.abstand < 7 && kommend.findIndex((w) => w.kennung === v.kennung) === i);
  if (tage.length > 1 && tage.some((v) => v.abstand > 0)) {
    const wochentag = (new Date(`${heute}T12:00:00Z`).getUTCDay() + 6) % 7;
    folien.push(liste(tage.every((v) => v.abstand <= 6 - wochentag) ? 'woche' : 'tage', tage));
  }

  if (p.code) folien.push({ id: 'programm-code', art: 'code', code: p.code, fliese: p.code.fliese });
  return folien;
}

/**
 * Eine Runde: die gepflegten Folien in ihrer Reihenfolge, dazwischen gleichmäßig verteilt das Programm, am Ende der QR-Code.
 * Das Ergebnis trägt den Zeitplan der Runde (`reihenfolge`), damit `anzeigeZustand` weiter allein entscheidet, was läuft.
 */
export function runde(eigene: readonly AnzeigeFolie[], programm: AnzeigeProgramm | undefined, jetzt: Date): (Folie & FolieZeitplan)[] {
  const gepflegt = aktiveFolien(eigene, jetzt) as AnzeigeFolie[];
  const eigenes = programm ? programmFolien(programm, jetzt) : [];
  const code = eigenes.filter((f) => f.art === 'code');
  const rest = eigenes.filter((f) => f.art !== 'code');
  const folge: Folie[] = [];
  for (let i = 0, j = 0; i < gepflegt.length || j < rest.length;) {
    // Wer im Verhältnis weiter zurückliegt, ist dran; bei Gleichstand die gepflegte Folie
    if (j >= rest.length || (i < gepflegt.length && i * rest.length <= j * gepflegt.length)) folge.push(gepflegt[i++]);
    else folge.push(rest[j++]);
  }
  return [...folge, ...code].map((f, n) => ({ ...f, von: null, bis: null, wochentage: [], reihenfolge: n }));
}
