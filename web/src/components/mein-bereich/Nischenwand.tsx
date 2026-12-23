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
 */
export function Nischenwand({ titel, nischen, bald }: { titel: string; nischen: Nische[]; bald: string }) {
  return (
    <section aria-labelledby="kacheln-titel" className="flex flex-col gap-6 md:gap-8">
      <h2 id="kacheln-titel" className="text-display-2 font-bold">
        {titel}
      </h2>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 md:gap-x-6 md:gap-y-12 xl:grid-cols-4">
        {nischen.map(({ schluessel, titel: name, text, href }) => {
          const inhalt = (
            <>
              <span aria-hidden className={cn('nische bogenform', href ? NISCHENGLASUR[schluessel] : 'bg-gruen-100 text-gruen-700')}>
                <Gitter art="acht" groesse={92} winkel={67.5} strich={1.6} className="absolute inset-0 size-full opacity-35" />
                <span className="nische-licht" />
                {href ? (
                  <svg viewBox="0 -6 120 126" className="nische-ding">
                    {GEGENSTAND[schluessel]}
                  </svg>
                ) : null}
              </span>
              <span aria-hidden className="nische-brett" />
              <span className="mt-4 font-display text-20 leading-tight font-bold hyphens-auto md:text-24">{name}</span>
              <span className="mt-1 text-16 leading-snug text-pretty text-tinte-2 md:text-18">{text}</span>
              {href ? null : <span className="mt-2 self-start rounded-pill bg-sand px-3 text-16 text-tinte-2">{bald}</span>}
            </>
          );
          const klasse = 'group flex h-full flex-col text-tinte no-underline outline-offset-8 hover:text-tinte';
          return (
            <li key={schluessel} className="min-w-0">
              {href ? (
                <NextLink href={href} prefetch={false} className={klasse}>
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
