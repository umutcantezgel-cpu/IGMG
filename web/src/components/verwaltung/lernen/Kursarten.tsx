'use client';

import '@/app/gestaltung/register.css';
import { type CSSProperties, type KeyboardEvent, type ReactNode, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { merkeFeld } from '@/lib/gestaltung/gleiten';
import { cn } from '@/lib/utils';
import { stufenGlasur } from './planerfliesen';

export type Kursartreiter = { schluessel: string; name: string; anzahl: number; inhalt: ReactNode };

const ANKER = '#kursart-';
/** `history.replaceState` meldet keinen Ankerwechsel: Der Reiter sagt es selbst */
const WECHSEL = 'igmg:kursart';
function abonniere(melden: () => void) {
  window.addEventListener('hashchange', melden);
  window.addEventListener(WECHSEL, melden);
  return () => {
    window.removeEventListener('hashchange', melden);
    window.removeEventListener(WECHSEL, melden);
  };
}

/**
 * Die Kursarten des Lehrplans als Karteireiter (WAI-ARIA „Tabs“): Der gewählte steht höher, darunter liegen nur seine Stufen.
 * Der Reiter steht als Anker in der Adresse (`#kursart-tecvid`), wie ihn die Actions und der Planer nutzen; ohne Anker gilt
 * `vorgabe` (die Kursart der zuletzt geänderten Stufe).
 */
export function Kursarten({ reiter, vorgabe, name }: { reiter: Kursartreiter[]; vorgabe?: string; name: string }) {
  const anker = useSyncExternalStore(
    abonniere,
    () => window.location.hash,
    () => '',
  );
  const gibtEs = (k: string | undefined) => reiter.some((r) => r.schluessel === k);
  const ausAnker = anker.startsWith(ANKER) ? anker.slice(ANKER.length) : undefined;
  const offen = gibtEs(ausAnker) ? ausAnker : gibtEs(vorgabe) ? vorgabe : reiter[0]?.schluessel;
  /** Seite, von der das neue Feld kommt (1 rechts, -1 links); 0 beim Laden: Dann steht es sofort da */
  const [seite, setSeite] = useState(0);
  const huelle = useRef<HTMLDivElement>(null);
  const knoepfe = useRef<Record<string, HTMLButtonElement | null>>({});

  // Von einem Verweis mit Anker her (Planer): Der Browser fand den Abschnitt noch verborgen vor und konnte ihn nicht ins Bild
  // holen. Nach einer Action steht `vorgabe` fest; dann hält die Stufenliste die Seite an ihrer Stelle.
  const kommtVonAussen = useRef(vorgabe === undefined);
  useLayoutEffect(() => {
    const ziel = window.location.hash;
    if (kommtVonAussen.current && ziel.startsWith(ANKER)) document.getElementById(ziel.slice(1))?.scrollIntoView({ block: 'nearest' });
  }, []);

  const zeige = (k: string) => {
    if (k === offen) return;
    const lage = (s: string | undefined) => reiter.findIndex((r) => r.schluessel === s);
    const ruecke = merkeFeld(huelle.current);
    window.history.replaceState(null, '', ANKER + k);
    flushSync(() => {
      setSeite(lage(k) > lage(offen) ? 1 : -1);
      window.dispatchEvent(new Event(WECHSEL));
    });
    ruecke?.();
  };
  const taste = (e: KeyboardEvent) => {
    const i = reiter.findIndex((r) => r.schluessel === offen);
    const letzte = reiter.length - 1;
    const ziel =
      e.key === 'ArrowRight'
        ? i === letzte
          ? 0
          : i + 1
        : e.key === 'ArrowLeft'
          ? i === 0
            ? letzte
            : i - 1
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? letzte
              : -1;
    const k = reiter[ziel]?.schluessel;
    if (!k) return;
    e.preventDefault();
    zeige(k);
    knoepfe.current[k]?.focus();
  };

  return (
    <div ref={huelle} className="flex flex-col">
      <div role="tablist" aria-label={name} onKeyDown={taste} className="kursreiter max-md:-mx-4">
        {reiter.map((r, i) => {
          const an = r.schluessel === offen;
          return (
            <button
              key={r.schluessel}
              ref={(el) => {
                knoepfe.current[r.schluessel] = el;
              }}
              type="button"
              role="tab"
              id={`kursart-${r.schluessel}-reiter`}
              aria-selected={an}
              aria-controls={`kursart-${r.schluessel}`}
              tabIndex={an ? 0 : -1}
              onClick={() => zeige(r.schluessel)}
              className={cn(
                'flex min-w-0 cursor-pointer flex-col justify-between gap-3 px-2 pt-3 pb-5 text-left -outline-offset-4 outline-current md:gap-5 md:p-4 md:pb-6',
                stufenGlasur(i + 1),
              )}
            >
              <span className="font-display text-16 leading-none font-bold md:text-24">{r.name}</span>
              <span className="zeit text-36 leading-none md:text-48">{r.anzahl}</span>
            </button>
          );
        })}
      </div>
      {reiter.map((r) => (
        <section
          key={r.schluessel}
          id={`kursart-${r.schluessel}`}
          role="tabpanel"
          aria-labelledby={`kursart-${r.schluessel}-titel`}
          hidden={r.schluessel !== offen}
          className={cn('formabschnitt scroll-mt-40', r.schluessel === offen && seite !== 0 && 'reiterfeld')}
          style={{ '--seite': seite || 1 } as CSSProperties}
        >
          {r.inhalt}
        </section>
      ))}
    </div>
  );
}
