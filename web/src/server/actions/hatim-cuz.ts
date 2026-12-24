'use server';

import { refresh } from 'next/cache';
import { z } from 'zod';
import { inhaltGeaendert } from '@/lib/cache/aktualisieren';
import { TAG } from '@/lib/cache/tags';
import { funktionAn } from '@/lib/funktionen';
import { gebeZurueck, markiereGelesen, nimmGelesenZurueck, uebernehmeCuz, type UebernahmeErgebnis } from '@/lib/hatim/dienst';
import type { CuzTat } from '@/lib/hatim/tat';
import { hatZugang, verlangeKontenAktion } from '@/lib/konto/zugang';
import { verlangeKontoRecht } from '@/lib/rechte/gemeinde';
import { KeinRecht } from '@/lib/rechte/pruefe';

/**
 * Cüz übernehmen, als gelesen melden, zurückgeben („Mein Bereich › Hatim“). Ein Formular je Kasten, das auch ohne Skript geht. Wer
 * handelt, steht in der Sitzung, nie im Formular; der Dienst ändert nur Cüz, die diesem Konto gehören. Kinderkonten nehmen nicht
 * teil: Gespeichert wird, wer welchen Cüz liest.
 */
export type CuzAntwort = {
  /** zählt jede Antwort, damit auch zweimal dieselbe als neu gilt */
  nr: number;
  tat?: CuzTat;
  cuz?: number;
  /** `weg`: Der Cüz gehört diesem Konto nicht (mehr) */
  ergebnis?: UebernahmeErgebnis | 'weg' | 'fehler';
  fehler?: 'keinRecht';
};

/** Knopfwert „nimm-7“ */
const eingabe = z.object({
  hatimId: z.uuid(),
  wahl: z
    .string()
    .regex(/^(?:nimm|gelesen|doch|zurueck)-(?:[1-9]|[12]\d|30)$/)
    .transform((w) => {
      const [tat, cuz] = w.split('-');
      return { tat: tat as CuzTat, cuz: Number(cuz) };
    }),
});

const EIGENE = { gelesen: markiereGelesen, doch: nimmGelesenZurueck, zurueck: gebeZurueck };

export async function schalteCuz(vorher: CuzAntwort, fd: FormData): Promise<CuzAntwort> {
  const nr = (vorher.nr || 0) + 1;
  try {
    await verlangeKontenAktion();
    if (!(await funktionAn('hatim'))) throw new KeinRecht();
    const konto = await verlangeKontoRecht();
    if (konto.istKind || !hatZugang(konto)) throw new KeinRecht();
    const {
      hatimId,
      wahl: { tat, cuz },
    } = eingabe.parse({ hatimId: fd.get('hatimId'), wahl: fd.get('wahl') });
    const ergebnis =
      tat === 'nimm'
        ? await uebernehmeCuz(hatimId, cuz, konto.benutzerId)
        : (await EIGENE[tat](hatimId, cuz, konto.benutzerId))
          ? 'ok'
          : 'weg';
    if (ergebnis === 'ok') inhaltGeaendert(TAG.hatimVon(hatimId));
    // Auch ein Nein bringt den Kasten auf den neuesten Stand
    refresh();
    return { nr, tat, cuz, ergebnis };
  } catch (fehler) {
    if (fehler instanceof KeinRecht) {
      // Abgemeldet oder Schalter aus: Neu geladen führt die Seite zur Anmeldung, statt jeden weiteren Tipp abzulehnen
      refresh();
      return { nr, ergebnis: 'fehler', fehler: 'keinRecht' };
    }
    // Nur die Art des Fehlers: Die Meldung der Datenbank trägt Kennungen
    console.error('[hatim]', fehler instanceof Error ? fehler.name : 'unbekannt');
    return { nr, ergebnis: 'fehler' };
  }
}
