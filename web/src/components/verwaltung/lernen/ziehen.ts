'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';

/**
 * Ziehen und Ablegen mit Pointer Events, ohne Bibliothek (Lehrplan-Planer, ADR 0054; Vorbild `Wellenform.tsx`): Maus,
 * Finger und Stift. Der Griff fängt den Zeiger (`setPointerCapture`) und trägt `touch-none`, damit der Finger zieht statt
 * zu scrollen. Gezogen wird erst ab einigen Pixeln Weg (ein Tippen bleibt ein Tippen). Ein Geisterbild folgt dem Zeiger
 * per `transform` (direkt am Element, ohne neues Rendern je Bewegung); Ablageziele tragen `data-ablage="<ziel>"` und
 * werden über `elementFromPoint` gefunden – das Geisterbild selbst ist `pointer-events-none`. Am oberen Fensterrand und
 * über der klebenden Speicherleiste scrollt die Seite mit. Esc bricht ab. Ziehen ist nie die einzige Bedienung (WCAG 2.5.7): Knöpfe und
 * Tastatur leisten dasselbe.
 */
export type ZugQuelle = { art: 'karte' | 'chip'; stufeId: string; von: string | null };
/** `Q` beschreibt, was gezogen wird: im Planer eine Stufe (`ZugQuelle`), in Reihenfolgen eine Reihe (`bewegung/Reihenzug.tsx`). */
export type Zug<Q extends object = ZugQuelle> = Q & { ziel: string | null };

type Optionen<Q> = {
  darfAblegen: (quelle: Q, ziel: string) => boolean;
  ablegen: (quelle: Q, ziel: string) => void;
  abgebrochen: () => void;
};

type Lauf<Q> = {
  quelle: Q;
  element: HTMLElement;
  pointerId: number;
  startX: number;
  startY: number;
  x: number;
  y: number;
  aktiv: boolean;
  ziel: string | null;
  bild: number;
  /** Höhe der klebenden Speicherleiste unten (`--leiste-hoehe`, `useLeistenAbstand`): Dort beginnt die untere Randzone. */
  leiste: number;
  /** Klebendes Band oben (`data-zugband`, Schuljahresband): Darüber rollt es quer mit, die obere Randzone beginnt erst darunter. */
  band: HTMLElement | null;
};

/** Weg in Pixeln, ab dem aus einem Druck ein Zug wird (Finger etwas großzügiger). */
const SCHWELLE = { mouse: 5, pen: 6, touch: 8 } as const;
/** Randzone fürs Mitscrollen und größter Schritt je Bild. */
const RAND = 72;
const SCHRITT = 18;
/** Versatz des Geisterbilds zum Zeiger, damit es den Finger nicht verdeckt. */
const VERSATZ = { x: 14, y: 14 };

/** Mitscrollen am Fensterrand, solange gezogen wird (Bildschleife nur während des Zugs). */
function mitscrollen<Q>(lauf: RefObject<Lauf<Q> | null>, pruefeZiel: () => void): void {
  const l = lauf.current;
  if (!l?.aktiv) return;
  const band = l.band?.getBoundingClientRect();
  if (band && l.y >= band.top && l.y <= band.bottom) {
    const links = band.left + RAND - l.x;
    const rechts = l.x - (band.right - RAND);
    const quer = links > 0 ? -Math.min(SCHRITT, links / 4) : rechts > 0 ? Math.min(SCHRITT, rechts / 4) : 0;
    if (quer) {
      l.band?.firstElementChild?.scrollBy(quer, 0);
      pruefeZiel();
    }
  } else {
    const oben = RAND + (band && band.top < 1 ? band.bottom : 0) - l.y;
    const unten = l.y - (window.innerHeight - l.leiste - RAND);
    const schritt = oben > 0 ? -Math.min(SCHRITT, oben / 3) : unten > 0 ? Math.min(SCHRITT, unten / 3) : 0;
    if (schritt) {
      window.scrollBy(0, schritt);
      pruefeZiel();
    }
  }
  l.bild = requestAnimationFrame(() => mitscrollen(lauf, pruefeZiel));
}

/** Elemente, auf denen ein Druck kein Zug ist (eigene Bedienung). */
const BEDIENUNG = 'button, a, input, select, textarea, label, [role="button"]';

