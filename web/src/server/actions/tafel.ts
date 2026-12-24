'use server';

import { randomUUID } from 'node:crypto';
import { refresh } from 'next/cache';
import { after } from 'next/server';
import { protokolliere } from '@/lib/audit';
import { inhaltGeaendert } from '@/lib/cache/aktualisieren';
import { TAG } from '@/lib/cache/tags';
import { db } from '@/lib/db';
import type { Speise } from '@/lib/ehrenamt/symbole';
import { deckeTafel, setzeTafelAusfall } from '@/lib/ehrenamt/tafel';
import { funktionAn } from '@/lib/funktionen';
import { versendeOffeneMails } from '@/lib/mail/ausgang';
import { type Angemeldet, KeinRecht, verlangeRecht } from '@/lib/rechte/pruefe';
import { tafelDaten, tafelSchema } from '@/lib/validierung/tafel';
import { vorfuehrung } from '@/lib/vorfuehrung/modus';

/**
 * Verwaltung „Tafel decken“ (Welle 30). Recht `ehrenamt.bearbeiten`, Reihenfolge wie in `ehrenamt.ts`: Recht → Schalter → Eingabe
 * prüfen → Speichern mit Sperre und Audit → Seiten auffrischen. Fehler sind Schlüssel unter `verwaltung.tafel.fehler`.
 */
export type TafelZustand = {
  fehler?: string;
  /** Speise, an der es scheitert */
  speise?: Speise;
  gespeichert?: number;
  bescheid?: { personen: number; vorfuehrung: boolean };
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function verlange(): Promise<Angemeldet> {
  const a = await verlangeRecht('ehrenamt.bearbeiten');
  if (!(await funktionAn('ehrenamt'))) throw new KeinRecht();
  return a;
}

/** Decken oder umdecken: je Speise so viele Teller, dazu die mündlichen Zusagen und ein Satz für alle */
export async function speichereTafel(_vorher: TafelZustand, fd: FormData): Promise<TafelZustand> {
  const a = await verlange().catch(() => null);
  if (!a) return { fehler: 'keinRecht' };
  const p = tafelSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { fehler: p.error.issues.some((f) => f.message === 'zuLang') ? 'zuLang' : 'pruefen' };
  const { veranstaltungId, gedeck, hinweis } = tafelDaten(p.data);
  const ergebnis = await db.transaction(async (tx) => {
    const r = await deckeTafel(tx, { veranstaltungId, gedeck, hinweis, neueSerie: randomUUID(), benutzerId: a.benutzerId });
    if (r.ok)
      await protokolliere(
        {
          benutzerId: a.benutzerId,
          aktion: r.neu ? 'inhalt.angelegt' : 'inhalt.geaendert',
          zielTyp: 'tafel',
          zielId: veranstaltungId,
          details: { teller: Object.values(gedeck).reduce((n, g) => n + g.teller, 0) },
        },
        tx,
      );
    return r;
  });
  if (!ergebnis.ok) return { fehler: ergebnis.fehler, speise: ergebnis.speise };
  inhaltGeaendert(TAG.dienste);
  refresh();
  return { gespeichert: Date.now() };
}

/** Die Tafel fällt aus oder findet doch statt; wer etwas mitbringen wollte, bekommt Bescheid */
export async function schalteTafel(_vorher: TafelZustand, fd: FormData): Promise<TafelZustand> {
  const a = await verlange().catch(() => null);
  if (!a) return { fehler: 'keinRecht' };
  const id = String(fd.get('veranstaltungId') ?? '');
  if (!UUID.test(id)) return { fehler: 'nichtGefunden' };
  const aus = fd.get('stand') === 'aus';
  const { geaendert, betroffen } = await db.transaction(async (tx) => {
    const r = await setzeTafelAusfall(tx, id, aus);
    if (r.geaendert)
      await protokolliere(
        { benutzerId: a.benutzerId, aktion: 'inhalt.geaendert', zielTyp: 'tafel', zielId: id, details: { faelltAus: aus } },
        tx,
      );
    return r;
  });
  if (geaendert) inhaltGeaendert(TAG.dienste);
  if (betroffen) after(() => versendeOffeneMails().catch(() => undefined));
  refresh();
  return { gespeichert: Date.now(), ...(betroffen ? { bescheid: { personen: betroffen, vorfuehrung: vorfuehrung() } } : {}) };
}
