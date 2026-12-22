import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from '@/i18n/link';
import { cn } from '@/lib/utils';
import type { Ziel } from './navigation';

/**
 * Kopf eines Abschnitts (Redesign, ADR 0055) in drei Lautstärken – kein Abschnitt klingt wie sein Nachbar:
 * `laut` (höchstens einmal unter dem Seitenkopf: riesiger Titel), `mittel` (Titel links, Erklärung und Weg rechts auf
 * derselben Grundlinie) und `leise` (kleine Überschrift über kurzer Fuge). `ton` `dunkel` für tiefe Glasur.
 */
export function Abschnittskopf({
  id,
  titel,
  text,
  ziel,
  zielText,
  laut = 'mittel',
  ton = 'hell',
  stufe = 2,
  className,
}: {
  id?: string;
  titel: ReactNode;
  text?: ReactNode;
  ziel?: Ziel;
  zielText?: string;
  laut?: 'laut' | 'mittel' | 'leise';
  ton?: 'hell' | 'dunkel';
  /** Überschriftenebene */
  stufe?: 2 | 3;
  className?: string;
}) {
  const dunkel = ton === 'dunkel';
  const H = `h${stufe}` as const;
  return (
    <div
      className={cn(
        laut === 'mittel' && 'grid items-end gap-x-16 gap-y-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]',
        laut === 'laut' && 'flex flex-col gap-6',
        laut === 'leise' && 'fuge flex flex-col gap-2',
        className,
      )}
    >
      <H
        id={id}
        className={cn(
          'font-bold text-balance',
          laut === 'laut' ? 'text-display-1' : laut === 'mittel' ? 'text-display-2' : 'text-24 leading-tight md:text-30',
        )}
      >
        {titel}
      </H>
      {text || (ziel && zielText) ? (
        <div className="flex flex-col items-start gap-3">
          {text ? (
            <p className={cn('max-w-text text-20 leading-einleitung text-pretty', dunkel ? 'text-gruen-100' : 'text-tinte-2')}>{text}</p>
          ) : null}
          {ziel && zielText ? (
            <Link
              href={ziel}
              className={cn(
                'group inline-flex min-h-12 items-center gap-2 text-20 font-bold underline decoration-2 underline-offset-6',
                dunkel
                  ? 'text-weiss decoration-gold outline-weiss hover:text-gold'
                  : 'text-gruen-800 decoration-tuerkis-hell hover:decoration-gruen-700',
              )}
            >
              {zielText}
              <ArrowRight aria-hidden className="size-5 motion-safe:transition motion-safe:group-hover:translate-x-1" />
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
