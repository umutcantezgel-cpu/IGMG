'use client';

import { ChevronDown } from 'lucide-react';
import { type MouseEvent, type ReactNode, useCallback, useId, useRef, useState } from 'react';
import { useAussenKlick } from './useAussenKlick';

/**
 * Kontoschaltfläche im Kopf der Konto-Seiten (ab 1240 px, Sichtabnahme X-1): Initiale und Vorname statt „Anmelden“,
 * darunter ein Aufklapp-Menü (Disclosure-Muster wie die Sprachwahl). Escape und Klick außerhalb schließen, Fokus zurück
 * auf den Knopf. Der Inhalt (Kopfzeile, „Mein Bereich“, Abmelden-Formular) kommt fertig vom Server; er bleibt beim
 * Schließen im DOM, damit das Formular nie mitten im Absenden verschwindet (MUSTER §4).
 */
export function KontoMenue({
  initiale,
  vorname,
  label,
  children,
}: {
  initiale: string;
  vorname: string;
  /** Zugänglicher Name nach dem sichtbaren Vornamen („Emre: Konto-Menü“, WCAG 2.5.3) */
  label: string;
  children: ReactNode;
}) {
  const [offen, setOffen] = useState(false);
  const wurzel = useRef<HTMLDivElement>(null);
  const knopf = useRef<HTMLButtonElement>(null);
  const id = useId();
  const schliessen = useCallback((fokus: boolean) => {
    setOffen(false);
    if (fokus) knopf.current?.focus();
  }, []);
  useAussenKlick(wurzel, offen, schliessen);
  // Ein Link im Menü führt weg: Menü zu (die Seite bleibt bei Next.js versteckt im DOM erhalten)
  const linkGeklickt = (e: MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('a')) setOffen(false);
  };
  return (
    <div ref={wurzel} className="relative">
      <button
        ref={knopf}
        type="button"
        aria-expanded={offen}
        aria-controls={id}
        onClick={() => setOffen((o) => !o)}
        className="inline-flex min-h-12 druck cursor-pointer items-center gap-2 rounded-pill border border-licht-text/40 py-1 pr-4 pl-1.5 text-18 font-bold whitespace-nowrap text-licht-text outline-licht-text transition duration-(--dauer-rueckmeldung) hover:bg-licht-text hover:text-licht-1 aria-expanded:bg-licht-text aria-expanded:text-licht-1"
      >
        <span
          aria-hidden
          className="flex size-9 shrink-0 items-center justify-center bg-gold font-display text-18 leading-none text-tinte sternform"
        >
          {initiale}
        </span>
        {/* Name = sichtbarer Vorname plus Zusatz für Screenreader (WCAG 2.5.3), „Selin: Konto-Menü“ */}
        <span className="max-w-20 truncate min-[85rem]:max-w-40">{vorname}</span>
        <span className="sr-only">: {label}</span>
        <ChevronDown
          aria-hidden
          className={`size-4 shrink-0 transition-transform duration-(--dauer-rueckmeldung) motion-reduce:transition-none ${offen ? 'rotate-180' : ''}`}
        />
      </button>
      <div
        id={id}
        hidden={!offen}
        onClick={linkGeklickt}
        className="klappfeld absolute top-full right-0 z-(--ebene-dialog) mt-4 w-75 bg-papier p-3 text-tinte shadow-s3"
      >
        {children}
      </div>
    </div>
  );
}
