'use client';

import '@/app/gestaltung/rechtstext.css';
import { useEffect, useRef, useState } from 'react';
import { klassen } from '@/lib/klassen';

/** Ein Sprungziel: Kennung des Abschnitts (id am `section`) und sein sichtbarer Titel. */
export type InhaltsPunkt = { id: string; titel: string };

/**
 * Inhaltsverzeichnis der Rechtsseiten (Kern K-003, K-009): Sprünge auf die Abschnitte. Am Telefon eine Leiste zum
 * Wischen, die beim Lesen oben stehen bleibt; dazwischen eine Liste mit Trennlinien, ab lg eine Seitenleiste mit Markierung am aktiven Abschnitt.
 * Ohne JavaScript ist die Liste voll nutzbar. Mit JavaScript trägt der gerade gelesene Abschnitt
 * `aria-current="location"` (IntersectionObserver, ohne Abhängigkeit). Titel kommen als Props vom Aufrufer (K-02).
 */
export function Inhaltsverzeichnis({ punkte, titel, className }: { punkte: InhaltsPunkt[]; titel?: string; className?: string }) {
  const [aktiv, setAktiv] = useState<string | null>(null);
  const liste = useRef<HTMLUListElement>(null);
  const kennungen = punkte.map((p) => p.id).join(' ');

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const ids = kennungen.split(' ').filter(Boolean);
    const sichtbar = new Set<string>();
    // Leseband: die oberen 40 % des Fensters (rootMargin). Aktiv ist der Abschnitt, der darin am spätesten beginnt; der vorige
    // Abschnitt reicht bei Sprüngen (scroll-mt) oft noch hinein und soll nicht gewinnen.
    const beobachter = new IntersectionObserver(
      (eintraege) => {
        for (const e of eintraege) {
          if (e.isIntersecting) sichtbar.add(e.target.id);
          else sichtbar.delete(e.target.id);
        }
        const letzter = [...ids].reverse().find((id) => sichtbar.has(id));
        if (!letzter) return;
        setAktiv(letzter);
        // Telefon: Die Leiste rollt den gelesenen Abschnitt ins Bild
        const punkt = liste.current?.querySelector<HTMLElement>(`a[href="#${letzter}"]`);
        if (punkt) liste.current?.scrollTo({ left: punkt.offsetLeft - 16 });
      },
      { rootMargin: '0px 0px -60% 0px' },
    );
    for (const id of ids) {
      const ziel = document.getElementById(id);
      if (ziel) beobachter.observe(ziel);
    }
    return () => beobachter.disconnect();
  }, [kennungen]);

  return (
    <nav
      aria-label={titel}
      className={klassen('flex flex-col gap-2 max-md:-mx-4 max-md:border-b-2 max-md:border-tinte max-md:bg-papier max-md:px-4', className)}
    >
      {titel ? <p className="text-18 font-bold text-tinte-2 max-md:sr-only">{titel}</p> : null}
      <ul
        ref={liste}
        data-art="knoepfe"
        className="rechts-inhalt haus-wisch relative flex flex-col divide-rand border-y-2 border-tinte max-md:gap-6! md:divide-y md:max-lg:grid md:max-lg:grid-cols-2 md:max-lg:gap-x-8"
      >
        {punkte.map((p) => {
          const ist = p.id === aktiv;
          return (
            <li key={p.id}>
              <a
                href={`#${p.id}`}
                aria-current={ist ? 'location' : undefined}
                className={klassen(
                  'flex min-h-12 items-center gap-2 py-1.5 leading-tight font-bold no-underline transition duration-(--dauer-rueckmeldung) hover:text-gruen-800 hover:underline',
                  ist
                    ? "text-tinte before:size-3 before:shrink-0 before:bg-gruen-700 before:content-[''] before:sternform"
                    : 'text-tinte-2',
                )}
              >
                {p.titel}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
