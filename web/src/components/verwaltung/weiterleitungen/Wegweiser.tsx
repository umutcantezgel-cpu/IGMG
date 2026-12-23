import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

const ART = {
  alt: 'bg-lampe text-tinte',
  neu: 'bg-gruen-950 text-weiss',
  hell: 'bg-gruen-100 text-tinte',
} as const;

/** Wegweiser-Schild: läuft in Leserichtung spitz zu. */
export function Schild({ art, className, children }: { art: keyof typeof ART; className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        'min-w-0 py-4 pr-10 pl-4 [clip-path:polygon(0_0,calc(100%-1.75rem)_0,100%_50%,calc(100%-1.75rem)_100%,0_100%)] md:pl-5',
        ART[art],
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Der Weg zwischen zwei Schildern: Trittsteine, am Telefon nach unten, sonst nach rechts. Dekorativ. */
export function Trittsteine({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn('flex items-center justify-center gap-2.5 max-lg:flex-col max-lg:items-start max-lg:pl-6', className)}>
      {[0, 1, 2].map((i) => (
        <span key={i} className={cn('size-3 shrink-0 sternform lg:size-3.5', i === 1 ? 'bg-koralle' : 'bg-gold')} />
      ))}
    </span>
  );
}
