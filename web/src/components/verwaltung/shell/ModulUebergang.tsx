'use client';

import { usePathname } from 'next/navigation';
import { type ReactNode, useEffect, useLayoutEffect, useRef } from 'react';
import { richtungZwischen } from '@/components/website/SeitenUebergang';
import { behalteAuswahl } from '@/lib/formulare/auswahl';
import { merkeSprungmarken } from '@/lib/gestaltung/sprungmarken';

/** Arbeitsflächen, die auf großen Schirmen die ganze Breite nehmen (`.verwaltungsdeckel` in verwaltung.css) */
const BREIT = ['/verwaltung/lernende/tabelle', '/verwaltung/lehrplan/planer'];

/** Bewegung neu beginnen. Außerhalb der Komponente: Der React-Compiler strich das erzwungene Layout. */
function spiele(el: HTMLElement, weg: string) {
  el.removeAttribute('data-weg');
  void el.offsetWidth;
  el.dataset.weg = weg;
}

/**
 * Hauptbereich der Verwaltung: Beim Modulwechsel kommt der neue Inhalt ein kleines Stück herein, auf dem Rückweg zur Übersicht
 * von oben, sonst von unten (`modul-kommt` in verwaltung.css). Nur Auftreten, nie Warten auf ein Ausblenden; der Text ist im
 * ersten Bild schon zu lesen. Beim ersten Laden steht alles. Der Rundgang (sehr lange Seite) liegt außerhalb dieses Rahmens.
 */
export function ModulUebergang({ children }: { children: ReactNode }) {
  const pfad = usePathname();
  const inhalt = useRef<HTMLElement>(null);
  const zuletzt = useRef(pfad);
  useEffect(behalteAuswahl, []);
  useEffect(merkeSprungmarken, []);
  useLayoutEffect(() => {
    const von = zuletzt.current;
    zuletzt.current = pfad;
    if (von !== pfad && inhalt.current) spiele(inhalt.current, richtungZwischen(von, pfad));
  }, [pfad]);
  return (
    <main
      ref={inhalt}
      id="inhalt"
      tabIndex={-1}
      data-breit={BREIT.includes(pfad) || undefined}
      className="modulweg flex min-w-0 flex-1 flex-col gap-8 outline-none"
    >
      {children}
    </main>
  );
}
