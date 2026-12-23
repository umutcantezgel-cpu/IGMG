import { klassen } from '@/lib/klassen';

/** Glasuren der Sterne (weiße Schrift ≥ 4,5:1, auf Gold dunkle) */
const GLASUR = [
  'bg-gruen-700 text-weiss',
  'bg-minze text-gruen-950',
  'bg-salbei text-weiss',
  'bg-koralle text-weiss',
  'bg-gold text-tinte',
];

/** Umriss desselben Achtsterns, in 100 × 100 mit Platz für den Strich */
const UMRISS = 'M50 4 63.47 17.47H82.53V36.53L96 50 82.53 63.47V82.53H63.47L50 96 36.53 82.53H17.47V63.47L4 50 17.47 36.53V17.47H36.53Z';

/** Derselbe Stern umgedreht: Wer fehlt, liegt als Umriss da (Welle 20, B3). Dekorativ wie die Vorderseite. */
export function Sternumriss({ name, className }: { name: string; className?: string }) {
  return (
    <span aria-hidden className={klassen('relative grid shrink-0 place-items-center font-display leading-none font-bold', className)}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full">
        <path d={UMRISS} className="fill-none stroke-current" strokeWidth="5" />
      </svg>
      {Array.from(name.trim())[0]?.toLocaleUpperCase('tr') ?? ''}
    </span>
  );
}

/** Stern mit dem Anfangsbuchstaben: Derselbe Name hat überall dieselbe Glasur (ADR 0055). Dekorativ – der Name steht daneben. */
export function Sternmarke({ name, className }: { name: string; className?: string }) {
  const zeichen = Array.from(name.trim());
  const summe = zeichen.reduce((s, z) => s * 7 + (z.codePointAt(0) ?? 0), 0);
  return (
    <span
      aria-hidden
      className={klassen(
        'grid shrink-0 place-items-center font-display leading-none font-bold sternform',
        GLASUR[summe % GLASUR.length],
        className ?? 'size-14 text-20',
      )}
    >
      {zeichen[0]?.toLocaleUpperCase('tr') ?? ''}
    </span>
  );
}
