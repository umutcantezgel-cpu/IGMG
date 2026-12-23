import type { ReactNode } from 'react';
import { Gitter } from '@/components/website/ornament/Gitter';
import { Sternmarke } from './Sternmarke';

/**
 * Konto als Schlüsselbund (ADR 0055): oben das Schild mit Stern, Name und Angaben, daran ein goldener Ring; an seinem Band hängt je
 * Thema ein Schlüssel (`Fach`). Wer den Schlüssel dreht, öffnet das Formular darunter – die Seite bleibt eine Bildschirmlänge kurz.
 */
export function Schluesselbund({
  name,
  angaben,
  children,
}: {
  name: string;
  angaben: { titel: string; wert: string }[];
  children: ReactNode;
}) {
  return (
    <div>
      <div className="relative isolate flex items-center gap-4 overflow-clip bg-gruen-950 p-5 pb-12 text-weiss md:gap-7 md:p-8 md:pb-14">
        <Gitter
          art="acht"
          groesse={150}
          winkel={67.5}
          className="absolute inset-0 -z-10 size-full mask-l-from-30% mask-l-to-90% text-gold opacity-40"
        />
        <Sternmarke name={name} className="size-18 text-36 md:size-24 md:text-48" />
        <div className="flex min-w-0 flex-col gap-2">
          <p className="font-display text-30 leading-tight font-bold break-words md:text-48">{name}</p>
          <dl className="flex flex-wrap gap-x-6 gap-y-0.5 text-16 text-gruen-100 md:text-18">
            {angaben.map((a, i) => (
              <div key={a.titel} className="flex min-w-0 flex-wrap gap-x-2">
                <dt className={i ? undefined : 'sr-only'}>{a.titel}</dt>
                <dd className="min-w-0 break-all">{a.wert}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <div className="schluesselbund">
        <svg aria-hidden viewBox="0 0 80 80" className="schluesselring">
          <circle cx="40" cy="40" r="33" className="fill-none stroke-gold-tief" strokeWidth="9" />
          <circle cx="40" cy="39" r="33" className="fill-none stroke-gold" strokeWidth="8" />
          <path d="M14 21a32 32 0 0 1 24-14" className="fill-none stroke-lampe" strokeWidth="3" strokeLinecap="round" />
        </svg>
        {children}
      </div>
    </div>
  );
}
