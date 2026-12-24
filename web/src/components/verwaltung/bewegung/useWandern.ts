'use client';

import { useLayoutEffect, useRef, type RefObject } from 'react';
import { eintritt, kurve, ruhig as wenigBewegung } from '@/lib/gestaltung/takt';

type Ort = { x: number; y: number };
export type Orte = Map<string, Ort>;
type Halt = { el: Element; top: number; scrollY: number };
type Merkmal = {
  orte: Orte;
  /** Schlüssel der Reihe, die obenauf liegt */
  oben: string | null;
  /** Erst auslösen, wenn die Reihen wirklich anders liegen (die Antwort kommt später vom Server) */
  reihe: string | null;
  /** Element, das im Fenster stehen bleibt, seine Höhe darin und der Scrollstand dazu */
  halte: Halt | null;
  ruhig: boolean;
};
export type WandernOptionen = {
  /** Die bewegte Reihe startet auf der Höhe dieses Elements (Geisterbild beim Ablegen), nicht an ihrem alten Platz */
  ab?: Element | null;
  /** Der neue Stand kommt vom Server: Das Gemerkte gilt, bis sich die Folge der Schlüssel ändert */
  warteAufReihe?: boolean;
  /** Dieses Element bleibt unter dem Zeiger stehen: Fällt darüber etwas weg, scrollt die Seite im selben Bild mit */
  halte?: Element | null;
};

/** Alle sichtbaren Reihen im Kasten */
const reihenIn = (kasten: Element) =>
  [...kasten.querySelectorAll<HTMLElement>('[data-wandert]')].filter((el) => el.getClientRects().length > 0);
const folge = (reihen: readonly HTMLElement[]) => reihen.map((el) => el.dataset.wandert).join('|');

/** Ort relativ zur umgebenden wandernden Reihe oder zum Kasten: unabhängig vom Scrollstand, Inneres wandert nicht doppelt. */
function ortVon(el: Element, kasten: Element): Ort {
  const bezug = (el.parentElement?.closest('[data-wandert]') ?? kasten).getBoundingClientRect();
  const r = el.getBoundingClientRect();
  return { x: r.left - bezug.left, y: r.top - bezug.top };
}

function raeume(el: HTMLElement) {
  el.removeEventListener('transitionend', fertig);
  el.removeAttribute('data-unterwegs');
  el.style.removeProperty('transition');
  el.style.removeProperty('translate');
  el.style.removeProperty('scale');
  // Ohne das Attribut liefe der Weg weiter (`transition: all 0s` bricht nichts ab, das Ziel ist ja dasselbe): Der Browser hielte die
  // Reihe noch für unterwegs, und `fokussiereSichtbar` scrollte bei schnellen Klicks nicht mit
  for (const weg of el.getAnimations())
    if (weg instanceof CSSTransition && /^(translate|scale)$/.test(weg.transitionProperty)) weg.cancel();
}
function fertig(e: TransitionEvent) {
  if (e.target === e.currentTarget && e.propertyName === 'translate') raeume(e.currentTarget as HTMLElement);
}

/** Orte aller Reihen, wie sie gerade zu sehen sind; laufende Wege enden damit (der nächste beginnt an der gemessenen Stelle). */
export function misseOrte(kasten: Element): Orte {
  const reihen = reihenIn(kasten);
  const orte = new Map(reihen.map((el) => [el.dataset.wandert ?? '', ortVon(el, kasten)]));
  reihen.forEach(raeume);
  return orte;
}

export { wenigBewegung };

/**
 * Reihen an ihren alten Platz setzen und loslassen. Was neu dazukommt, steht einfach da oder fährt mit einer anderen Reihe mit
 * (`data-wandert-mit="<Schlüssel>"`, z. B. der Inhalt eines gerade geöffneten Fachs mit seinem Griff). Außerhalb des
 * Hakens: Der React-Compiler strich das erzwungene Layout.
 */
