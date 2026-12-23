'use client';

import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { type Fach, fachVon, modulZu } from './module';
import { FACHPLATTE, MODUL_SYMBOLE } from './symbole';

/** Fliese des laufenden Bereichs im Seitenkopf: Farbe des Fachs, Symbol des Moduls. Post trägt das rote Siegel. Dekorativ. */
export function ModulFliese() {
  const modul = modulZu(usePathname());
  if (!modul) return null;
  const Icon = MODUL_SYMBOLE[modul.icon];
  const fach = fachVon(modul.schluessel);
  return (
    <span
      aria-hidden
      className={cn(
        'grid size-14 shrink-0 place-items-center sternform md:size-20',
        fach === 'kommunikation' ? 'bg-koralle text-weiss' : FACHPLATTE[fach].glasur,
      )}
    >
      <Icon className="size-6 md:size-8" strokeWidth={2.25} />
    </span>
  );
}

/**
 * Kennung über dem Titel: das Fach, in dem der Bereich in der Seitenleiste liegt. Die Seiten nennen noch ihre frühere Gruppe
 * („Inhalte“ …); hier wird daraus der Name des Fachs, ein Zusatz („· Vers“) bleibt.
 */
export function FachKennung({ kennung, gruppen, faecher }: { kennung: string; gruppen: string[]; faecher: Record<Fach, string> }) {
  const fach = modulZu(usePathname())?.fach;
  const gruppe = gruppen.find((g) => kennung === g || kennung.startsWith(`${g} · `));
  return fach && gruppe ? faecher[fach] + kennung.slice(gruppe.length) : kennung;
}
