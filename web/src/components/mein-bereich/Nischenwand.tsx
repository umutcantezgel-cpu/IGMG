import type { LucideIcon } from 'lucide-react';
import NextLink from 'next/link';
import { Gitter } from '@/components/website/ornament/Gitter';
import { cn } from '@/lib/utils';
import { GEGENSTAND, NISCHENGLASUR } from './Gegenstaende';

export type Nische = { schluessel: string; Icon: LucideIcon; titel: string; text: string; href: string | null };

/**
 * Bereiche der Startseite als Wandnischen (ADR 0055): In osmanischen Wohnräumen liegen die Dinge des Hauses in glasierten
 * Kielbogen-Nischen in der Wand. Je Bereich eine Nische mit ihrem Gegenstand; beim Zeigen geht darin das Licht an. Die ganze
 * Nische ist der Link, Name und Satz stehen unter dem Brett. Ohne Ziel bleibt sie leer und ruhig („bald verfügbar“).
 * Ein Klick führt durch die Nische: Die Seite dahinter wächst aus dem Bogen (`data-tor`, SeitenUebergang).
 * Am Telefon liegt die erste Nische breit mit ihrem Satz, die übrigen stehen zu dritt – alles auf einem Blick.
 */
export function Nischenwand({ titel, nischen, bald }: { titel: string; nischen: Nische[]; bald: string }) {
  return (
    <section aria-labelledby="kacheln-titel" className="flex flex-col gap-4 md:gap-8">
      <h2 id="kacheln-titel" className="text-display-2 font-bold">
        {titel}
      </h2>
      <ul
        className={cn(
          'grid grid-cols-3 gap-x-4 gap-y-6 md:gap-x-6 md:gap-y-12 xl:grid-cols-4 wand:grid-cols-[repeat(auto-fit,minmax(13.75rem,1fr))]',
          // Tablet: vier in einer Reihe, wenn sonst eine Nische allein stünde
          nischen.length % 3 === 1 && 'md:max-xl:grid-cols-4',
        )}
      >
        {nischen.map(({ schluessel, titel: name, text, href }, i) => {
          const breit = i === 0;
          const inhalt = (
            <>
              <span
                aria-hidden
                data-tuer=""
                className={cn('nische bogenform', href ? NISCHENGLASUR[schluessel] : 'bg-gruen-100 text-gruen-700')}
              >
                <Gitter art="acht" groesse={92} winkel={67.5} strich={1.6} className="absolute inset-0 size-full opacity-35" />
                <span className="nische-licht" />
                {href ? (
                  <svg viewBox="0 -6 120 126" className="nische-ding">
                    {GEGENSTAND[schluessel]}
                  </svg>
                ) : null}
              </span>
              <span aria-hidden className="nische-brett" />
              <span
                className={cn(
                  'nischenname mt-3.5 font-display leading-tight font-bold wrap-break-word hyphens-auto md:mt-4 md:max-xl:text-20 xl:text-24',
                  breit ? 'text-24' : 'text-16',
                )}
              >
                {name}
              </span>
              <span className={cn('mt-1 text-16 leading-snug text-pretty text-tinte-2 xl:text-18', !breit && 'max-md:sr-only')}>
                {text}
              </span>
              {href ? null : <span className="mt-2 self-start rounded-pill bg-sand px-3 text-16 text-tinte-2">{bald}</span>}
            </>
          );
          const klasse = cn(
            'group flex h-full flex-col text-tinte no-underline outline-offset-8 hover:text-tinte max-md:outline-offset-4',
            breit && 'nische-breit',
          );
          return (
            <li key={schluessel} data-weiter="" className={cn('relative min-w-0', breit && 'max-md:col-span-3')}>
              {href ? (
                <NextLink href={href} prefetch={false} data-tor="" className={klasse}>
                  {inhalt}
                </NextLink>
              ) : (
                <div className={klasse}>{inhalt}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
