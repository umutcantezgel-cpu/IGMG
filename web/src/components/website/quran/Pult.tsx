'use client';

import './pult.css';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { halteWach } from '@/lib/pult/wach';
import type { LeserTexte } from './leser-typen';

/** So lange ohne Berührung bleibt der Bildschirm an; danach liegt das Gerät wohl nur noch da */
const RUHE_MS = 30 * 60_000;

/**
 * Das Pult (Welle 24): Der Koran liegt aufgeschlagen auf der Rahle, und niemand muss mitten im Vers auf den Bildschirm tippen. Kopf
 * und Leisten treten zurück (`html[data-pult]`, pult.css), der Bildschirm bleibt an, unten liegen die zwei Bretter mit dem Weg
 * zurück. Zuklappen, Escape und die Zurück-Taste beenden es; der eigene Eintrag im Verlauf trägt die Adresse der Seite weiter.
 */
export default function Pult({ texte, onZu }: { texte: LeserTexte['leser']['pult']; onZu: () => void }) {
  const [stand, setStand] = useState<'an' | 'selbst' | 'ruht'>('an');
  const knopf = useRef<HTMLButtonElement>(null);
  const eintrag = useRef(false);
  const wach = useRef<{ lasseLos: () => void } | null>(null);
  const zuletzt = useRef(0);
  const beende = useEffectEvent(onZu);

  const bitteWach = () => {
    zuletzt.current = Date.now();
    wach.current?.lasseLos();
    wach.current = halteWach((gilt) => setStand(gilt ? 'an' : 'selbst'));
  };
  const beginne = useEffectEvent(bitteWach);
  const geruehrt = useEffectEvent(() => {
    zuletzt.current = Date.now();
    if (stand === 'ruht') bitteWach();
  });

  useEffect(() => {
    const seite = document.documentElement;
    seite.dataset.pult = 'an';
    beginne();
    knopf.current?.focus({ preventScroll: true });

    // Zurück-Taste: ein eigener Eintrag auf derselben Adresse. „manual“ hält den Browser davon ab, beim Zurück an die Stelle zu rollen,
    // an der das Pult aufgeschlagen wurde – gelesen ist inzwischen weiter
    const rollstand = history.scrollRestoration;
    if (!eintrag.current) {
      eintrag.current = true;
      history.scrollRestoration = 'manual';
      history.pushState({ ...(history.state as object | null) }, '');
    }
    const zurueck = () => {
      eintrag.current = false;
      beende();
    };
    const taste = (e: KeyboardEvent) => {
      // Eine offene Wortkarte oder Regelleiste schließt Escape zuerst
      if (e.key !== 'Escape' || e.defaultPrevented || document.querySelector('dialog[open], .wortkarte')) geruehrt();
      else {
        e.preventDefault();
        history.back();
      }
    };
    const finger = (e: PointerEvent) => {
      if (!knopf.current?.contains(e.target as Node)) geruehrt();
    };
    window.addEventListener('popstate', zurueck);
    window.addEventListener('keydown', taste);
    window.addEventListener('pointerdown', finger);
    // Gerollt wird jede Minute nachgesehen statt bei jedem Bild
    let stelle = window.scrollY;
    const uhr = setInterval(() => {
      if (window.scrollY !== stelle) {
        stelle = window.scrollY;
        geruehrt();
      }
      if (Date.now() - zuletzt.current < RUHE_MS) return;
      wach.current?.lasseLos();
      setStand('ruht');
    }, 60_000);
    return () => {
      delete seite.dataset.pult;
      history.scrollRestoration = rollstand;
      window.removeEventListener('popstate', zurueck);
      window.removeEventListener('keydown', taste);
      window.removeEventListener('pointerdown', finger);
      clearInterval(uhr);
      wach.current?.lasseLos();
    };
  }, []);

  return (
    <>
      <p role="status" className="sr-only">
        {texte[stand]}
      </p>
      <button data-taglicht ref={knopf} type="button" onClick={() => (stand === 'ruht' ? bitteWach() : history.back())} className="pult">
        <span aria-hidden className="pult-brett" />
        <span aria-hidden className="pult-brett" />
        <span className="pult-zeile">
          {texte[stand]}
          <b>{stand === 'ruht' ? texte.weiter : texte.zu}</b>
        </span>
      </button>
    </>
  );
}
