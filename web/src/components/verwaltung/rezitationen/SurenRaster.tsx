import { AudioLines, Circle, CircleCheck, ListChecks, type LucideIcon } from 'lucide-react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Klappe } from '@/components/verwaltung/Klappe';
import { cn } from '@/lib/utils';
import type { SurenStand, SurenStufe } from '@/server/queries/verwaltung/rezitationen';

const STUFEN: readonly SurenStufe[] = ['leer', 'audio', 'verse', 'fertig'];
const ICON: Record<SurenStufe, LucideIcon> = { leer: Circle, audio: AudioLines, verse: ListChecks, fertig: CircleCheck };
const TON: Record<SurenStufe, string> = {
  leer: 'bg-gruen-100 text-tinte',
  audio: 'bg-gold text-gruen-950',
  verse: 'bg-tuerkis-hell text-gruen-950',
  fertig: 'bg-gruen-950 text-weiss',
};

/** Empfohlene Reihenfolge (ADR 0029): Al-Fatiha, dann Cüz 30 (Suren 78–114). */
export const ZUERST = [1, ...Array.from({ length: 37 }, (_, i) => 78 + i)];
/** Reihenfolge der Werkstatt-Navigation: erst die Empfehlung, dann 2–77. */
export const REIHENFOLGE = [...ZUERST, ...Array.from({ length: 76 }, (_, i) => 2 + i)];

/**
 * Suren-Raster einer Rezitation (H-Q05): je Sure ein Stern mit Nummer und Stand (Farbe, Symbol und Text – nie Farbe allein) und Link
 * in die Werkstatt. Zuerst Al-Fatiha und Cüz 30, die übrigen Suren zum Aufklappen.
 */
export async function SurenRaster({ id, suren }: { id: string; suren: SurenStand[] }) {
  const t = await getTranslations('verwaltung.rezitationen.raster');
  const je = new Map(suren.map((s) => [s.nr, s]));
  const feld = (nr: number) => {
    const s = je.get(nr);
    if (!s) return null;
    const Icon = ICON[s.stufe];
    return (
      <li key={nr}>
        <NextLink
          href={`/verwaltung/rezitationen/${id}/abgleich/${nr}`}
          aria-label={t('oeffnen', { nr, name: s.umschrift, stand: t(`stufe.${s.stufe}`) })}
          className="group flex min-h-16 items-center gap-3 py-1.5 text-tinte no-underline"
        >
          <span
            aria-hidden
            className={cn(
              'grid size-14 shrink-0 place-items-center font-display text-18 leading-none font-bold tabular-nums transition-colors duration-(--dauer-rueckmeldung) sternform group-hover:bg-koralle group-hover:text-weiss',
              TON[s.stufe],
            )}
          >
            {nr}
          </span>
          <span className="flex min-w-0 flex-col items-start gap-0.5 leading-tight">
            <span className="max-w-full truncate font-bold decoration-koralle decoration-2 underline-offset-4 group-hover:underline">
              {s.umschrift}
            </span>
            <Icon aria-hidden className={cn('size-5', s.stufe === 'leer' ? 'text-tinte-3' : 'text-gruen-700')} />
          </span>
        </NextLink>
      </li>
    );
  };
  const liste = (nummern: number[]) => (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-1 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">{nummern.map(feld)}</ul>
  );
  const weitere = REIHENFOLGE.filter((nr) => !ZUERST.includes(nr));
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <ul aria-label={t('legende')} className="flex flex-wrap gap-x-4 gap-y-2 text-16">
          {STUFEN.map((s) => {
            const Icon = ICON[s];
            return (
              <li key={s} className="flex items-center gap-2">
                <span className={cn('grid size-9 place-items-center sternform', TON[s])}>
                  <Icon aria-hidden className="size-4" />
                </span>
                {t(`stufe.${s}`)}
              </li>
            );
          })}
        </ul>
      </div>
      <div className="flex flex-col gap-3">
        <h3 className="text-20 font-bold">{t('zuerst')}</h3>
        {liste(ZUERST)}
      </div>
      <Klappe
        titel={t('weitere')}
        kopfKlasse="min-h-14 font-display text-20"
        className="border-y border-rand py-1"
        open={weitere.some((nr) => (je.get(nr)?.stufe ?? 'leer') !== 'leer') || undefined}
      >
        <div className="py-3">{liste(weitere)}</div>
      </Klappe>
    </div>
  );
}
