'use client';

import { ArrowUp, Search } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { gleite, ladeBewegung } from '@/lib/gestaltung/spaeter';
import { klassen } from '@/lib/klassen';
import { passt } from '@/lib/quran/suche';
import { beobachteRollstand } from '@/lib/rollstand';
import { SUCHZEILE } from '../../formular/suchzeile';

/**
 * Surensuche der Übersicht (O-Q01): filtert das Register im Browser nach Name (Umschrift oder arabisch) oder Nummer.
 * Die Zeilen stehen vollständig im HTML (ohne JavaScript alle sichtbar); das Suchfeld erscheint nur mit Skript.
 * Kurzer Platzhalter, das ausführliche Beispiel als Hilfetext unter dem Feld (Sichtabnahme K-2). `kopf` und `neben` stehen
 * nebeneinander (Telefon: `neben` zuerst), darunter das Feld über die ganze Breite. Es haftet oben und trägt auch den Weg
 * nach oben: So verdeckt kein schwebender Knopf eine Nummer oder einen Namen (Welle 21).
 */
export function SurenSuche({
  texte,
  kopf,
  neben,
  children,
}: {
  kopf?: ReactNode;
  neben?: ReactNode;
  texte: { label: string; platzhalter: string; hilfe: string; keine: string; treffer: string; nachOben: string };
  children: ReactNode;
}) {
  const huelle = useRef<HTMLDivElement>(null);
  const feld = useRef<HTMLInputElement>(null);
  const hilfe = useRef<HTMLParagraphElement>(null);
  const [eingabe, setEingabe] = useState('');
  const [anzahl, setAnzahl] = useState<number | null>(null);
  const [gerollt, setGerollt] = useState(false);
  const id = useId();
  useEffect(() => beobachteRollstand('100vh', setGerollt), []);
  useEffect(ladeBewegung, []);

  const filtere = useCallback((wert: string) => {
    setEingabe(wert);
    let n = 0;
    // Ohne Abbilder der Zeilen, die gehen: Beim schnellen Tippen bleibt es ruhig, und kein Name steht doppelt
    gleite(
      huelle.current,
      () => {
        for (const li of huelle.current?.querySelectorAll<HTMLElement>('li[data-nr]') ?? []) {
          const ja = passt(wert, Number(li.dataset.nr), li.dataset.suche ?? '');
          li.hidden = !ja;
          if (ja) n++;
        }
        // Mitten im Register getippt: Die Liste schrumpft unter dem haftenden Feld weg – zurück zu ihrem Anfang, wo die Treffer stehen
        const [leiste, anfang] = [feld.current?.parentElement, hilfe.current];
        if (!leiste || !anfang || anfang.getBoundingClientRect().top >= leiste.getBoundingClientRect().bottom - 1) return;
        anfang.scrollIntoView({ block: 'start', behavior: 'instant' });
        return false;
      },
      { abbild: false },
    );
    setAnzahl(wert.trim() ? n : null);
  }, []);

  // Vor der Hydrierung getippt (langsames Netz): Der Browser behält den Text, das Ereignis kam nie an – einmal nachholen
  useEffect(() => {
    const bild = requestAnimationFrame(() => {
      if (feld.current?.value) filtere(feld.current.value);
    });
    return () => cancelAnimationFrame(bild);
  }, [filtere]);

  // Das Maß unter jeder Sure zieht sich beim Hereinrollen aus (`suren-mass`). Einmal je Zeile statt an den Rollstand gebunden:
  // 114 rollgebundene Bewegungen kosteten beim Rollen jedes fünfte Bild. Am Telefon und ohne Skript stehen alle Maße sofort voll da.
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined' || !matchMedia('(width >= 48rem) and (prefers-reduced-motion: no-preference)').matches)
      return;
    const zeilen = huelle.current?.querySelectorAll<HTMLElement>('li[data-nr]') ?? [];
    const beobachter = new IntersectionObserver((eintraege) => {
      for (const e of eintraege) {
        if (e.isIntersecting) {
          e.target.removeAttribute('data-wartet');
          beobachter.unobserve(e.target);
        } else e.target.setAttribute('data-wartet', '');
      }
    });
    for (const z of zeilen) beobachter.observe(z);
    return () => beobachter.disconnect();
  }, []);

  return (
    <div ref={huelle} className="flex flex-col">
      <div className="grid gap-x-16 gap-y-3 md:gap-y-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-stretch">
        <div className="lg:order-last lg:flex lg:flex-col">{neben}</div>
        <div className="flex flex-col justify-between gap-4 md:gap-6">{kopf}</div>
      </div>
      {/* Das Feld haftet über dem ganzen Register; rechts darin der Weg nach oben, sobald eine Fensterhöhe gerollt ist */}
      <div className="nur-mit-skript contents">
        <label htmlFor={id} className="sr-only">
          {texte.label}
        </label>
        <div className="sticky top-0 z-2 -mx-4 bg-papier px-4 pt-2 md:mt-10 md:pt-3">
          <div className="relative">
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-0 size-7 -translate-y-1/2 text-gruen-700" />
            <input
              ref={feld}
              id={id}
              type="search"
              value={eingabe}
              onChange={(e) => filtere(e.target.value)}
              placeholder={texte.platzhalter}
              aria-describedby={`${id}-hilfe`}
              autoComplete="off"
              className={klassen(SUCHZEILE, 'pr-14!')}
            />
            <a
              href="#inhalt"
              className={klassen(
                'absolute top-1/2 right-0 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-gruen-100 text-gruen-950 no-underline transition-colors duration-(--dauer-rueckmeldung) hover:bg-gruen-950 hover:text-weiss',
                !gerollt && 'invisible',
              )}
            >
              <ArrowUp aria-hidden className="size-6" />
              <span className="sr-only">{texte.nachOben}</span>
            </a>
          </div>
        </div>
        <p ref={hilfe} id={`${id}-hilfe`} className="scroll-mt-16 pt-2 text-16 text-tinte-2 md:scroll-mt-19">
          {texte.hilfe}
        </p>
        <p role="status" className="min-h-6 pt-1 text-18 font-bold text-gruen-700 empty:min-h-0 empty:pt-0">
          {anzahl === null ? '' : anzahl === 0 ? texte.keine : texte.treffer.replace('{anzahl}', String(anzahl))}
        </p>
      </div>
      {/* Rückwärts mit der Tabulatortaste: Die Zeile hält unter dem haftenden Feld an, nicht dahinter */}
      <div className="pt-4 md:pt-8 [&_a]:scroll-mt-20">{children}</div>
    </div>
  );
}
