'use client';

import { CircleAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';

export type Kapitelzeile = { id: string; titel: string; platzhalter: number; bemaengelt: boolean; geaendert: boolean };

/**
 * Wo man gerade ist: das Kapitel, in dem der Fokus steht, solange man es sieht; sonst das oberste im Blick. Ohne Lauscher am
 * Scrollen – der Beobachter meldet nur, welches Kapitel in den mittleren Teil des Fensters kommt oder ihn verlässt.
 */
function useStelle(ids: readonly string[]): string {
  const [imBlick, setImBlick] = useState<ReadonlySet<string>>(new Set());
  const [fokus, setFokus] = useState<string | null>(null);
  const reihe = ids.join(' ');
  useEffect(() => {
    const kapitel = reihe.split(' ').flatMap((id) => document.getElementById(`abschnitt-${id}`) ?? []);
    const beobachter = new IntersectionObserver(
      (meldungen) =>
        setImBlick((alt) => {
          const neu = new Set(alt);
          for (const { target, isIntersecting } of meldungen) {
            const id = (target as HTMLElement).dataset.kapitel ?? '';
            if (isIntersecting) neu.add(id);
            else neu.delete(id);
          }
          return neu;
        }),
      { rootMargin: '-15% 0px -20% 0px' },
    );
    kapitel.forEach((k) => beobachter.observe(k));
    const merke = (e: FocusEvent) => {
      const ziel = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-kapitel]') : null;
      if (ziel?.dataset.kapitel) setFokus(ziel.dataset.kapitel);
    };
    document.addEventListener('focusin', merke);
    return () => {
      beobachter.disconnect();
      document.removeEventListener('focusin', merke);
    };
  }, [reihe]);
  if (fokus && imBlick.has(fokus)) return fokus;
  return ids.find((id) => imBlick.has(id)) ?? ids[0];
}

/**
 * Inhaltsverzeichnis eines langen Formulars: neben den Kapiteln eine stehende Spalte, am Telefon eine Reihe zum Wischen, die
 * oben kleben bleibt. Jede Zeile führt zu ihrem Kapitel und öffnet es; daran steht, was dort noch zu tun ist.
 */
export function Kapitelweiser({ zeilen, waehle }: { zeilen: readonly Kapitelzeile[]; waehle: (id: string) => void }) {
  const t = useTranslations('verwaltung.seiteninhalte');
  const stelle = useStelle(zeilen.map((z) => z.id));
  const reihe = useRef<HTMLOListElement>(null);
  // In der Reihe am Telefon rückt das laufende Kapitel ins Bild; die Seite selbst rollt dabei nicht
  useEffect(() => {
    const liste = reihe.current;
    const zeile = liste?.querySelector<HTMLElement>('[aria-current]')?.parentElement;
    if (!liste || !zeile || liste.scrollWidth <= liste.clientWidth) return;
    const ruhig = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    liste.scrollTo({ left: zeile.offsetLeft - (liste.clientWidth - zeile.offsetWidth) / 2, behavior: ruhig ? 'auto' : 'smooth' });
  }, [stelle]);
  return (
    <nav aria-label={t('abschnitteTitel')} className="kapitelweiser">
      <ol ref={reihe}>
        {zeilen.map(({ id, titel, platzhalter, bemaengelt, geaendert }) => (
          <li key={id}>
            <a
              href={`#abschnitt-${id}`}
              aria-current={id === stelle ? 'location' : undefined}
              onClick={(e) => {
                e.preventDefault();
                waehle(id);
              }}
            >
              <span>{titel}</span>
              {bemaengelt ? (
                <span className="kapitelmarke text-fehler">
                  <CircleAlert aria-hidden className="size-5" />
                  <span>{t('stand.fehler')}</span>
                </span>
              ) : geaendert ? (
                <span className="kapitelmarke">
                  <span aria-hidden className="statusstern kapitelstern" />
                  <span>{t('kapitelOffen')}</span>
                </span>
              ) : null}
              {platzhalter > 0 ? (
                <span className="platzhalterzahl">
                  <span aria-hidden>{platzhalter}</span>
                  <span className="sr-only">{t('offenePlatzhalter', { anzahl: platzhalter })}</span>
                </span>
              ) : null}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
