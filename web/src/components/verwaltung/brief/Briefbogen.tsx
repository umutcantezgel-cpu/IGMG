import type { ReactNode } from 'react';
import { Gitter } from '@/components/website/ornament/Gitter';
import { stern } from '@/lib/ornament/geometrie';
import { lokaleTeile } from '@/lib/termine';
import { cn } from '@/lib/utils';

/** Poststempel mit dem Eingangstag; das volle Datum steht daneben unter dem Namen. */
function Stempel({ datum }: { datum: Date }) {
  const { jahr, monat, tag } = lokaleTeile(datum);
  return (
    <svg viewBox="-60 -60 120 120" aria-hidden className="size-20 shrink-0 -rotate-12 md:size-28">
      <path d={stern(8, 57, 43.6)} className="fill-none stroke-current" strokeWidth="3" />
      <path d={stern(8, 48, 36.7)} className="fill-none stroke-current" strokeWidth="1.500" />
      <text textAnchor="middle" y="9" className="fill-current zeit" fontSize="36">
        {tag}
      </text>
      <text textAnchor="middle" y="24" className="fill-current zeit" fontSize="12">
        {String(monat + 1).padStart(2, '0')}.{jahr}
      </text>
    </svg>
  );
}

/**
 * Ein Eingang als Briefbogen (ADR 0055): farbiger Briefkopf in der Glasur seiner Art, Poststempel, darunter das Geschriebene
 * auf Linien. `children` sind die Abschnitte des Briefes.
 */
export function Briefbogen({
  kopf,
  zusatz,
  datum,
  flaeche,
  children,
}: {
  kopf: ReactNode;
  zusatz?: ReactNode;
  datum: Date;
  flaeche: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col bg-weiss shadow-s2">
      <div className={cn('relative isolate flex items-center justify-between gap-4 overflow-clip px-5 py-4 md:px-8 md:py-5', flaeche)}>
        <Gitter
          art="acht"
          groesse={130}
          winkel={67.5}
          strich={1.6}
          className="absolute inset-0 -z-10 size-full platte-auslauf opacity-35"
        />
        <div className="flex min-w-0 flex-col gap-1">
          <p className="font-display text-24 leading-tight font-bold text-balance md:text-36">{kopf}</p>
          {zusatz ? <p className="text-18">{zusatz}</p> : null}
        </div>
        <Stempel datum={datum} />
      </div>
      <div className="flex flex-col gap-10 p-5 md:p-8">{children}</div>
    </div>
  );
}

/** Eine Zeile auf dem Briefbogen: Frage klein, Antwort groß, darunter die Linie. */
export function BriefZeile({ frage, children }: { frage: ReactNode; children: ReactNode }) {
  return (
    <div className="grid gap-x-6 gap-y-0.5 border-b border-rand py-3 sm:raster-stammdaten">
      <dt className="text-16 text-tinte-2 sm:pt-1">{frage}</dt>
      <dd className="text-20 break-words whitespace-pre-line">{children}</dd>
    </div>
  );
}
