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
  /** Nur, was von der Regel abweicht: verbundenes Elternkonto, eigener Zugang, Status in der Ansicht „Alle“ */
  zeichen: ReactNode;
};
export type Kinderreiter = { id: string; name: string; ton: string };

/** Ohne Akzente und Großschreibung: „Omer“ findet „Ömer“ */
const falte = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/ı/g, 'i').toLocaleLowerCase('de');

/**
 * Karteikasten der Lernenden (ADR 0055): je Gruppe ein Reiter in ihrer Farbe, je Kind eine Karte mit seiner Fliese. Reiter und
 * Suche wirken sofort; die Karten, die bleiben, gleiten an ihren Platz. Es steht nicht mehr darauf als in der früheren Liste:
 * Vorname mit Initial, Alter und Gruppe. Ohne JavaScript stehen alle Karten da.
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
      <div className="flex flex-col gap-6 bg-weiss px-4 pt-5 pb-8 shadow-s2 md:px-8 md:pt-7">
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
          <p role="status" className="font-display text-30 leading-none font-bold tabular-nums">
            {texte.anzahl[sichtbar.length] ?? sichtbar.length}
          </p>
          <div className="relative w-full md:w-80">
            <Search aria-hidden className="pointer-events-none absolute inset-y-0 left-4 my-auto size-5 text-tinte-2" />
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
              className="min-h-13 w-full rounded-md border-2 border-rand bg-papier px-12 text-18 text-tinte placeholder:text-tinte-2"
            />
            {suche ? (
              <button
                type="button"
                onClick={() => {
                  sucheNach('');
                  feld.current?.focus();
                }}
                className="absolute inset-y-0 right-0 inline-flex w-12 cursor-pointer items-center justify-center rounded-md text-tinte"
              >
                <X aria-hidden className="size-5" />
                <span className="sr-only">{texte.leeren}</span>
              </button>
            ) : null}
          </div>
        </div>
        <ul ref={wand} className="kinderwand">
          {sichtbar.map((k) => (
            <li key={k.id} data-gleitet={k.id} className="kinderkarte group">
              <span aria-hidden className="kinderkarte-fliese">
                {k.fliese}
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5 px-3 pt-2.5 pb-3">
                <NextLink
                  href={`/verwaltung/lernende/${k.id}`}
                  className="font-display text-20 leading-tight font-bold wrap-break-word text-tinte no-underline group-hover:underline after:absolute after:inset-0 hover:text-tinte"
                >
                  {k.name}
                </NextLink>
                <span className="text-16 text-tinte-2 tabular-nums">{k.alter}</span>
                {gruppe ? null : <span className="text-16 leading-snug wrap-break-word text-tinte-2">{k.gruppenText}</span>}
                {k.zeichen}
              </span>
              <span aria-hidden className={cn('kinderkarte-reiter', k.ton)} />
            </li>
          ))}
        </ul>
        {sichtbar.length ? null : <p className="py-6 font-display text-24 leading-tight font-bold text-balance">{texte.nichts}</p>}
      </div>
    </div>
  );
}
