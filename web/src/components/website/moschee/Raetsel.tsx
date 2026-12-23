'use client';

import { type ReactNode, useEffect, useRef, useState } from 'react';
import { klassen } from '@/lib/klassen';

export type Raetseltexte = {
  titel: string;
  text: string;
  start: string;
  naechstes: string;
  ende: string;
  nochmal: string;
  /** mit `{name}` */
  falsch: string;
  richtig: string;
  fertig: string;
  /** mit `{nr}` */
  stand: string;
};
type Ding = { id: string; name: string; frage: string };

/** Zufällige Reihenfolge der Rätsel, jedes Mal neu */
function gemischt(n: number): number[] {
  const r = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

const feld = (id: string) => document.getElementById(`raum-${id}`) as HTMLInputElement | null;
/** Kamera zurück auf den ganzen Raum */
function ganzerRaum() {
  const f = feld('raum');
  if (f) f.checked = true;
}

/**
 * „Wer bin ich?“: Ein Rätsel über der Bühne, geantwortet wird mit dem Stern auf dem Ding oder mit der Leiste darunter. Das
 * Spiel hört nur auf die Auswahlfelder von `Raum` – bei der richtigen Antwort fährt die Kamera wie immer hin.
 */
export function Raetsel({ dinge, texte, zeichen }: { dinge: Ding[]; texte: Raetseltexte; zeichen: ReactNode }) {
  const [reihe, setReihe] = useState<number[] | null>(null);
  const [runde, setRunde] = useState(0);
  const [meldung, setMeldung] = useState<{ gut: boolean; name: string } | null>(null);
  const wurzel = useRef<HTMLDivElement>(null);
  const weiter = useRef<HTMLButtonElement>(null);
  const ding = reihe && runde < reihe.length ? dinge[reihe[runde]] : null;
  const gefunden = runde + (meldung?.gut ? 1 : 0);
  const fertig = reihe !== null && gefunden === dinge.length;

  useEffect(() => {
    const raum = wurzel.current?.closest('.raum');
    if (!ding || !raum || meldung?.gut) return;
    const antwort = (e: Event) => {
      const wahl = (e.target as HTMLInputElement).value;
      const d = dinge.find((x) => x.id === wahl);
      if (!d) return;
      const gut = d.id === ding.id;
      setMeldung({ gut, name: d.name });
      if (gut) requestAnimationFrame(() => weiter.current?.focus({ preventScroll: true }));
      else ganzerRaum();
    };
    raum.addEventListener('change', antwort);
    return () => raum.removeEventListener('change', antwort);
  }, [ding, dinge, meldung]);

  // Auf dem Telefon rollt die Leiste mit, damit die gewählte Station zu sehen ist
  useEffect(() => {
    const raum = wurzel.current?.closest('.raum');
    const zeige = (e: Event) => {
      const wahl = (e.target as HTMLElement).closest('label');
      const leiste = wahl?.parentElement;
      if (wahl && leiste && leiste.scrollWidth > leiste.clientWidth)
        leiste.scrollTo({ left: wahl.offsetLeft - (leiste.clientWidth - wahl.offsetWidth) / 2, behavior: 'smooth' });
    };
    raum?.addEventListener('change', zeige);
    return () => raum?.removeEventListener('change', zeige);
  }, []);

  const beginne = () => {
    ganzerRaum();
    setMeldung(null);
    setRunde(0);
    setReihe(gemischt(dinge.length));
  };
  const naechstes = () => {
    ganzerRaum();
    setMeldung(null);
    setRunde(runde + 1);
  };
  const knopf =
    'inline-flex min-h-12 druck cursor-pointer items-center gap-2 rounded-pill bg-gruen-950 px-6 text-18 font-bold whitespace-nowrap text-weiss transition-colors duration-(--dauer-rueckmeldung) hover:bg-gruen-800';

  return (
    <div ref={wurzel} data-taglicht="" className="raum-raetsel bg-gold text-tinte print:hidden">
      <div className="mx-auto flex max-w-(--container-inhalt) flex-wrap items-center gap-x-4 gap-y-4 px-4 py-4 md:gap-x-8 md:px-8 lg:min-h-24 lg:py-3">
        <div role="status" className={klassen('min-w-0 flex-1', reihe !== null && 'max-md:basis-full')}>
          {reihe === null ? (
            <>
              <h2 className="text-24 leading-tight font-bold md:text-30">{texte.titel}</h2>
              <p className="mt-1 text-18 text-pretty max-md:sr-only">{texte.text}</p>
            </>
          ) : fertig ? (
            <p className="text-24 leading-tight font-bold text-balance md:text-30">{texte.fertig}</p>
          ) : (
            <>
              <p key={ding?.id} className="tritt-auf text-24 leading-tight font-bold text-balance md:text-30">
                {ding?.frage}
              </p>
              <p className="mt-1 min-h-7 text-18 font-bold">
                {meldung ? (meldung.gut ? texte.richtig : texte.falsch).replace('{name}', meldung.name) : null}
              </p>
            </>
          )}
        </div>
        {reihe === null ? null : (
          <p className="flex flex-wrap gap-1">
            <span className="sr-only">{texte.stand.replace('{nr}', String(gefunden))}</span>
            {dinge.map((d, i) => (
              <span
                key={d.id}
                aria-hidden
                className={klassen(
                  'size-4 transition-colors duration-(--dauer-moment) sternform md:size-5',
                  i < gefunden ? 'bg-gruen-950' : 'bg-gruen-950/20',
                )}
              />
            ))}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          {reihe === null || fertig ? (
            <button type="button" onClick={beginne} className={knopf}>
              {zeichen}
              {fertig ? texte.nochmal : texte.start}
            </button>
          ) : null}
          {meldung?.gut && !fertig ? (
            <button ref={weiter} type="button" onClick={naechstes} className={knopf}>
              {zeichen}
              {texte.naechstes}
            </button>
          ) : null}
          {reihe !== null && !fertig ? (
            <button
              type="button"
              onClick={() => {
                ganzerRaum();
                setReihe(null);
                setMeldung(null);
              }}
              className="min-h-12 cursor-pointer px-3 text-18 font-bold underline underline-offset-4 hover:no-underline"
            >
              {texte.ende}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
