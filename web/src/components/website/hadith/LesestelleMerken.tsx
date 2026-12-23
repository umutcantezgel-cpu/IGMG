'use client';

import { useEffect, useRef } from 'react';
import { HADITH_STELLE } from './lesestelle';

/**
 * Merkt sich beim Lesen, welcher Hadith gerade in der Mitte des Fensters steht (nur auf diesem Gerät). Dasselbe Verfahren wie im
 * Koran-Leser; ohne Speicher bleibt es ohne Folgen.
 */
export function LesestelleMerken({ buch, teil }: { buch: number; teil: number }) {
  const ort = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!ort.current?.parentElement || typeof IntersectionObserver === 'undefined') return;
    const beobachter = new IntersectionObserver(
      (eintraege) => {
        const el = eintraege.findLast((e) => e.isIntersecting)?.target as HTMLElement | undefined;
        if (!el) return;
        const hadith = Number(el.dataset.imBuch) || undefined;
        try {
          localStorage.setItem(HADITH_STELLE, JSON.stringify({ buch, teil, nummer: el.id.slice(2), hadith }));
        } catch {
          // Kein Speicher: Es gibt dann kein Leseband
        }
      },
      { rootMargin: '-45% 0px -54% 0px' },
    );
    for (const el of ort.current.parentElement.querySelectorAll('article[data-im-buch]')) beobachter.observe(el);
    return () => beobachter.disconnect();
  }, [buch, teil]);
  return <span ref={ort} hidden />;
}
