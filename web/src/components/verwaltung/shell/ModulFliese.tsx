'use client';

import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { MODULE } from './module';
import { type Familie, familieVon, MODUL_SYMBOLE } from './symbole';

const GLASUR: Record<Familie, string> = {
  website: 'bg-zypresse text-weiss',
  unterricht: 'bg-salbei text-weiss',
  religion: 'bg-gruen-950 text-weiss',
  kommunikation: 'bg-koralle text-weiss',
  betrieb: 'bg-gold text-tinte',
};

/** Fliese des laufenden Bereichs im Seitenkopf: dieselbe Farbe und dasselbe Symbol wie in Seitenleiste und Sprungwand. Dekorativ. */
export function ModulFliese() {
  const pfad = usePathname();
  const modul = MODULE.filter((m) => m.pfad !== '/verwaltung' && (pfad === m.pfad || pfad.startsWith(`${m.pfad}/`))).sort(
    (a, b) => b.pfad.length - a.pfad.length,
  )[0];
  if (!modul) return null;
  const Icon = MODUL_SYMBOLE[modul.icon];
  return (
    <span aria-hidden className={cn('grid size-14 shrink-0 place-items-center sternform md:size-20', GLASUR[familieVon(modul.schluessel)])}>
      <Icon className="size-6 md:size-8" strokeWidth={2.25} />
    </span>
  );
}
