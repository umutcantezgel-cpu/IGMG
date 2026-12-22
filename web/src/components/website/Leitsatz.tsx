import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * Leitsatz (ADR 0055): genau ein Satz je Seite in der Federschrift, zwei bis fünf Zeilen, viel Luft darum. Beim Lesen
 * fließt die Tinte durch die Zeilen (nur CSS; reduziert oder ohne Unterstützung steht er fertig da). Nie für Koranverse.
 */
export function Leitsatz({
  children,
  lang,
  als: Als = 'p',
  className,
}: {
  children: ReactNode;
  lang?: string;
  als?: 'p' | 'h2' | 'blockquote';
  className?: string;
}) {
  return (
    <Als lang={lang} className={cn('leitsatz', className)}>
      <span>{children}</span>
    </Als>
  );
}
