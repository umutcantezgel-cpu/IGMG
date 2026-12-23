import { klassen } from '@/lib/klassen';

/** Glasuren der Sterne (weiße Schrift ≥ 4,5:1, auf Gold dunkle) */
const GLASUR = [
  'bg-gruen-700 text-weiss',
  'bg-minze text-gruen-950',
  'bg-salbei text-weiss',
  'bg-koralle text-weiss',
  'bg-gold text-tinte',
];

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