export function useZiehen<Q extends object = ZugQuelle>(
  optionen: Optionen<Q>,
): {
  zug: Zug<Q> | null;
  geistRef: RefObject<HTMLDivElement | null>;
  griff: (quelle: Q) => {
    onPointerDown: (e: ReactPointerEvent<HTMLElement>) => void;
    onPointerMove: (e: ReactPointerEvent<HTMLElement>) => void;
    onPointerUp: (e: ReactPointerEvent<HTMLElement>) => void;
    onPointerCancel: (e: ReactPointerEvent<HTMLElement>) => void;
    onLostPointerCapture: (e: ReactPointerEvent<HTMLElement>) => void;
  };
} {
  const [zug, setZug] = useState<Zug<Q> | null>(null);
  const geistRef = useRef<HTMLDivElement | null>(null);
  const lauf = useRef<Lauf<Q> | null>(null);
  const aktuell = useRef(optionen);
  useEffect(() => {
    aktuell.current = optionen;
  });

  const setzeGeist = useCallback(() => {
    const l = lauf.current;
    const g = geistRef.current;
    if (!l || !g) return;
    // Am rechten Rand bleibt das Geisterbild ganz im Fenster; über dem Band hängt es darunter und verdeckt keinen Stern
    const band = l.band?.getBoundingClientRect();
    const ueberBand = band && l.y >= band.top && l.y <= band.bottom;
    const x = Math.min(l.x + VERSATZ.x, window.innerWidth - g.offsetWidth - 8);
    g.style.transform = `translate3d(${x}px, ${ueberBand ? band.bottom + 8 : l.y + VERSATZ.y}px, 0)`;
  }, []);

  /** Ziel unter dem Zeiger (nur erlaubte Ziele, sonst null); bei Wechsel neu rendern (Hervorhebung). */
  const pruefeZiel = useCallback(() => {
    const l = lauf.current;
    if (!l?.aktiv) return;
    const el = document.elementFromPoint(l.x, l.y)?.closest<HTMLElement>('[data-ablage]');
    const roh = el?.dataset.ablage ?? null;
    const ziel = roh && aktuell.current.darfAblegen(l.quelle, roh) ? roh : null;
    if (ziel !== l.ziel) {
      l.ziel = ziel;
      setZug({ ...l.quelle, ziel });
    }
  }, []);

  const beende = useCallback((ablegen: boolean) => {
    const l = lauf.current;
    if (!l) return;
    lauf.current = null;
    cancelAnimationFrame(l.bild);
    if (l.element.hasPointerCapture(l.pointerId)) l.element.releasePointerCapture(l.pointerId);
    document.body.style.removeProperty('user-select');
    document.body.style.removeProperty('cursor');
    setZug(null);
    if (!l.aktiv) return;
    if (ablegen && l.ziel) aktuell.current.ablegen(l.quelle, l.ziel);
    else aktuell.current.abgebrochen();
  }, []);

  // Esc bricht einen laufenden Zug ab
  useEffect(() => {
    if (!zug) return;
    const taste = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      beende(false);
    };
    window.addEventListener('keydown', taste);
    return () => window.removeEventListener('keydown', taste);
  }, [zug, beende]);

  // Das Geisterbild erscheint erst mit dem Zug: gleich an die Zeigerstelle setzen
  useLayoutEffect(() => {
    if (zug) setzeGeist();
  }, [zug, setzeGeist]);

  // Beim Verlassen der Seite mitten im Zug: aufräumen
  useEffect(() => () => beende(false), [beende]);

  const griff = useCallback(
    (quelle: Q) => ({
      onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
        if (lauf.current || !e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
        // Menüs liegen im Portal, ihre Ereignisse kommen trotzdem hier vorbei: Nur was im Element selbst liegt, wird gezogen
        if (!e.currentTarget.contains(e.target as Element) || (e.target as Element).closest(BEDIENUNG)) return;
        // Finger und Stift nur am Griff (sonst bliebe die Seite auf dem Telefon nicht scrollbar)
        if (e.pointerType !== 'mouse' && !(e.target as Element).closest('[data-griff]')) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        lauf.current = {
          quelle,
          element: e.currentTarget,
          pointerId: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          x: e.clientX,
          y: e.clientY,
          aktiv: false,
          ziel: null,
          bild: 0,
          leiste: Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--leiste-hoehe')) || 0,
          band: e.currentTarget.closest('[data-planer]')?.querySelector<HTMLElement>('[data-zugband]') ?? null,
        };
      },
      onPointerMove: (e: ReactPointerEvent<HTMLElement>) => {
        const l = lauf.current;
        if (!l || e.pointerId !== l.pointerId) return;
        l.x = e.clientX;
        l.y = e.clientY;
        if (!l.aktiv) {
          const schwelle = SCHWELLE[e.pointerType as keyof typeof SCHWELLE] ?? SCHWELLE.touch;
          if (Math.hypot(l.x - l.startX, l.y - l.startY) < schwelle) return;
          l.aktiv = true;
          document.body.style.userSelect = 'none';
          document.body.style.cursor = 'grabbing';
          setZug({ ...quelle, ziel: null });
          l.bild = requestAnimationFrame(() => mitscrollen(lauf, pruefeZiel));
        }
        setzeGeist();
        pruefeZiel();
      },
      onPointerUp: (e: ReactPointerEvent<HTMLElement>) => {
        if (lauf.current?.pointerId === e.pointerId) beende(true);
      },
      onPointerCancel: (e: ReactPointerEvent<HTMLElement>) => {
        if (lauf.current?.pointerId === e.pointerId) beende(false);
      },
      onLostPointerCapture: (e: ReactPointerEvent<HTMLElement>) => {
        // Nach dem Loslassen kommt der Verlust ohnehin; sonst (Element entfernt, System greift ein) abbrechen
        if (lauf.current?.pointerId === e.pointerId) beende(false);
      },
    }),
    [beende, pruefeZiel, setzeGeist],
  );

  return { zug, geistRef, griff };
}
