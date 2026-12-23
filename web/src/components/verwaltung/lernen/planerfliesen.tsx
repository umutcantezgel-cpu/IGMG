import { stern } from '@/lib/ornament/geometrie';
import { cn } from '@/lib/utils';

/**
 * Glasur einer Lehrplan-Stufe, dieselbe Reihenfolge wie im `StufenStern`: Karte, eingeplante Fliese und Stern gehören zusammen.
 * Wo der Stern rot ist, trägt die Platte Minze mit roter Kante – Rot zeichnet, es füllt nicht.
 */
const GLASUR = [
  'bg-zypresse text-weiss',
  'bg-gold text-tinte',
  'bg-salbei text-weiss',
  'platte-rotkante bg-minze text-tinte',
  'bg-gruen-700 text-weiss',
];
export const stufenGlasur = (nr: number) => GLASUR[(nr - 1 + GLASUR.length) % GLASUR.length] ?? '';

/** Leere Fassung in einem Kalenderblatt: Hier rastet eine Stufe ein. `ziel`: Die gezogene Stufe schwebt gerade darüber. */
export function Fassung({ ziel, bereit }: { ziel: boolean; bereit: boolean }) {
  return (
    <svg
      viewBox="-30 -30 60 60"
      aria-hidden
      className={cn(
        'size-14 shrink-0 motion-safe:transition-transform motion-safe:duration-(--dauer-wechsel)',
        ziel
          ? 'fill-gruen-700 stroke-gruen-950 motion-safe:scale-125'
          : bereit
            ? 'fill-gruen-100 stroke-gruen-700'
            : 'fill-none stroke-rand',
      )}
    >
      <path d={stern(8, 27, 20.7)} strokeWidth={2} strokeDasharray={ziel ? undefined : '4 4'} strokeLinejoin="round" />
    </svg>
  );
}

/** Tag und Monat aus „Samstag, 10. Januar“ für das Kalenderblatt */
export function blattTeile(lang: string, datum: string) {
  const [wochentag = '', rest = ''] = lang.split(', ');
  return { tag: String(Number(datum.slice(8))), wochentag, monat: rest.replace(/^\d+\.\s*/, '') };
}
