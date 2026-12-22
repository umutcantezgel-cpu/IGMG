import { stern, sternvieleck } from '@/lib/ornament/geometrie';

/** Große Rosette (Sonne bzw. Stern der Bühne): Flechtstern aus Sehnen um eine gefüllte Mitte, `currentColor`. */
export function Rosette({ zacken = 12, className }: { zacken?: 8 | 10 | 12 | 16; className?: string }) {
  const k = Math.floor(zacken / 2) - 1;
  return (
    <svg aria-hidden="true" viewBox="-100 -100 200 200" className={className}>
      <path d={stern(zacken, 96, 62)} fill="currentColor" fillOpacity={0.28} />
      <path d={sternvieleck(zacken, k, 96)} fill="none" stroke="currentColor" strokeWidth={1.6} />
      <path d={sternvieleck(zacken, k - 1, 96)} fill="none" stroke="currentColor" strokeWidth={1.6} strokeOpacity={0.7} />
      <path d={stern(zacken, 40, 27)} fill="currentColor" />
    </svg>
  );
}
