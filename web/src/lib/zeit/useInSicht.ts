import { type RefObject, useEffect, useState } from 'react';

/**
 * Wird wahr, sobald das Element in die Nähe des Bildschirms rollt, und bleibt es. Für Inseln unter dem Falz, deren Code
 * erst dann geladen wird (H-L01, JS ≤ 180 kB). Ohne IntersectionObserver bleibt die Vorschau stehen.
 */
export function useInSicht(ziel: RefObject<HTMLElement | null>, rand = '400px'): boolean {
  const [nah, setNah] = useState(false);
  useEffect(() => {
    const e = ziel.current;
    if (!e || nah || typeof IntersectionObserver === 'undefined') return;
    const beobachter = new IntersectionObserver((l) => l.some((x) => x.isIntersecting) && setNah(true), { rootMargin: rand });
    beobachter.observe(e);
    return () => beobachter.disconnect();
  }, [ziel, nah, rand]);
  return nah;
}