export function gleite(kasten: HTMLElement, { orte, oben }: Pick<Merkmal, 'orte' | 'oben'>, versatz = 0) {
  // Erst alles messen, dann alles setzen
  const reihen = reihenIn(kasten);
  const strecke = (el: HTMLElement): Ort | undefined => {
    const alt = orte.get(el.dataset.wandert ?? '');
    if (alt) {
      const neu = ortVon(el, kasten);
      // Gescrollt ist die Seite; was in einer wandernden Reihe liegt, wird an ihr gemessen und merkt davon nichts
      const gescrollt = el.parentElement?.closest('[data-wandert]') ? 0 : versatz;
      return { x: alt.x - neu.x, y: alt.y - neu.y + gescrollt };
    }
    const fuehrt = el.dataset.wandertMit && reihen.find((r) => r.dataset.wandert === el.dataset.wandertMit);
    return fuehrt ? strecke(fuehrt) : undefined;
  };
  const wege = reihen.flatMap((el) => {
    const weg = strecke(el);
    return !weg || (Math.abs(weg.x) < 1 && Math.abs(weg.y) < 1) ? [] : [{ el, ...weg }];
  });
  for (const { el, x, y } of wege) {
    const obenauf = el.dataset.wandert === oben;
    el.style.transition = 'none';
    el.style.translate = `${x}px ${y}px`;
    if (obenauf) el.style.scale = '1.01';
    el.dataset.unterwegs = obenauf ? 'oben' : '';
  }
  // Listen vom Server (`Listenweg`): Neue Zeilen blenden kurz ein, sonst steht Neues einfach da
  if (kasten.dataset.zug === 'ruhig') {
    const easing = kurve();
    reihen
      .filter((el) => !orte.has(el.dataset.wandert ?? ''))
      .forEach((el, nr) => el.animate({ opacity: [0, 1] }, { ...eintritt(nr, orte.size > 0), easing, fill: 'backwards' }));
  }
  // Der alte Platz muss gezeichnet gelten, bevor der Weg beginnt
  void kasten.offsetWidth;
  for (const { el } of wege) {
    el.style.removeProperty('transition');
    el.style.removeProperty('translate');
    el.style.removeProperty('scale');
    el.addEventListener('transitionend', fertig);
  }
}

/**
 * Seite so weit scrollen, dass das Element wieder dort steht, wo es war. Ergebnis: die Strecke seit dem Merken – oft hat der
 * Browser beim Messen selbst schon nachgescrollt (Scroll Anchoring).
 */
function halteFest({ el, top, scrollY }: Halt): number {
  window.scrollBy({ top: el.getBoundingClientRect().top - top, behavior: 'instant' });
  return window.scrollY - scrollY;
}

/**
 * Reihen wandern an ihren neuen Platz, statt zu springen (ADR 0055 „Flüssig“). Jede Reihe im Kasten trägt
 * `data-wandert="<Schlüssel>"`. Vor der Änderung `merke(schlüssel)` im Ereignis aufrufen; nach dem Zeichnen gleiten alle Reihen,
 * die nun anderswo liegen, per `translate` von ihrem alten Platz an den neuen (`[data-unterwegs]` in verwaltung.css). Die bewegte
 * Reihe liegt obenauf und ist beim Start 1 % größer. Ein zweiter Klick mitten in der Bewegung setzt dort an, wo die Reihe gerade
 * steht. Bei reduzierter Bewegung geschieht nichts.
 *
 * Ändert sich die Liste ohne eigenes Ereignis (Seitenwechsel, Filter vom Server), hilft stattdessen `Wandern.tsx`.
 *
 * Wer nach dem Verschieben den Fokus setzt (`fokussiereSichtbar`), tut das in einem `useLayoutEffect` VOR diesem Haken: Dann
 * liegen die Reihen noch unbewegt an ihrem neuen Platz und der Browser scrollt an die richtige Stelle.
 */
export function useWandern(kasten: RefObject<HTMLElement | null>): (oben?: string | null, optionen?: WandernOptionen) => void {
  const gemerkt = useRef<Merkmal | null>(null);

  // Ohne Abhängigkeiten: läuft nach jedem Zeichnen, tut aber nur nach `merke` etwas
  useLayoutEffect(() => {
    const vorher = gemerkt.current;
    const k = kasten.current;
    if (!vorher || !k) return;
    if (vorher.reihe !== null && vorher.reihe === folge(reihenIn(k))) return;
    gemerkt.current = null;
    const gescrollt = vorher.halte ? halteFest(vorher.halte) : 0;
    if (!vorher.ruhig) gleite(k, vorher, gescrollt);
  });

  return (oben = null, { ab, warteAufReihe = false, halte } = {}) => {
    const k = kasten.current;
    const ruhig = wenigBewegung();
    if (!k || (ruhig && !halte)) return;
    const reihe = warteAufReihe ? folge(reihenIn(k)) : null;
    const orte = misseOrte(k);
    // Nur die Höhe des Geisterbilds: Eine breite Reihe, die auch seitlich dort begänne, ragte aus der Seite
    if (oben && ab) orte.set(oben, { x: orte.get(oben)?.x ?? 0, y: ortVon(ab, k).y });
    gemerkt.current = {
      orte,
      oben,
      reihe,
      ruhig,
      halte: halte ? { el: halte, top: halte.getBoundingClientRect().top, scrollY: window.scrollY } : null,
    };
  };
}
