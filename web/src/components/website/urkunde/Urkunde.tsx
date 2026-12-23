'use client';

import { useEffect, useId, useState, type ReactNode } from 'react';
import { ANLAESSE, type Anlass, Urkundenblatt } from './Urkundenblatt';

export type UrkundenTexte = {
  anlass: string;
  anlaesse: Record<Anlass, string>;
  /** Satz unter dem Namen; bei „eigen“ schreibt man ihn selbst */
  saetze: Record<Exclude<Anlass, 'eigen'>, string>;
  eigenerSatz: string;
  name: string;
  nameHinweis: string;
  datum: string;
  lehrkraft: string;
  lehrkraftHinweis: string;
  drucken: string;
  blatt: { titel: string; glueckwunsch: string; datum: string; lehrkraft: string; marke: string };
};

const FELD = 'min-h-14 w-full rounded-md border-2 border-rand bg-weiss px-4 text-20 font-bold';

/**
 * Urkunde gestalten und drucken: Anlass wählen, Namen eintragen, fertig. Alles entsteht im Browser, nichts wird
 * gespeichert oder verschickt; gedruckt wird nur das Blatt (`data-druckbild`, `@page urkunde`).
 */
export function Urkunde({ texte, locale, symbol }: { texte: UrkundenTexte; locale: string; symbol: ReactNode }) {
  const id = useId();
  const [anlass, setAnlass] = useState<Anlass>('elifbe');
  const [name, setName] = useState('');
  const [satz, setSatz] = useState('');
  const [tag, setTag] = useState('');
  const [lehrkraft, setLehrkraft] = useState('');

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Das heutige Datum kennt erst der Browser, das HTML ist statisch
    setTag(new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(new Date()));
    // Links wählen vor: `#hatim` oder – aus der Verwaltung – `#anlass=elifbe&name=…`; der Name verschwindet gleich aus der Adresse
    const raute = new URLSearchParams(window.location.hash.slice(1));
    const wahl = raute.get('anlass') ?? window.location.hash.slice(1);
    if ((ANLAESSE as readonly string[]).includes(wahl)) setAnlass(wahl as Anlass);
    if (raute.has('name')) {
      setName((raute.get('name') ?? '').slice(0, 40));
      window.history.replaceState(window.history.state, '', window.location.pathname);
    }
  }, []);

  const datum = tag ? new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${tag}T12:00:00Z`)) : '';
  return (
    <div className="grid items-start gap-x-16 gap-y-7 md:gap-y-10 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] print:block">
      <div className="lg:sticky lg:top-24">
        <div className="mx-auto max-w-[min(100%,62svh)] outline-2 outline-linie max-md:max-w-68 max-md:shadow-s2 print:max-w-none print:outline-0">
          <Urkundenblatt
            druck
            anlass={anlass}
            name={name.trim()}
            satz={anlass === 'eigen' ? satz.trim() : texte.saetze[anlass]}
            datum={datum}
            lehrkraft={lehrkraft.trim()}
            texte={texte.blatt}
          />
        </div>
      </div>
      <div className="flex flex-col gap-6 md:gap-9 print:hidden">
        <fieldset className="border-t-2 border-tinte">
          <legend className="float-left mb-3 w-full pt-3 font-display text-24 leading-tight font-bold">{texte.anlass}</legend>
          <div className="clear-both flex flex-col">
            {ANLAESSE.map((a) => (
              <label
                key={a}
                className="flex min-h-12 cursor-pointer items-center gap-4 border-b border-linie py-1 text-18 leading-tight font-bold last:border-0 has-focus-visible:outline-3 md:min-h-14 md:py-1.5 md:text-20"
              >
                <input
                  type="radio"
                  name={`${id}-anlass`}
                  checked={anlass === a}
                  onChange={() => setAnlass(a)}
                  className="size-6 shrink-0 accent-gruen-700"
                />
                {texte.anlaesse[a]}
              </label>
            ))}
          </div>
          {anlass === 'eigen' ? (
            <input
              type="text"
              value={satz}
              maxLength={90}
              autoComplete="off"
              aria-label={texte.eigenerSatz}
              placeholder={texte.eigenerSatz}
              onChange={(e) => setSatz(e.target.value)}
              className={`mt-2 ${FELD}`}
            />
          ) : null}
        </fieldset>
        <Feld id={`${id}-name`} titel={texte.name} hinweis={texte.nameHinweis}>
          <input
            id={`${id}-name`}
            type="text"
            value={name}
            maxLength={40}
            autoComplete="off"
            aria-describedby={`${id}-name-hinweis`}
            onChange={(e) => setName(e.target.value)}
            className={FELD}
          />
        </Feld>
        <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2 md:gap-y-9">
          <Feld id={`${id}-datum`} titel={texte.datum}>
            <input id={`${id}-datum`} type="date" value={tag} onChange={(e) => setTag(e.target.value)} className={FELD} />
          </Feld>
          <Feld id={`${id}-lehrkraft`} titel={texte.lehrkraft} hinweis={texte.lehrkraftHinweis}>
            <input
              id={`${id}-lehrkraft`}
              type="text"
              value={lehrkraft}
              maxLength={40}
              autoComplete="off"
              aria-describedby={`${id}-lehrkraft-hinweis`}
              onChange={(e) => setLehrkraft(e.target.value)}
              className={FELD}
            />
          </Feld>
        </div>
        <div className="border-t-2 border-tinte pt-5">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-14 druck cursor-pointer items-center justify-center gap-2.5 rounded-pill bg-gruen-950 px-7 text-20 font-bold text-weiss transition-colors duration-(--dauer-rueckmeldung) hover:bg-gruen-800 max-md:w-full max-md:text-18"
          >
            {symbol}
            {texte.drucken}
          </button>
        </div>
      </div>
    </div>
  );
}

function Feld({ id, titel, hinweis, children }: { id: string; titel: string; hinweis?: string; children: ReactNode }) {
  return (
    <div className="border-t-2 border-tinte">
      <label htmlFor={id} className="mb-3 block pt-3 font-display text-24 leading-tight font-bold">
        {titel}
      </label>
      {children}
      {hinweis ? (
        <p id={`${id}-hinweis`} className="mt-2 text-16 text-tinte-2">
          {hinweis}
        </p>
      ) : null}
    </div>
  );
}
