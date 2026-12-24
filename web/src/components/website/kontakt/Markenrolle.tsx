'use client';

import '@/app/gestaltung/marken.css';
import { type ReactNode, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { kurve, ruhig } from '@/lib/gestaltung/takt';

type Marke = {
  text: string;
  lang?: string;
  /** Ansage, wenn sie klebt */
  gesagt: string;
  gesicht: ReactNode;
};

/** wie `--dauer-auftritt` */
const FLUG = 640;

/**
 * Rolle mit Briefmarken: Ein Tipp reißt eine ab, sie fliegt auf den Briefbogen (`Markenplatz`) und schreibt den Betreff. Ein zweiter
 * Tipp nimmt sie wieder herunter, eine andere Marke löst sie ab. Ein selbst geschriebener Betreff bleibt immer stehen.
 */
export function Markenrolle({ marken }: { marken: Marke[] }) {
  const [nr, setNr] = useState<number | null>(null);
  const [platz, setPlatz] = useState<HTMLElement | null>(null);
  const start = useRef<DOMRect | null>(null);
  const klebt = useRef<HTMLSpanElement>(null);

  const waehle = (i: number, von: HTMLElement) => {
    const neu = nr === i ? null : i;
    const betreff = document.querySelector<HTMLFormElement>('#nachricht form')?.elements.namedItem('betreff');
    if (betreff instanceof HTMLInputElement && (!betreff.value.trim() || (nr !== null && betreff.value === marken[nr].text))) {
      betreff.value = neu === null ? '' : marken[neu].text;
      betreff.dispatchEvent(new Event('input', { bubbles: true }));
    }
    start.current = von.getBoundingClientRect();
    setPlatz(document.getElementById('brief-marke'));
    setNr(neu);
  };

  useLayoutEffect(() => {
    const el = klebt.current;
    const von = start.current;
    if (nr === null || !el || !von || ruhig()) return;
    const nach = el.getBoundingClientRect();
    el.animate(
      // Ohne Schlussbild: Das Ende ist die Lage aus dem CSS
      [
        {
          translate: `${von.left + von.width / 2 - nach.left - nach.width / 2}px ${von.top + von.height / 2 - nach.top - nach.height / 2}px`,
          scale: von.width / el.offsetWidth,
          rotate: '0deg',
        },
        { offset: 0.35, rotate: '-7deg' },
      ],
      { duration: FLUG, easing: kurve(), id: 'gleitet' },
    );
  }, [nr]);

  return (
    <>
      <ul className="markenrolle" aria-describedby="kontakt-marken-hinweis">
        {marken.map((m, i) => (
          <li key={i} lang={m.lang}>
            <button type="button" aria-pressed={nr === i} onClick={(e) => waehle(i, e.currentTarget)} className="marke">
              {m.gesicht}
            </button>
          </li>
        ))}
      </ul>
      <p role="status" className="sr-only">
        {nr === null ? null : marken[nr].gesagt}
      </p>
      {nr !== null && platz
        ? createPortal(
            <span key={nr} ref={klebt} className="marke-klebt">
              {marken[nr].gesicht}
            </span>,
            platz,
          )
        : null}
    </>
  );
}
