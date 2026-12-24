'use client';

import { Search, X } from 'lucide-react';
import NextLink from 'next/link';
import { useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { gleite } from '@/lib/gestaltung/gleiten';
import { cn } from '@/lib/utils';

export type Kinderkarte = {
  id: string;
  name: string;
  alter: string;
  /** Kennungen der Gruppen; leer = keiner Gruppe zugeordnet */
  gruppen: string[];
  gruppenText: string;
  ton: string;
  fliese: ReactNode;
  /** Status, nur in der Ansicht „Alle“ und nur, wenn er von „Aktiv“ abweicht */
  stand?: string;
  /** Kleine Zeichen rechts: verbundenes Elternkonto, eigener Zugang (erklärt unter der Liste) */
  zeichen: ReactNode;
};
export type Kinderreiter = { id: string; name: string; ton: string };

/** Ohne Akzente und Großschreibung: „Omer“ findet „Ömer“ */
const falte = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/ı/g, 'i').toLocaleLowerCase('de');

/**
 * Karteikasten der Lernenden (ADR 0055): je Gruppe ein Reiter in ihrer Farbe, darin ein Namensregister (Welle 21) – gesucht wird
 * ein Name, also ist er das Größte. Je Kind eine Zeile mit seiner kleinen Fliese und dem Farbband der Gruppe; mehr als Vorname mit
 * Initial, Alter und Gruppe steht nicht da. Reiter und Suche wirken sofort; Zeilen, die bleiben, gleiten an ihren Platz. Ohne
 * JavaScript steht die ganze Liste da.
 */
export function LernendeKartei({
  karten,
  reiter,
  start,
  texte,
}: {
  karten: Kinderkarte[];
  reiter: Kinderreiter[];
  /** Gruppe aus der Adresse (`?gruppe=`), sonst leer = alle */
  start: string;
  texte: { reiter: string; alle: string; suche: string; leeren: string; anzahl: Record<string, string>; nichts: string };
}) {
  const [gruppe, setGruppe] = useState(start);
  const [suche, setSuche] = useState('');
  const wand = useRef<HTMLUListElement>(null);
  const feld = useRef<HTMLInputElement>(null);
  const wort = falte(suche.trim());
  const imReiter = (id: string) => karten.filter((k) => !id || k.gruppen.includes(id));
  const sichtbar = imReiter(gruppe).filter((k) => !wort || falte(k.name).includes(wort));
  const aktiv = reiter.find((r) => r.id === gruppe) ?? reiter[0];

  const waehle = (id: string) => {
    gleite(wand.current, () => flushSync(() => setGruppe(id)));
    const adresse = new URL(location.href);
    if (id) adresse.searchParams.set('gruppe', id);
    else adresse.searchParams.delete('gruppe');
    history.replaceState(history.state, '', adresse);
  };
  const sucheNach = (neu: string) => gleite(wand.current, () => flushSync(() => setSuche(neu)), 320);

  return (
    <div className="max-md:-mx-4">
      <div role="group" aria-label={texte.reiter} className="relative max-md:overflow-x-auto max-md:px-4">
        <ul className="flex items-end gap-1 max-md:w-max md:flex-wrap">
          {reiter.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                aria-pressed={r.id === gruppe}
                onClick={() => waehle(r.id)}
                className={cn(
                  'inline-flex cursor-pointer items-center gap-2.5 px-5 font-bold whitespace-nowrap -outline-offset-4 outline-current transition-[min-height] duration-(--dauer-rueckmeldung) [clip-path:polygon(0.75rem_0,calc(100%-0.75rem)_0,100%_100%,0_100%)] md:px-6',
                  r.ton,
                  r.id === gruppe ? 'min-h-15 text-20' : 'min-h-12 text-18 hover:min-h-13',
                )}
              >
                {r.name}
                <span className="zeit">{imReiter(r.id).length}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className={cn('h-3 transition-colors duration-(--dauer-wechsel)', aktiv?.ton)} />
      <div className="flex flex-col gap-3 bg-weiss px-4 pt-3 pb-6 shadow-s2 md:gap-5 md:px-8 md:pt-6 md:pb-8">
        <div className="flex items-center justify-between gap-x-4 md:gap-x-8">
          <p role="status" className="font-display text-20 leading-none font-bold whitespace-nowrap tabular-nums md:text-30">
            {texte.anzahl[sichtbar.length] ?? sichtbar.length}
          </p>
          <div className="relative w-full max-w-80 min-w-0">
            <Search aria-hidden className="pointer-events-none absolute inset-y-0 left-3 my-auto size-5 text-tinte-2" />
            <input
              ref={feld}
              type="text"
              inputMode="search"
              autoComplete="off"
              value={suche}
              aria-label={texte.suche}
              placeholder={texte.suche}
              onChange={(e) => sucheNach(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape' && suche) sucheNach('');
              }}
              className="min-h-12 w-full rounded-md border-2 border-rand bg-papier pr-3 pl-10 text-18 text-tinte placeholder:text-tinte-2"
            />
            {suche ? (
              <button
                type="button"
                onClick={() => {
                  sucheNach('');
                  feld.current?.focus();
                }}
                className="absolute inset-y-0 right-0 inline-flex w-12 cursor-pointer items-center justify-center rounded-md bg-papier text-tinte"
              >
                <X aria-hidden className="size-5" />
                <span className="sr-only">{texte.leeren}</span>
              </button>
            ) : null}
          </div>
        </div>
        <ul ref={wand} className="namensregister">
          {sichtbar.map((k) => (
            <li key={k.id} data-gleitet={k.id} className="namenszeile">
              <span aria-hidden className="namenszeile-fliese">
                {k.fliese}
              </span>
              <span aria-hidden className={cn('w-1.5 flex-none', k.ton)} />
              <span className="flex min-w-0 flex-1 flex-col justify-center gap-0.5 py-1 pl-3">
                <NextLink
                  href={`/verwaltung/lernende/${k.id}`}
                  className="listenzeile-link font-display text-20 leading-tight font-bold wrap-break-word"
                >
                  {k.name}
                </NextLink>
                <span className="text-16 leading-tight wrap-break-word text-tinte-2 tabular-nums">
                  {k.stand ? <span className="font-bold text-tinte">{k.stand} · </span> : null}
                  {k.alter}
                  {gruppe ? null : ` · ${k.gruppenText}`}
                </span>
              </span>
              {k.zeichen}
            </li>
          ))}
        </ul>
        {sichtbar.length ? null : <p className="py-6 font-display text-24 leading-tight font-bold text-balance">{texte.nichts}</p>}
      </div>
    </div>
  );
}
