'use server';

import { refresh } from 'next/cache';
import { z } from 'zod';
import { inhaltGeaendert } from '@/lib/cache/aktualisieren';
import { TAG } from '@/lib/cache/tags';
import { type Absage, sageAb, sageZu, type Zusage } from '@/lib/ehrenamt/dienst';
import { funktionAn } from '@/lib/funktionen';
import { hatZugang, verlangeKontenAktion } from '@/lib/konto/zugang';
import { verlangeKontoRecht } from '@/lib/rechte/gemeinde';
import { KeinRecht } from '@/lib/rechte/pruefe';

/**
 * Zusagen und Absagen an der Dienstwand in „Mein Bereich“ (Ehrenamt). Ein Formular je Dienst, das auch ohne Skript geht. Wer
 * zusagt, steht in der Sitzung, nie im Formular; Kinderkonten übernehmen keine Dienste.
 */
export type DienstAntwort = {
  /** zählt jede Antwort, damit auch zweimal dieselbe als neu gilt */
  nr: number;
  will?: 'zu' | 'ab';
  ergebnis?: Zusage | Absage | 'fehler';
  fehler?: 'keinRecht';
};

const eingabe = z.object({ dienstId: z.uuid(), will: z.enum(['zu', 'ab']) });

export async function schalteDienst(vorher: DienstAntwort, fd: FormData): Promise<DienstAntwort> {
  const nr = (vorher.nr || 0) + 1;
  try {
    await verlangeKontenAktion();
    if (!(await funktionAn('ehrenamt'))) throw new KeinRecht();
    const konto = await verlangeKontoRecht();
    if (konto.istKind || !hatZugang(konto)) throw new KeinRecht();
    const { dienstId, will } = eingabe.parse({ dienstId: fd.get('dienstId'), will: fd.get('will') });
    const ergebnis = await (will === 'zu' ? sageZu : sageAb)(dienstId, konto.benutzerId);
    if (ergebnis === 'ok') inhaltGeaendert(TAG.dienste);
    // „Voll“ gehört sofort auf die Wand. Was es für dieses Konto nicht mehr gibt, verschwände dagegen ohne ein Wort: Dann bleibt die
    // Wand stehen, und der Dienst sagt selbst, was los ist
    if (will === 'ab' || !['vorbei', 'abgesagt', 'weg'].includes(ergebnis)) refresh();
    return { nr, will, ergebnis };
  } catch (fehler) {
    if (fehler instanceof KeinRecht) return { nr, ergebnis: 'fehler', fehler: 'keinRecht' };
    // Nur die Art des Fehlers: Die Meldung der Datenbank trägt Kennungen
    console.error('[dienst]', fehler instanceof Error ? fehler.name : 'unbekannt');
    return { nr, ergebnis: 'fehler' };
  }
}
