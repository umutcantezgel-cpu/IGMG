'use client';
'use no memo';

import { useEffect, useRef } from 'react';

/** So oft wird beim Rollen nachgesehen; dazwischen liegt immer ein fertiges Bild, das Lesen kostet dann keine neue Berechnung */
const TAKT_MS = 90;
const TASTEN: Record<string, number> = { ArrowUp: -1, PageUp: -1, Home: -1, ArrowDown: 1, PageDown: 1, End: 1 };

/**
 * Der Kopf kommt beim Hochrollen wieder (ADR 0055 „Flüssig“ Nr. 42). Oben auf der Seite steht er im Fluss und rollt mit weg. Danach
 * wartet er über dem Rand (`data-kopfband` an `<html>`: `fort`), gleitet herein, sobald jemand nach oben rollt (`da`), und beim
 * Hinunterrollen wieder hinaus (`geht`). Die Lage macht `kopfzeile.css`, haftende Leisten rücken mit `haftet-*` darunter.
 *
 * Die Richtung sagt die Hand (Rad, Finger, Tasten), nicht der Rollstand: In langen Suren rückt der Browser ihn beim Lesen selbst
 * zurecht. Rollt die Seite nach einem Klick von selbst (Sprungmarke, „Heute“), geht der Kopf weg, damit er das Ziel nicht verdeckt.
 */
function beobachte(kopf: HTMLElement): () => void {
  const stand = document.documentElement.dataset;
  /** −1 hinauf, 1 hinunter, 0: Die Seite rollt nicht von Hand */
  let richtung = 0;
  let letzte = window.scrollY;
  /** Wendepunkt: von hier zählt der Weg */
  let basis = letzte;
  let oben = 0;
  let hoehe = 0;
  let uhr: ReturnType<typeof setTimeout> | undefined;
  let finger = 0;

  const setze = (wert?: 'fort' | 'da' | 'geht') => {
    if (wert) stand.kopfband = wert;
    else delete stand.kopfband;
    basis = letzte;
  };
  /** Ein offenes Menü geht nicht unter der Hand weg (die Bereiche im Menü des Telefons zählen nicht, einer steht dort immer offen) */
  const menueOffen = () => kopf.querySelector('[aria-expanded="true"]:not(dialog *)');
  const wende = (r: number) => {
    if (r === richtung) return;
    richtung = r;
    basis = letzte;
  };
  const pruefe = () => {
    uhr = undefined;
    hoehe = kopf.offsetHeight;
    // Unten federt iOS über das Ende hinaus: Das Zurückfedern ist kein Hochrollen
    const y = Math.min(window.scrollY, document.documentElement.scrollHeight - window.innerHeight);
    const sprung = Math.abs(y - letzte) > 8;
    letzte = y;
    if (!stand.kopfband) oben = kopf.getBoundingClientRect().top + window.scrollY;
    // Ohne Kopf (laufende Lektion) und oben auf der Seite: nichts zu tun
    if (!hoehe || y <= oben) return setze();
    if (!stand.kopfband) {
      if (y > oben + hoehe && !menueOffen()) setze('fort');
      return;
    }
    if (stand.kopfband === 'da') {
      basis = Math.min(basis, y);
      const weg = richtung ? y - basis > (richtung > 0 ? 8 : 240) : sprung && !kopf.querySelector(':focus-visible');
      // Solange sein Platz oben noch im Bild ist, bleibt er: Dort stünde sonst eine leere Fläche
      if (weg && y > oben + hoehe && !menueOffen()) setze('geht');
    } else {
      basis = Math.max(basis, y);
      // 240: am Rollbalken gezogen, davon erfährt die Seite nichts
      if (y < oben + hoehe || (richtung && basis - y > (richtung < 0 ? 32 : 240))) setze('da');
    }
  };

  const rollt = () => {
    uhr ??= setTimeout(pruefe, TAKT_MS);
  };
  const rad = (e: WheelEvent) => {
    if (e.deltaY && !e.ctrlKey) wende(Math.sign(e.deltaY));
  };
  const auf = (e: TouchEvent) => {
    finger = e.touches[0]?.clientY ?? 0;
  };
  const streicht = (e: TouchEvent) => {
    const weg = finger - (e.touches[0]?.clientY ?? finger);
    if (Math.abs(weg) < 4) return;
    finger -= weg;
    wende(Math.sign(weg));
  };
  const taste = (e: KeyboardEvent) => wende(e.key === ' ' ? (e.shiftKey ? -1 : 1) : (TASTEN[e.key] ?? 0));
  const klick = () => wende(0);
  // Mit der Tastatur ist der Kopf da, sobald der Fokus in ihm steht, und weg, sobald er im Inhalt steht (WCAG 2.4.11)
  const fokus = ({ target }: FocusEvent) => {
    if (!stand.kopfband || !(target instanceof Element)) return;
    if (kopf.contains(target)) setze('da');
    else if (stand.kopfband === 'da' && letzte > oben + hoehe && target.matches(':focus-visible')) setze('geht');
  };

  const halt = new AbortController();
  const an = { passive: true, signal: halt.signal };
  window.addEventListener('scroll', rollt, an);
  window.addEventListener('wheel', rad, an);
  window.addEventListener('touchstart', auf, an);
  window.addEventListener('touchmove', streicht, an);
  window.addEventListener('keydown', taste, an);
  window.addEventListener('click', klick, an);
  window.addEventListener('focusin', fokus, an);
  pruefe();
  return () => {
    halt.abort();
    clearTimeout(uhr);
    setze();
  };
}

/** Insel im Kopf (`Header.tsx`), zeichnet nichts. In der Selbstvorstellung steckt die Seite in einem Rahmen, dort bleibt der Kopf im Fluss. */
export function Kopfband() {
  const marke = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const kopf = marke.current?.closest('header');
    return kopf && window.self === window.top ? beobachte(kopf) : undefined;
  }, []);
  return <span ref={marke} hidden />;
}
