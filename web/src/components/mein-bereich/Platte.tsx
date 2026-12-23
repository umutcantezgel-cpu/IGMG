import { ArrowUpRight, type LucideIcon } from 'lucide-react';
import NextLink from 'next/link';
import type { ReactNode } from 'react';
import { Gitter } from '@/components/website/ornament/Gitter';
import { Link } from '@/i18n/link';
import type { Ziel } from '@/i18n/navigation';
import type { OrnamentArt } from '@/lib/ornament/geometrie';
import { cn } from '@/lib/utils';

/** Glasur und Muster der Platten, der Reihe nach */
export const PLATTEN: { glasur: string; gitter: { art: OrnamentArt; groesse: number; winkel: number; klasse: string } }[] = [
  { glasur: 'bg-kobalt text-weiss', gitter: { art: 'acht', groesse: 180, winkel: 67.5, klasse: 'text-tuerkis-hell opacity-35' } },
  { glasur: 'bg-gruen-950 text-weiss', gitter: { art: 'acht', groesse: 131, winkel: 67.5, klasse: 'text-gold opacity-40' } },
  { glasur: 'bg-gold text-tinte', gitter: { art: 'feld36', groesse: 230, winkel: 63, klasse: 'text-gold-tief opacity-40' } },
  { glasur: 'bg-tuerkis text-weiss', gitter: { art: 'quadrat10', groesse: 240, winkel: 54, klasse: 'text-weiss opacity-30' } },
  { glasur: 'bg-tuerkis-hell text-tinte', gitter: { art: 'zwoelf3', groesse: 170, winkel: 67.5, klasse: 'text-gruen-800 opacity-25' } },
  { glasur: 'bg-koralle text-weiss', gitter: { art: 'acht', groesse: 151, winkel: 67.5, klasse: 'text-gold opacity-40' } },
];

/**
 * Glasierte Platte als Listeneintrag (ADR 0055): Zeichen und Pfeil oben, großer Name unten; die ganze Platte ist der Link.
 * Ohne Ziel steht sie ruhig in Sand mit einem Hinweis („bald verfügbar“).
 */
export function Platte({
  nr,
  Icon,
  titel,
  text,
  href,
  ziel,
  breit = false,
  zusatz,
}: {
  /** Stelle in der Wand, bestimmt Glasur und Muster */
  nr: number;
  Icon: LucideIcon;
  titel: string;
  text: string;
  /** Fertige Adresse oder Ziel der Website-Sprache */
  href?: string | null;
  ziel?: Ziel;
  breit?: boolean;
  zusatz?: ReactNode;
}) {
  const { glasur, gitter } = PLATTEN[nr % PLATTEN.length];
  const verlinkt = Boolean(href || ziel);
  const verweis = 'flex min-w-0 flex-col gap-1.5 text-current no-underline outline-current after:absolute after:inset-0 hover:text-current';
  const inhalt = (
    <>
      <span
        className={cn('font-display leading-none font-bold wrap-break-word hyphens-auto', breit ? 'text-display-2' : 'text-30 md:text-36')}
      >
        {titel}
      </span>
      <span className="max-w-text text-18 leading-snug text-pretty">{text}</span>
      {zusatz ? <span className="mt-1 self-start rounded-pill bg-weiss px-3 py-0.5 text-16 font-bold text-tinte">{zusatz}</span> : null}
    </>
  );
  return (
    <li
      className={cn(
        'group relative isolate flex min-h-44 flex-col justify-between gap-6 overflow-clip p-5 md:min-h-56 md:p-7',
        verlinkt ? glasur : 'bg-sand text-tinte-2',
        breit && 'sm:col-span-2 md:min-h-64',
      )}
    >
      {verlinkt ? (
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
        {verlinkt ? (
          <span className="flex size-11 shrink-0 items-center justify-center rounded-pill border-2 border-current motion-safe:transition motion-safe:duration-(--dauer-wechsel) motion-safe:group-hover:rotate-45">
            <ArrowUpRight className="size-5" />
          </span>
        ) : null}
      </div>
      {href ? (
        <NextLink href={href} prefetch={false} className={verweis}>
          {inhalt}
        </NextLink>
      ) : ziel ? (
        <Link href={ziel} prefetch={false} className={verweis}>
          {inhalt}
        </Link>
      ) : (
        <div className="flex min-w-0 flex-col gap-1.5">{inhalt}</div>
      )}
    </li>
  );
}
