'use server';

import type { ReactNode } from 'react';
import { Bloecke } from '@/components/website/bloecke/Bloecke';
import { ladeBilder } from '@/lib/medien/bild';
import { KeinRecht, organisationsFilter, verlangeRecht } from '@/lib/rechte/pruefe';
import { gueltigeBloecke, medienIdsAus, type Block } from '@/lib/validierung/bloecke';
import { ladeDateien } from '@/server/queries/seiten';

/** Ein Baustein, wie ihn die Website zeigt; `null`, solange noch etwas fehlt */
export type BausteinBlick = { id: string; blick: ReactNode };

const SPRACHEN = ['de', 'tr', 'en'] as const;

/** Ein leerer Text-Baustein ist gültig, auf der Seite aber unsichtbar */
const istLeer = (b: Block) => b.typ === 'text' && !/"type":"(text|image)"/.test(JSON.stringify(b.inhalt));

/**
 * Vorschau neben dem Seiten-Editor (ADR 0055): zeichnet einzelne, noch nicht gespeicherte Bausteine mit der Ausgabe der
 * öffentlichen Seite. Es wird nichts geschrieben. Recht wie beim Bearbeiten (Sitzung, zweiter Faktor, Rolle); die Bausteine
 * laufen durch dasselbe Schema wie beim Speichern.
 */
export async function zeigeBausteine(roh: unknown, wunsch: unknown): Promise<BausteinBlick[]> {
  const a = await verlangeRecht('seite.lesen');
  if (organisationsFilter(a.rollen, 'seite.bearbeiten')?.length === 0) throw new KeinRecht();
  const sprache = SPRACHEN.find((s) => s === wunsch) ?? 'de';
  const bloecke = gueltigeBloecke(roh).filter((b) => !istLeer(b));
  const ids = medienIdsAus(bloecke);
  const [bilder, dateien] = await Promise.all([ladeBilder(ids.bilder), ladeDateien(ids.dateien)]);
  return bloecke.map((b) => ({ id: b.id, blick: <Bloecke bloecke={[b]} sprache={sprache} bilder={bilder} dateien={dateien} /> }));
}
