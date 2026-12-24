import { z } from 'zod';
import { HOECHSTENS_TELLER, type Speise, SPEISEN } from '@/lib/ehrenamt/symbole';
import type { Deckplan } from '@/lib/ehrenamt/tafel';
import { bereinige } from '@/lib/i18n/inhalt';

/**
 * Formular „Tafel decken“ (Welle 30): je Speise `teller-<speise>` und `ohne-<speise>` (mündlich zugesagt), dazu ein freier Satz in
 * bis zu drei Sprachen. Eine fehlende Zahl heißt null Teller.
 */
const zahl = z.preprocess(
  (w) => (w === '' || w == null ? 0 : Number(w)),
  z.number('zahl').int('zahl').min(0, 'zahl').max(HOECHSTENS_TELLER, 'zahl'),
);
const satz = z.string().trim().max(200, 'zuLang').default('');

export const tafelSchema = z
  .object({
    veranstaltungId: z.uuid('ungueltig'),
    hinweisDe: satz,
    hinweisTr: satz,
    hinweisEn: satz,
    ...(Object.fromEntries(SPEISEN.flatMap((s) => [`teller-${s}`, `ohne-${s}`].map((f) => [f, zahl]))) as Record<
      `${'teller' | 'ohne'}-${Speise}`,
      typeof zahl
    >),
  })
  .refine((w) => w.hinweisDe || (!w.hinweisTr && !w.hinweisEn), { path: ['hinweisDe'], message: 'pflicht' });
export type TafelEingabe = z.infer<typeof tafelSchema>;

export function tafelDaten(w: TafelEingabe) {
  return {
    veranstaltungId: w.veranstaltungId,
    hinweis: w.hinweisDe ? bereinige({ de: w.hinweisDe, tr: w.hinweisTr, en: w.hinweisEn }) : null,
    gedeck: Object.fromEntries(SPEISEN.map((s) => [s, { teller: w[`teller-${s}`], ohneKonto: w[`ohne-${s}`] }])) as Deckplan,
  };
}
