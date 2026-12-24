'use client';

import '@/app/gestaltung/koffer.css';
import { type SyntheticEvent, useEffect, useRef, useState } from 'react';
import { BRIEF_HOECHSTENS, schickeZumFormular } from '@/lib/formulare/mitgebracht';
import type { FrageId } from './fragen';
import type { Kofferfrage } from './Kofferstand';
import { leseKoffer, zeitUndOrt } from './speicher';

export type Gabetexte = {
  titel: string;
  text: string;
  erlaubnis: string;
  erlaubnisFehlt: string;
  leer: string;
  lang: string;
  weiter: string;
  fehler: string;
};

/**
 * „Der Gemeinde geben“: zeigt noch einmal alles, was mitginge. Jede Antwort lässt sich weglassen, und ohne das Ja der Person, die
 * erzählt hat, geht es nicht weiter. Danach liegt der Text im Kontaktformular; gesendet wird erst dort.
 */
export default function Gabe({
  kontakt,
  fragen,
  texte,
  brief,
  schliessen,
  onZu,
}: {
  kontakt: string;
  fragen: Kofferfrage[];
  texte: Gabetexte;
  brief: { betreff: string; anfang: string };
  schliessen: string;
  onZu: () => void;
}) {
  const [inhalt] = useState(() => leseKoffer());
  const [fehler, setFehler] = useState<'erlaubnisFehlt' | 'leer' | 'lang' | 'fehler' | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  const weiter = (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    const daten = new FormData(e.currentTarget);
    const wahl = new Set(daten.getAll('frage') as FrageId[]);
    const text = [
      brief.anfang,
      ...fragen.flatMap(({ id, frage }) => {
        const n = inhalt[id];
        return n && wahl.has(id) ? [[frage, zeitUndOrt(n), n.text].filter(Boolean).join('\n')] : [];
      }),
    ].join('\n\n');
    if (!wahl.size) setFehler('leer');
    else if (!daten.has('erlaubnis')) {
      setFehler('erlaubnisFehlt');
      e.currentTarget.querySelector<HTMLInputElement>('[name="erlaubnis"]')?.focus();
    } else if (text.length > BRIEF_HOECHSTENS) setFehler('lang');
    else if (!schickeZumFormular({ betreff: brief.betreff, text }, kontakt)) setFehler('fehler');
  };

  return (
    <dialog ref={dialog} aria-labelledby="gabe-titel" onClose={onZu} className="koffergabe bg-papier text-tinte">
      <form onSubmit={weiter} onChange={() => setFehler(null)} className="flex flex-col gap-5">
        <div className="flex items-start justify-between gap-4">
          <h2 id="gabe-titel" className="text-30 leading-tight font-bold text-balance md:text-36">
            {texte.titel}
          </h2>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            className="grid size-12 shrink-0 cursor-pointer place-items-center rounded-full bg-gruen-950 text-weiss hover:bg-gruen-800"
          >
            <svg aria-hidden viewBox="0 0 24 24" className="size-6 fill-none stroke-current" strokeWidth="2" strokeLinecap="round">
              <path d="M6 6 18 18M18 6 6 18" />
            </svg>
            <span className="sr-only">{schliessen}</span>
          </button>
        </div>
        <p className="max-w-text text-18 text-pretty">{texte.text}</p>
        <ul className="flex flex-col border-b-2 border-tinte">
          {fragen.map(({ id, frage }) => {
            const n = inhalt[id];
            return n ? (
              <li key={id} className="border-t-2 border-tinte">
                <label className="grid cursor-pointer grid-cols-[1.5rem_minmax(0,1fr)] items-start gap-x-4 py-3 text-18 leading-snug wrap-anywhere">
                  <input type="checkbox" name="frage" value={id} defaultChecked className="row-span-2 mt-1 size-6 accent-gruen-700" />
                  <b>{frage}</b>
                  <span>{[zeitUndOrt(n), n.text].filter(Boolean).join(' · ')}</span>
                </label>
              </li>
            ) : null;
          })}
        </ul>
        <label className="flex cursor-pointer items-start gap-4 text-18 leading-snug">
          <input
            type="checkbox"
            name="erlaubnis"
            aria-invalid={fehler === 'erlaubnisFehlt' || undefined}
            className="mt-0.5 size-6 shrink-0 accent-gruen-700"
          />
          <span className="max-w-text text-pretty">{texte.erlaubnis}</span>
        </label>
        <p role="alert" className="text-18 font-bold text-pretty text-fehler empty:hidden">
          {fehler ? texte[fehler] : null}
        </p>
        <button
          type="submit"
          className="inline-flex min-h-14 druck cursor-pointer items-center justify-center rounded-pill bg-gruen-950 px-7 text-20 font-bold text-weiss transition duration-(--dauer-rueckmeldung) hover:bg-gruen-800 md:self-start"
        >
          {texte.weiter}
        </button>
      </form>
    </dialog>
  );
}
