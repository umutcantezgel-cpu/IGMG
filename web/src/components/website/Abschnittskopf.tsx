import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from '@/i18n/link';
import { cn } from '@/lib/utils';
import type { Ziel } from './navigation';

/**
 * Kopf eines Abschnitts (Redesign, ADR 0055): großer Titel links, Erklärung und Weg rechts auf derselben Grundlinie. `ton`
 * `dunkel` für Abschnitte auf tiefer Glasur.
 */
export function Abschnittskopf({
  id,
  titel,
  text,
  ziel,
  zielText,
  ton = 'hell',
  className,
}: {
  id: string;
  titel: ReactNode;
  text?: ReactNode;
  ziel?: Ziel;
  zielText?: string;
  ton?: 'hell' | 'dunkel';
  className?: string;
}) {
  const dunkel = ton === 'dunkel';
  return (
    <div className={cn('grid items-end gap-x-16 gap-y-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]', className)}>
      <h2 id={id} className="text-display-2 font-bold text-balance">
        {titel}
      </h2>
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
    </div>
  );
}
