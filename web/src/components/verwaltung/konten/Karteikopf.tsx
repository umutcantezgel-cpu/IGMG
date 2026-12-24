import type { ReactNode } from 'react';
import { Fliese } from '@/components/website/ornament/Fliese';
import { cn } from '@/lib/utils';

/**
 * Die gezogene Karte aus dem Karteikasten (ADR 0055): oben die Reiter ihrer Kontoarten, links die Fliese, die das Konto auch
 * in „Mein Bereich“ hat, daneben Name und Kennung, unten auf der Linie die Angaben. Ersetzt auf dieser Seite den
 * `VerwaltungsKopf` und trägt darum die h1.
 */
export function Karteikopf({
  id,
  name,
  kennung,
  reiter,
  angaben,
}: {
  id: string;
  name: string;
  kennung: string;
  /** Mindestens einer; der erste färbt die Leiste */
  reiter: { label: string; ton: string }[];
  angaben: ReactNode[];
}) {
  return (
    <div className="max-md:-mx-4">
      <ul className="flex flex-wrap items-end gap-x-1 max-md:px-4">
        {reiter.map((r) => (
          <li
            key={r.label}
            className={cn(
              'inline-flex min-h-12 items-center px-5 text-18 font-bold [clip-path:polygon(0.75rem_0,calc(100%-0.75rem)_0,100%_100%,0_100%)] md:px-7',
              r.ton,
            )}
          >
            {r.label}
          </li>
        ))}
      </ul>
      <div className={cn('h-3', reiter[0]?.ton)} />
      <div className="grid bg-weiss shadow-s2 md:grid-cols-[minmax(12rem,1fr)_minmax(0,3fr)]">
        <span aria-hidden className="relative min-h-14 overflow-clip md:min-h-60">
          <Fliese kennung={`konto-${id}`} className="absolute inset-0 size-full" />
        </span>
        <div className="flex min-w-0 flex-col justify-between gap-3 p-4 md:gap-6 md:p-8">
          <div className="flex min-w-0 flex-col gap-1">
            <h1 className="text-display-2 leading-tight font-bold wrap-anywhere md:text-display-1">{name}</h1>
            <p className="text-18 wrap-anywhere text-tinte-2 md:text-24">{kennung}</p>
          </div>
          <ul className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t-2 border-tinte pt-3 text-16 md:pt-4 md:text-18">
            {angaben.map((a, i) => (
              <li key={i}>{a}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
