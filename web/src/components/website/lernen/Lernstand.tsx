'use client';

import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { useSyncExternalStore, type ReactNode } from 'react';
import { type StellenAngaben, useStellen } from '@/components/website/quran/stellen';

const abonniere = (neu: () => void) => {
  window.addEventListener('storage', neu);
  return () => window.removeEventListener('storage', neu);
};

/** Wie viele Buchstaben dieses Gerät schon geübt hat (`lib/elifbe/uebung.ts`); ohne Speicher und auf dem Server 0 */
function useGeuebt(schluessel: string): number {
  const roh = useSyncExternalStore(
    abonniere,
    () => {
      try {
        return window.localStorage.getItem(schluessel);
      } catch {
        return null;
      }
    },
    () => null,
  );
  try {
    const b = roh ? (JSON.parse(roh) as { buchstaben?: Record<string, unknown> }).buchstaben : undefined;
    return Math.min(29, Object.values(b ?? {}).filter((n) => typeof n === 'number' && n > 0).length);
  } catch {
    return 0;
  }
}

/** Zeile über dem Elifbe: Wer neu ist, fängt hier an; wer schon geübt hat, sieht wie weit. Beides ist gleich hoch, nichts springt. */
export function ElifbeZeile({ schluessel, anfang, stand }: { schluessel: string; anfang: string; stand: string }) {
  const n = useGeuebt(schluessel);
  return <>{n ? stand.replace('{anzahl}', String(n)) : anfang}</>;
}

/** 29 Perlen um den Stern, je geübtem Buchstaben eine goldene. Dekorativ, die Zahl steht als Zeile daneben. */
export function Perlen({ schluessel }: { schluessel: string }) {
  const n = useGeuebt(schluessel);
  if (!n) return null;
  return (
    <svg aria-hidden viewBox="-50 -50 100 100" className="lernperlen">
      {Array.from({ length: 29 }, (_, i) => {
        const w = (i / 29) * 2 * Math.PI;
        return (
          <circle
            key={i}
            cx={(Math.sin(w) * 46.5).toFixed(2)}
            cy={(-Math.cos(w) * 46.5).toFixed(2)}
            r={3}
            data-geuebt={i < n || undefined}
          />
        );
      })}
    </svg>
  );
}

/** Weg in den Koran: Mit gemerkter Lesestelle führt er genau dorthin, sonst bleibt der Verweis vom Server (`children`) stehen. */
export function KoranWeg({
  titel,
  className,
  children,
  ...angaben
}: StellenAngaben & { titel: string; className: string; children: ReactNode }) {
  const { weiter } = useStellen(angaben);
  if (!weiter) return children;
  return (
    <Link href={weiter.ziel} prefetch={false} aria-label={`${titel}: ${weiter.name}, ${weiter.zeile}`} className={className}>
      <span className="text-left text-pretty">
        {titel}: {weiter.name}
        <span className="block zeit text-16 font-normal text-tinte-2">{weiter.zeile}</span>
      </span>
      <ArrowRight aria-hidden className="size-6 shrink-0" />
    </Link>
  );
}
