import type { ReactNode } from 'react';
import { stern } from '@/lib/ornament/geometrie';
import { cn } from '@/lib/utils';

/** Siegel (mühür): achtzackiger Lackabdruck mit Randlinie; `children` steht in der Mitte. Der Stern selbst ist dekorativ. */
export function Siegel({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <span className={cn('relative isolate grid place-items-center text-weiss', className)}>
      <svg viewBox="-60 -60 120 120" aria-hidden className="absolute inset-0 -z-10 size-full">
        <path d={stern(16, 59, 53)} className="fill-koralle" />
        <path d={stern(8, 52, 39.8)} className="fill-none stroke-lampe" strokeWidth="1.500" />
        <path d={stern(8, 47, 36)} className="fill-tinte opacity-15" />
      </svg>
      {children}
    </span>
  );
}
