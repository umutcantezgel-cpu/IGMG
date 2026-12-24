import '@/app/gestaltung/heft.css';
import { Check, Minus } from 'lucide-react';

/** Siegel einer Einwilligung: gefüllt heißt erteilt, der Umriss wartet noch. `frisch`: Es drückt sich gerade an seine Stelle. */
export function Siegel({ art, frisch = false }: { art: 'gesetzt' | 'offen' | 'ohne'; frisch?: boolean }) {
  const Icon = art === 'gesetzt' ? Check : art === 'ohne' ? Minus : null;
  return (
    <span key={art} aria-hidden data-siegel={art} data-frisch={frisch || undefined} className="papiersiegel">
      {Icon ? <Icon className="size-6" strokeWidth={3} /> : null}
    </span>
  );
}
