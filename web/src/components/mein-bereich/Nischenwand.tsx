import NextLink from 'next/link';
import { Gitter } from '@/components/website/ornament/Gitter';
import { cn } from '@/lib/utils';
import { GEGENSTAND, NISCHENGLASUR } from './Gegenstaende';

export type Nische = { schluessel: string; titel: string; text: string; href: string };

/**
 * Drei Wandnischen auf einem Bord (ADR 0055, Welle 21 D6): In osmanischen Wohnräumen liegen die Dinge des Hauses in glasierten
 * Kielbogen-Nischen. Hier stehen nur Ziele der Website, die weder die Leiste noch die Seitenleiste hat. Die ganze Nische ist der
 * Link; beim Zeigen geht darin das Licht an, und die Seite dahinter wächst aus dem Bogen (`data-tor`, SeitenUebergang). Name und
 * Satz (am Telefon nur der Name) stehen unter dem Bord, in einer breiten Spalte neben der Nische.
 */
export function Nischenwand({ titel, nischen }: { titel: string; nischen: Nische[] }) {
  return (
    <section aria-labelledby="kacheln-titel" className="bordnischen flex flex-col gap-4 md:gap-6">
      <h2 id="kacheln-titel" className="text-24 font-bold md:text-30">
        {titel}
      </h2>
      <ul className="nischenreihe">
        {nischen.map(({ schluessel, titel: name, text, href }) => (
          <li key={schluessel} data-weiter="">
            <NextLink href={href} prefetch={false} data-tor="" className="group text-tinte no-underline outline-offset-4 hover:text-tinte">
              <span aria-hidden data-tuer="" className={cn('nische bogenform', NISCHENGLASUR[schluessel])}>
                <Gitter art="acht" groesse={92} winkel={67.5} strich={1.6} className="absolute inset-0 size-full opacity-35" />
                <span className="nische-licht" />
                <svg viewBox="0 -6 120 126" className="nische-ding">
                  {GEGENSTAND[schluessel]}
                </svg>
              </span>
              <span aria-hidden className="nische-brett" />
              <span className="nischentext">
                <span className="nischenname font-display text-16 leading-tight font-bold wrap-break-word hyphens-auto group-hover:underline max-md:pt-1 md:text-20">
                  {name}
                </span>
                <span className="text-16 leading-snug text-pretty text-tinte-2 max-md:sr-only">{text}</span>
              </span>
            </NextLink>
          </li>
        ))}
      </ul>
    </section>
  );
}
