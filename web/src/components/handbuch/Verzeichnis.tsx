'use client';

import '@/app/gestaltung/handbuch.css';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

type Zeile = { anker: string; titel: string };

/** Welches Kapitel gerade zu lesen ist: das letzte, dessen Anfang schon im oberen Drittel steht */
function useStelle(zeilen: readonly Zeile[]): string | undefined {
  const [stelle, setStelle] = useState(zeilen[0]?.anker);
  const reihe = zeilen.map((z) => z.anker).join(' ');
  useEffect(() => {
    const imBlick = new Set<string>();
    const anker = reihe.split(' ');
    const beobachter = new IntersectionObserver(
      (meldungen) => {
        for (const { target, isIntersecting } of meldungen) {
          const a = (target as HTMLElement).dataset.kapitel!;
          if (isIntersecting) imBlick.add(a);
          else imBlick.delete(a);
        }
        const hier = anker.findLast((a) => imBlick.has(a));
        if (hier) setStelle(hier);
      },
      { rootMargin: '0px 0px -67% 0px' },
    );
    for (const a of anker) {
      const k = document.querySelector(`[data-kapitel="${a}"]`);
      if (k) beobachter.observe(k);
    }
    return () => beobachter.disconnect();
  }, [reihe]);
  return stelle;
}

/** Inhaltsverzeichnis neben dem Band: Das Lesezeichen gleitet mit dem Lesen von Kapitel zu Kapitel. */
export function Verzeichnis({ zeilen, name, lang }: { zeilen: readonly Zeile[]; name: string; lang?: string }) {
  const stelle = useStelle(zeilen);
  const liste = useRef<HTMLOListElement>(null);
  const zeichen = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const l = liste.current;
    const z = zeichen.current;
    if (!l || !z) return;
    // Der Titel kann umbrechen: Das Lesezeichen misst die Höhe seiner Zeile
    const setze = () => {
      const zeile = l.querySelector<HTMLElement>('[aria-current]')?.parentElement;
      if (!zeile) return;
      z.style.translate = `0 ${zeile.offsetTop}px`;
      z.style.blockSize = `${zeile.offsetHeight}px`;
      // Mehr Kapitel, als neben den Text passen: Das Verzeichnis rollt mit
      const n = l.parentElement!;
      if (zeile.offsetTop < n.scrollTop || zeile.offsetTop + zeile.offsetHeight > n.scrollTop + n.clientHeight)
        n.scrollTo({ top: zeile.offsetTop - n.clientHeight / 2, behavior: 'instant' });
    };
    setze();
    const waechter = new ResizeObserver(setze);
    waechter.observe(l);
    return () => waechter.disconnect();
  }, [stelle]);
  return (
    <nav aria-label={name} className="hb-verzeichnis">
      <span ref={zeichen} aria-hidden className="hb-lesezeichen" />
      <ol ref={liste} lang={lang}>
        {zeilen.map((z) => (
          <li key={z.anker}>
            <a href={`#${z.anker}`} aria-current={z.anker === stelle ? 'location' : undefined}>
              {z.titel}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
