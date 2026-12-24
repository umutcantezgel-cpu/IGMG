import type { RichtungId } from '../kurse';
import { profilBereich, type Speicher } from '../lokal/db';
import { ladePaketGeprueft, ladeVerzeichnis, type Pruefung } from '../lokal/vorrat';

/**
 * Kennengelernte arabische Buchstaben (Welle 23): Es gibt dafür keinen eigenen Speicher. Sie folgen aus den geschafften
 * Lektionen des Schrift-Vorkurses und den Buchstaben, um die es in deren Aufgaben ging (`ziel` der Aufgaben `schrift_ar`).
 * „Kennengelernt“, nie „gekonnt“: Gezählt wird, was vorkam, nicht, wie sicher es sitzt.
 */
type Schriftlektion = { schluessel: string; aufgaben: readonly { typ: string; ziel?: unknown }[] };

const SCHRIFTKURSE = ['ar-aus-de', 'ar-aus-tr'] as const satisfies readonly RichtungId[];
/** Einheit des Schrift-Vorkurses und ihre Lektionen (`ar.a1.e00-de`, `ar-aus-de.a1.e00-de.l01`) */
const VORKURS = /\.e00(?![0-9])/;

const nurAufgaben: Pruefung<readonly Schriftlektion[]> = (roh) => {
  const l = (roh as { lektionen?: unknown } | null)?.lektionen;
  return Array.isArray(l) && l.every((x: Partial<Schriftlektion> | null) => typeof x?.schluessel === 'string' && Array.isArray(x.aufgaben))
    ? (l as Schriftlektion[])
    : null;
};

/** Buchstaben (Slugs wie in `lib/elifbe`) der geschafften Lektionen, jeder einmal, in der Reihenfolge des Kurses. Rein. */
export function buchstabenAus(lektionen: readonly Schriftlektion[], geschafft: ReadonlySet<string>): string[] {
  return [
    ...new Set(
      lektionen
        .filter((l) => geschafft.has(l.schluessel))
        .flatMap((l) => l.aufgaben.flatMap((a) => (a.typ === 'schrift_ar' && typeof a.ziel === 'string' ? [a.ziel] : []))),
    ),
  ];
}

/** Kennengelernte Buchstaben je Arabischkurs; leer, solange dort keine Vorkurs-Lektion geschafft ist (dann ohne Abruf). */
export async function ladeBuchstaben(sp: Speicher, profil: string): Promise<Map<RichtungId, string[]>> {
  const lektionen = await sp.alle('lektionen', profilBereich(profil));
  const je = new Map<RichtungId, string[]>();
  for (const kurs of SCHRIFTKURSE) {
    const geschafft = new Set(lektionen.filter((l) => l.kurs === kurs && VORKURS.test(l.lektion)).map((l) => l.lektion));
    if (!geschafft.size) continue;
    const v = await ladeVerzeichnis(kurs).catch(() => null);
    const einheit = v?.einheiten.find((e) => VORKURS.test(e.schluessel));
    const inhalt = einheit ? await ladePaketGeprueft(sp, kurs, einheit, nurAufgaben).catch(() => null) : null;
    const slugs = buchstabenAus(inhalt ?? [], geschafft);
    if (slugs.length) je.set(kurs, slugs);
  }
  return je;
}
