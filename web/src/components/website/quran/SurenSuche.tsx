'use client';

import { Search } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { passt } from '@/lib/quran/suche';

/**
 * Surensuche der Übersicht (O-Q01): filtert das Register im Browser nach Name (Umschrift oder arabisch) oder Nummer.
 * Die Zeilen stehen vollständig im HTML (ohne JavaScript alle sichtbar); das Suchfeld erscheint nur mit Skript.
 * Kurzer Platzhalter, das ausführliche Beispiel als Hilfetext unter dem Feld (Sichtabnahme K-2). `kopf` steht über dem
 * Feld, `neben` rechts daneben (Telefon: darüber), das Register über die ganze Breite. Am Telefon haftet das Feld oben.
 */
export function SurenSuche({
  texte,
  kopf,
  neben,
  children,
}: {
  kopf?: ReactNode;
  neben?: ReactNode;
  texte: { label: string; platzhalter: string; hilfe: string; keine: string; treffer: string };
  children: ReactNode;
}) {
  const huelle = useRef<HTMLDivElement>(null);
  const feld = useRef<HTMLInputElement>(null);
  const [eingabe, setEingabe] = useState('');
  const [anzahl, setAnzahl] = useState<number | null>(null);
  const id = useId();

  const filtere = useCallback((wert: string) => {
    setEingabe(wert);
    let n = 0;
    for (const li of huelle.current?.querySelectorAll<HTMLElement>('li[data-nr]') ?? []) {
      const ja = passt(wert, Number(li.dataset.nr), li.dataset.suche ?? '');
      li.hidden = !ja;
      if (ja) n++;
    }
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
    <div ref={huelle} className="flex flex-col gap-3 md:gap-14">
      {/* Am Telefon lösen sich die Hüllen auf (`contents`): Das Suchfeld haftet dann über dem ganzen Register */}
      <div className="gap-x-16 gap-y-10 max-md:contents md:grid lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-stretch">
        <div className="lg:order-last lg:flex lg:flex-col">{neben}</div>
        <div className="flex flex-col justify-between gap-6 max-md:contents">
          {kopf}
          <div className="nur-mit-skript flex flex-col gap-2 max-md:contents">
            <label htmlFor={id} className="text-18 font-bold max-md:sr-only">
              {texte.label}
            </label>
            <div className="relative max-md:sticky max-md:top-0 max-md:z-2 max-md:-mx-4 max-md:bg-papier max-md:px-4 max-md:py-2">
              <Search
                aria-hidden
                className="pointer-events-none absolute top-1/2 left-5 size-6 -translate-y-1/2 text-kobalt max-md:left-9"
              />
              <input
                ref={feld}
                id={id}
                type="search"
                value={eingabe}
                onChange={(e) => filtere(e.target.value)}
                placeholder={texte.platzhalter}
                aria-describedby={`${id}-hilfe`}
                autoComplete="off"
                className="min-h-14 w-full rounded-pill border-2 border-tinte bg-weiss py-2 pr-6 pl-14 text-20 md:min-h-16"
              />
            </div>
            <p id={`${id}-hilfe`} className="text-16 text-tinte-2">
              {texte.hilfe}
            </p>
            <p role="status" className="min-h-6 text-18 font-bold text-gruen-700 empty:min-h-0">
              {anzahl === null ? '' : anzahl === 0 ? texte.keine : texte.treffer.replace('{anzahl}', String(anzahl))}
            </p>
          </div>
        </div>
      </div>
      {children}
    </div>
  );
}
