import { ArrowRight } from 'lucide-react';
import NextLink from 'next/link';
import { getLocale, getTranslations } from 'next-intl/server';
import { Fliese, type FliesenTon } from '@/components/website/ornament/Fliese';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import type { DirektZiel } from '@/lib/suche/direkt';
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
 * Platten füllen jede Reihe selbst (flex), ob eine oder sechs.
 */
export async function Direktziele({ ziele }: { ziele: readonly DirektZiel[] }) {
  if (!ziele.length) return null;
  const sprache = (await getLocale()) as Locale;
  // Eine einzelne Platte füllt die Breite: größer, und ihr Text beginnt auf der Kante des Inhalts
  const einzeln = ziele.length === 1;
  const [t, tq] = await Promise.all([getTranslations('suche'), getTranslations('quranSeite')]);
  return (
    <nav aria-label={t('direkt')} className="flex flex-wrap gap-1.5 border-t-6 border-papier">
      {ziele.map((z) => {
        const glasur = z.art === 'seite' ? (GLASUR[z.bereich] ?? MOSCHEE) : MOSCHEE;
        return (
          <div
            key={z.art === 'seite' ? z.href : z.nr}
            className={cn(
              'group glanz relative isolate flex min-h-44 grow basis-full items-center gap-6 overflow-clip px-4 py-6 text-weiss sm:basis-[calc(50%-0.375rem)] lg:basis-[calc(33.33%-0.75rem)]',
              einzeln ? 'md:min-h-80 md:px-[max(2rem,calc((100vw-var(--container-inhalt))/2+2rem))]' : 'md:min-h-60 md:px-8',
              glasur.flaeche,
            )}
          >
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <p
                className={cn(
                  'font-display text-36 leading-tight font-bold text-balance break-words',
                  einzeln ? 'md:text-display-1' : 'md:text-48',
                )}
              >
                {z.art === 'seite' ? (
                  <NextLink href={z.href} className={LINK}>
                    {z.titel}
                  </NextLink>
                ) : (
                  <NextLink
                    href={`${pfadFuer({ pathname: '/quran/[sure]', params: { sure: String(z.nr) } }, sprache)}${z.vers ? `#v${z.vers}` : ''}`}
                    className={LINK}
                  >
                    {z.vers ? `${z.umschrift} ${z.nr}:${z.vers}` : z.umschrift}
                  </NextLink>
                )}
              </p>
              <p className="flex items-center gap-3 text-18 text-pretty md:text-20">
                {z.art === 'seite' ? z.text : tq('sureNr', { nr: z.nr })}
                <ArrowRight
                  aria-hidden
                  className="size-6 shrink-0 motion-safe:transition motion-safe:duration-(--dauer-geste) motion-safe:ease-feder motion-safe:group-hover:translate-x-2"
                />
              </p>
            </div>
            {z.art === 'seite' ? (
              <div aria-hidden className={cn('absolute inset-y-0 right-0 -z-10 w-2/5 platte-auslauf', !einzeln && 'max-w-72')}>
                <Fliese kennung={z.schluessel} ton={glasur.ton} className="size-full" />
              </div>
            ) : (
              <p
                lang="ar"
                dir="rtl"
                className={cn(
                  'shrink-0 font-kufi text-48 leading-tight font-semibold text-gold',
                  einzeln ? 'md:text-buehne md:leading-tight' : 'md:text-anzeige-64',
                )}
              >
                {z.nameAr}
              </p>
            )}
          </div>
        );
      })}
    </nav>
  );
}
