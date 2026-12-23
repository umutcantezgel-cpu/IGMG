import { ArrowUpRight, type LucideIcon } from 'lucide-react';
import NextLink from 'next/link';
import { Gitter } from '@/components/website/ornament/Gitter';
import type { OrnamentArt } from '@/lib/ornament/geometrie';
import { cn } from '@/lib/utils';

export type Kachel = { schluessel: string; Icon: LucideIcon; titel: string; text: string; href: string | null };

/** Glasur und Muster der Platten, der Reihe nach */
const PLATTEN: { glasur: string; gitter: { art: OrnamentArt; groesse: number; winkel: number; klasse: string } }[] = [
  { glasur: 'bg-kobalt text-weiss', gitter: { art: 'zwoelf', groesse: 300, winkel: 60, klasse: 'text-tuerkis-hell opacity-35' } },
  { glasur: 'bg-gruen-950 text-weiss', gitter: { art: 'acht', groesse: 131, winkel: 67.5, klasse: 'text-gold opacity-40' } },
  { glasur: 'bg-gold text-tinte', gitter: { art: 'feld36', groesse: 230, winkel: 63, klasse: 'text-gold-tief opacity-40' } },
  { glasur: 'bg-tuerkis text-weiss', gitter: { art: 'quadrat10', groesse: 240, winkel: 54, klasse: 'text-weiss opacity-30' } },
  { glasur: 'bg-tuerkis-hell text-tinte', gitter: { art: 'zwoelf3', groesse: 170, winkel: 67.5, klasse: 'text-gruen-800 opacity-25' } },
  { glasur: 'bg-koralle text-weiss', gitter: { art: 'acht', groesse: 151, winkel: 72, klasse: 'text-gold opacity-40' } },
];

/**
 * Bereiche der Startseite von „Mein Bereich“ als Wand glasierter Platten (ADR 0055), wie „Was Sie hier finden“ auf der
 * Startseite: Die erste gehört zur Kontoart und ist breit, wenn die Zahl ungerade ist. Die ganze Platte ist der Link. Noch
 * nicht gebaute Bereiche stehen ruhig mit „bald verfügbar“ ohne Link.
 */
export function Kacheln({ titel, kacheln, bald }: { titel: string; kacheln: Kachel[]; bald: string }) {
  return (
    <section aria-labelledby="kacheln-titel" className="flex flex-col gap-6">
      <h2 id="kacheln-titel" className="text-display-2 font-bold">
        {titel}
      </h2>
      <ul className="grid gap-1.5 sm:grid-cols-2">
        {kacheln.map(({ schluessel, Icon, titel: name, text, href }, i) => {
          const { glasur, gitter } = PLATTEN[i % PLATTEN.length];
          const breit = i === 0 && kacheln.length % 2 === 1;
          return (
            <li
              key={schluessel}
              className={cn(
                'group relative isolate flex min-h-44 flex-col justify-between gap-6 overflow-clip p-5 md:min-h-56 md:p-7',
                href ? glasur : 'bg-sand text-tinte-2',
                breit && 'sm:col-span-2 md:min-h-64',
              )}
            >
              {href ? (
                <Gitter
                  art={gitter.art}
                  groesse={gitter.groesse}
                  winkel={gitter.winkel}
                  strich={1.6}
                  className={cn(
                    'absolute inset-0 -z-10 size-full platte-auslauf motion-safe:transition-transform motion-safe:duration-(--dauer-moment) motion-safe:ease-eintritt motion-safe:group-hover:scale-110',
                    gitter.klasse,
                  )}
                />
              ) : null}
              <div aria-hidden className="flex items-start justify-between gap-4">
                <Icon className="size-9 shrink-0" />
                {href ? (
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-pill border-2 border-current motion-safe:transition motion-safe:duration-(--dauer-wechsel) motion-safe:group-hover:rotate-45">
                    <ArrowUpRight className="size-5" />
                  </span>
                ) : null}
              </div>
              {href ? (
                <NextLink
                  href={href}
                  prefetch={false}
                  className="flex min-w-0 flex-col gap-1.5 text-current no-underline outline-current after:absolute after:inset-0 hover:text-current"
                >
                  <Name breit={breit}>{name}</Name>
                  <span className="max-w-text text-18 leading-snug text-pretty">{text}</span>
                </NextLink>
              ) : (
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Name breit={breit}>{name}</Name>
                  <span className="text-18 leading-snug text-pretty">{text}</span>
                  <span className="mt-1 self-start rounded-pill bg-weiss px-2.5 py-0.5 text-16 font-bold">{bald}</span>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Name({ breit, children }: { breit: boolean; children: string }) {
  return (
    <span
      className={cn('font-display leading-none font-bold wrap-break-word hyphens-auto', breit ? 'text-display-2' : 'text-30 md:text-36')}
    >
      {children}
    </span>
  );
}
