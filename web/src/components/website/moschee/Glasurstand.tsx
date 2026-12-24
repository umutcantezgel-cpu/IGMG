'use client';

import '@/app/gestaltung/raum.css';
import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import { klassen } from '@/lib/klassen';
import { GLASUR_SPEICHER, STATIONEN } from './stationen';

export type Glasurtexte = {
  leer: string;
  /** mit `{nr}` */
  stand: string;
  fertig: string;
  ganz: string;
  neu: string;
};

const hoerer = new Set<() => void>();
/** Auch für `Zusammenstellen`: Was besucht ist, steht dort schon auf der Liste */
export function abonniereGlasur(h: () => void) {
  hoerer.add(h);
  addEventListener('storage', h);
  return () => {
    hoerer.delete(h);
    removeEventListener('storage', h);
  };
}
/** Besuchte Stationen in fester Reihenfolge; ohne Speicher `null`: Dann bleibt der Raum farbig */
export function liesGlasur(): string | null {
  try {
    const da = new Set((localStorage.getItem(GLASUR_SPEICHER) ?? '').split(' '));
    return STATIONEN.filter((s) => da.has(s.id))
      .map((s) => s.id)
      .join(' ');
  } catch {
    return null;
  }
}
function schreibe(stand: string) {
  try {
    localStorage.setItem(GLASUR_SPEICHER, stand);
  } catch {
    // Speicher voll oder gesperrt: Der Raum bleibt, wie er ist
  }
  hoerer.forEach((h) => h());
}

/** Je weiter eine Form vom Stern des Dings wegreicht, desto später kommt ihre Farbe: `--zug` von 0 bis 1 */
function vomStern(raum: HTMLElement, id: string) {
  const stern = raum.querySelector(`[data-station='${id}']`)?.getBoundingClientRect();
  if (!stern) return;
  const [x, y] = [stern.x + stern.width / 2, stern.y + stern.height / 2];
  const formen = [...raum.querySelectorAll<SVGElement>(`.raum-welt [data-ding='${id}'] :is(path, circle, ellipse, .raum-erbt)`)];
  const weiten = formen.map((f) => {
    const r = f.getBoundingClientRect();
    return r.width || r.height ? Math.hypot(Math.max(x - r.left, r.right - x), Math.max(y - r.top, r.bottom - y)) : 0;
  });
  const ganz = Math.max(...weiten, 1);
  formen.forEach((f, i) => f.style.setProperty('--zug', (weiten[i] / ganz).toFixed(2)));
}

/**
 * Das Gedächtnis des Raums: Wer eine Station besucht, gibt ihr Farbe. Der Stand liegt nur in diesem Browser und steht als
 * `data-glasur` am `.raum`; das Bild dazu macht `gestaltung/raum.css`. `data-frisch` nennt das Ding, das gerade glasiert wird.
 */
export function Glasurstand({ texte }: { texte: Glasurtexte }) {
  const stand = useSyncExternalStore(abonniereGlasur, liesGlasur, () => null);
  const wurzel = useRef<HTMLDivElement>(null);
  const besucht = stand ? stand.split(' ').length : 0;
  const fertig = besucht === STATIONEN.length;

  useLayoutEffect(() => {
    const raum = wurzel.current?.closest<HTMLElement>('.raum');
    if (!raum || stand === null) return;
    raum.dataset.glasur = stand;
    raum.toggleAttribute('data-ganz', fertig);
  }, [stand, fertig]);

  useEffect(() => {
    // Am Dokument, also nach dem Rätsel: Eine falsche Antwort hat die Kamera dann schon zurückgestellt und zählt nicht
    const besuch = (e: Event) => {
      const feld = e.target;
      const raum = wurzel.current?.closest<HTMLElement>('.raum');
      if (!raum || !(feld instanceof HTMLInputElement) || !raum.contains(feld) || !feld.checked) return;
      const bisher = liesGlasur();
      if (bisher === null || !STATIONEN.some((s) => s.id === feld.value)) return;
      if (bisher.split(' ').includes(feld.value)) {
        delete raum.dataset.frisch;
        return;
      }
      raum.dataset.frisch = feld.value;
      vomStern(raum, feld.value);
      schreibe(`${bisher} ${feld.value}`.trim());
      if (liesGlasur()?.split(' ').length === STATIONEN.length) raum.dataset.leuchtet = '';
    };
    document.addEventListener('change', besuch);
    return () => document.removeEventListener('change', besuch);
  }, []);

  // Der gedrückte Knopf verschwindet danach: Der Fokus geht an das Feld, das jetzt gilt
  const uebersicht = () => {
    const feld = document.getElementById('station-raum');
    feld?.click();
    feld?.focus({ preventScroll: true });
  };
  const vonVorn = () => {
    const raum = wurzel.current?.closest<HTMLElement>('.raum');
    delete raum?.dataset.frisch;
    delete raum?.dataset.leuchtet;
    schreibe('');
    uebersicht();
  };
  const knopf =
    'min-h-12 cursor-pointer px-3 text-18 font-bold underline decoration-gold decoration-2 underline-offset-6 outline-weiss hover:no-underline';

  // Am Rechner steht die Zeile hinter der letzten Station: Die feste Breite hält deren Reihe ruhig, wenn der Text dazukommt
  return (
    <div ref={wurzel} className="flex min-h-14 flex-wrap items-center gap-x-3 px-4 pb-2 md:px-8 lg:min-h-16 lg:w-104 lg:px-3 lg:pb-0">
      {stand === null ? null : (
        <>
          <p className={klassen('py-1 text-18 text-pretty', fertig && 'raum-nur-ganz')}>
            {fertig ? texte.fertig : besucht ? texte.stand.replace('{nr}', String(besucht)) : texte.leer}
          </p>
          {fertig ? (
            <button type="button" onClick={uebersicht} className={klassen('raum-nur-nah', knopf)}>
              {texte.ganz}
            </button>
          ) : null}
          {besucht ? (
            <button type="button" onClick={vonVorn} className={knopf}>
              {texte.neu}
            </button>
          ) : null}
        </>
      )}
    </div>
  );
}
