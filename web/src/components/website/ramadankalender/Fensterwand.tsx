'use client';

import '@/app/gestaltung/fenster.css';
import { X } from 'lucide-react';
import { type ReactNode, useRef, useState, useSyncExternalStore } from 'react';
import { klassen } from '@/lib/klassen';
import { SPEICHER } from '@/lib/ramadankalender/speicher';
import { FensterForm, type Zustand } from './FensterForm';

export type Fenster = {
  nr: number;
  /** Kalendertag „JJJJ-MM-TT“, an dem das Fenster aufgeht */
  datum: string;
  /** Name für Vorleseprogramme: „Fenster 3, 10. Februar“ und der Satz, solange es zu ist */
  name: string;
  zu: string;
  bild: ReactNode;
  inhalt: ReactNode;
};
export type FensterTexte = {
  oeffnen: string;
  offen: string;
  schliessen: string;
  offenZahl: string;
  alle: string;
  alleZu: string;
  neu: string;
};

const hoerer = new Set<() => void>();
function abonnieren(rueckruf: () => void) {
  hoerer.add(rueckruf);
  addEventListener('storage', rueckruf);
  addEventListener('visibilitychange', rueckruf);
  return () => {
    hoerer.delete(rueckruf);
    removeEventListener('storage', rueckruf);
    removeEventListener('visibilitychange', rueckruf);
  };
}
const heuteInWetzlar = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(new Date());

/** Stand als eine Zeichenkette (stabil für React): „heute|1,2,3“; gemerkt wird je Ramadan (`von`). */
function lies(von: string): string {
  let offen = '';
  try {
    const [jahr, liste] = (localStorage.getItem(SPEICHER) ?? '').split(':');
    if (jahr === von && /^[\d,]*$/.test(liste ?? '')) offen = liste ?? '';
  } catch {
    // Speicher gesperrt: Die Fenster gehen auf, bleiben aber nach dem Neuladen nicht offen
  }
  return `${heuteInWetzlar()}|${offen}`;
}
function merke(von: string, offen: readonly number[]) {
  try {
    if (offen.length) localStorage.setItem(SPEICHER, `${von}:${offen.join(',')}`);
    else localStorage.removeItem(SPEICHER);
  } catch {
    // siehe oben
  }
  hoerer.forEach((h) => h());
}

/**
 * Wand mit einem Fenster je Fastentag (ADR 0055): Jedes geht an seinem Tag auf, dahinter brennt Licht – am Ende des Monats
 * leuchtet die ganze Wand. Das erste Fenster ist zum Ausprobieren immer offen. Welche schon auf sind, steht nur im Browser.
 */
export function Fensterwand({
  fenster,
  von,
  heute: heuteServer,
  texte,
  eltern,
}: {
  fenster: readonly Fenster[];
  von: string;
  heute: string;
  texte: FensterTexte;
  /** Überschrift und Text neben den Knöpfen für Eltern */
  eltern: ReactNode;
}) {
  const stand = useSyncExternalStore(
    abonnieren,
    () => lies(von),
    () => `${heuteServer}|`,
  );
  const [heute, liste] = stand.split('|') as [string, string];
  const offen = new Set(liste ? liste.split(',').map(Number) : []);
  const [alle, setAlle] = useState(false);
  const [wahl, setWahl] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const frei = (f: Fenster) => alle || f.nr === 1 || f.datum <= heute;
  const gewaehlt = fenster.find((f) => f.nr === wahl);

  const oeffne = (f: Fenster) => {
    const neu = !offen.has(f.nr);
    if (neu) merke(von, [...offen, f.nr]);
    setWahl(f.nr);
    // Erst schwingen die Läden auf, dann kommt das Blatt
    const warten = neu && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 650 : 0;
    setTimeout(() => dialog.current?.showModal(), warten);
  };

  return (
    <>
      <p className="px-4 pb-8 text-center font-display text-24 font-bold md:text-30" aria-live="polite">
        {texte.offenZahl
          .replace('{offen}', String(fenster.filter((f) => offen.has(f.nr)).length))
          .replace('{anzahl}', String(fenster.length))}
      </p>
      <ol className="fk-wand">
        {fenster.map((f) => {
          const auf = offen.has(f.nr);
          const zustand: Zustand = auf ? 'offen' : !frei(f) ? 'zu' : f.datum === heute || f.nr === 1 ? 'heute' : 'frei';
          return (
            <li key={f.nr}>
              <button type="button" disabled={zustand === 'zu'} data-zustand={zustand} onClick={() => oeffne(f)} className="fk-fenster">
                <FensterForm nr={f.nr} bild={f.bild} />
                <span className="sr-only">
                  {f.name}, {zustand === 'zu' ? f.zu : auf ? texte.offen : texte.oeffnen}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <div className="mx-auto mt-12 grid max-w-(--container-inhalt) items-center gap-x-14 gap-y-6 border-t-2 border-weiss/40 px-4 pt-8 md:mt-16 md:px-8 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div>{eltern}</div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            aria-pressed={alle}
            onClick={() => setAlle(!alle)}
            className={klassen(KNOPF, 'bg-gold text-tinte hover:bg-weiss')}
          >
            {alle ? texte.alleZu : texte.alle}
          </button>
          {offen.size ? (
            <button
              type="button"
              onClick={() => merke(von, [])}
              className={klassen(KNOPF, 'border-2 border-weiss hover:bg-weiss hover:text-tinte')}
            >
              {texte.neu}
            </button>
          ) : null}
        </div>
      </div>
      <dialog
        ref={dialog}
        aria-labelledby={gewaehlt ? `fk-titel-${gewaehlt.nr}` : undefined}
        onClose={() => setWahl(null)}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
        className="fk-blatt"
      >
        {gewaehlt ? (
          <div className="grid md:grid-cols-[2fr_3fr]">
            <div aria-hidden className="fk-nische">
              <span className="fk-rahmen tor-kiel">
                <span className="fk-innen tor-kiel">{gewaehlt.bild}</span>
              </span>
            </div>
            <div className="flex flex-col items-start gap-4 px-6 pt-6 pb-8 md:px-10 md:py-12">{gewaehlt.inhalt}</div>
          </div>
        ) : null}
        <button
          type="button"
          onClick={() => dialog.current?.close()}
          aria-label={texte.schliessen}
          className="absolute top-3 right-3 grid size-12 cursor-pointer place-items-center rounded-pill bg-tinte text-weiss"
        >
          <X aria-hidden className="size-6" />
        </button>
      </dialog>
    </>
  );
}

const KNOPF =
  'inline-flex min-h-12 druck cursor-pointer items-center rounded-pill px-6 text-18 font-bold outline-weiss transition-colors duration-(--dauer-rueckmeldung)';
