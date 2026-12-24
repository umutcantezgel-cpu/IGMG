import { ArrowRight } from 'lucide-react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Fliese, type FliesenTon } from '@/components/website/ornament/Fliese';
import type { VerzeichnisEintrag } from '@/lib/suche/direkt';
import { cn } from '@/lib/utils';

const GLASUR: Record<string, { flaeche: string; ton: FliesenTon }> = {
  islam: { flaeche: 'bg-zypresse', ton: 'zypresse' },
  bildung: { flaeche: 'bg-salbei', ton: 'salbei' },
  organisationen: { flaeche: 'bg-gruen-800', ton: 'koralle' },
};
const MOSCHEE = { flaeche: 'bg-gruen-950', ton: 'gruen' } as const;

const LINK = 'text-weiss no-underline outline-weiss after:absolute after:inset-0 hover:text-weiss';

/**
 * Direkte Ziele der Suche (`direktZiele`): Seiten und Suren, die der Begriff benennt, als glasierte Platten von Rand zu Rand
 * unter der Befehlszeile – jede Seite mit ihrer eigenen Fliese (wie „Weiter mit“), jede Sure mit ihrem Namen in Kufi. Die
 * Platten füllen jede Reihe selbst (flex), ob eine oder sechs; ab drei sind sie am Telefon flacher, damit die Treffer im Text nah bleiben.
 */
export async function Direktziele({ ziele }: { ziele: readonly VerzeichnisEintrag[] }) {
  if (!ziele.length) return null;
  // Eine einzelne Platte füllt die Breite: größer, und ihr Text beginnt auf der Kante des Inhalts
  const einzeln = ziele.length === 1;
  const viele = ziele.length > 2;
  const t = await getTranslations('suche');
  return (
    <nav id="suche-gruppe-direkt" aria-label={t('direkt')} className="flex flex-wrap gap-1.5 border-t-6 border-papier">
      {ziele.map((z) => {
        const glasur = GLASUR[z.bereich ?? ''] ?? MOSCHEE;
        return (
          <div
            key={z.href}
            className={cn(
              'group glanz relative isolate flex grow basis-full items-center gap-6 overflow-clip px-4 text-weiss sm:basis-[calc(50%-0.375rem)]',
              // Vier stehen zwei und zwei, ganz breit alle in einer Reihe
              ziele.length === 4 ? 'wand:basis-[calc(25%-0.75rem)]' : 'lg:basis-[calc(33.33%-0.75rem)]',
              viele ? 'min-h-24 py-3' : 'min-h-36 py-5',
              einzeln ? 'md:min-h-80 md:px-[max(2rem,calc((100vw-var(--container-inhalt))/2+2rem))]' : 'md:min-h-60 md:px-8',
              glasur.flaeche,
            )}
          >
            <div className="flex min-w-0 flex-1 flex-col gap-1 md:gap-2">
              <p
                className={cn(
                  'font-display leading-tight font-bold text-balance break-words',
                  viele ? 'text-24' : 'text-36',
                  einzeln ? 'md:text-display-1' : viele ? 'md:text-36 xl:text-48' : 'md:text-48',
                )}
              >
                <NextLink href={z.href} className={LINK}>
                  {z.titel}
                </NextLink>
              </p>
              <p className="flex items-center gap-3 text-18 text-pretty md:text-20">
                {z.text}
                <ArrowRight
                  aria-hidden
                  className="size-6 shrink-0 motion-safe:transition motion-safe:duration-(--dauer-geste) motion-safe:ease-feder motion-safe:group-hover:translate-x-2"
                />
              </p>
            </div>
            {z.ar ? (
              <p
                lang="ar"
                dir="rtl"
                className={cn(
                  'shrink-0 font-kufi leading-tight font-semibold text-gold',
                  viele ? 'text-36' : 'text-48',
                  einzeln ? 'md:text-buehne md:leading-tight' : 'md:text-anzeige-64',
                )}
              >
                {z.ar}
              </p>
            ) : (
              <div aria-hidden className={cn('absolute inset-y-0 right-0 -z-10 w-2/5 platte-auslauf', !einzeln && 'max-w-72')}>
                {/* Ohne Schlüssel (Termin, Neuigkeit, Thema) die Fliese aus dem letzten Teil der Adresse, wie auf der Seite selbst */}
                <Fliese kennung={z.schluessel ?? z.href.slice(z.href.lastIndexOf('/') + 1)} ton={glasur.ton} className="size-full" />
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
}
