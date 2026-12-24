'use client';

import '@/app/gestaltung/hifzband.css';
import { Search, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { klassen } from '@/lib/klassen';
import { fuelle } from '@/lib/lernen/ansicht';

export type Sure = { nr: number; name: string; quelle: string; verse: number };

/** „mulk“ findet „Al-Mulk“ und „Mülk“: ohne Akzente, Striche und Leerzeichen */
const einfach = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/ı/g, 'i')
    .replace(/[^a-z0-9]/g, '');

/** Alle Suren zum Wählen: ein Blatt am unteren Rand, am Rechner unter dem Namen. Es öffnet sich bei der Sure, die gerade dran ist. */
export function HifzSuren({
  id,
  suren,
  aktuell,
  mitEintrag,
  texte,
  onWahl,
}: {
  id: string;
  suren: readonly Sure[];
  aktuell: number;
  /** Suren, in denen für dieses Kind schon etwas steht */
  mitEintrag: ReadonlySet<number>;
  texte: { titel: string; suche: string; leer: string; schliessen: string; verse: string; eingetragen: string };
  onWahl: (nr: number) => void;
}) {
  const blatt = useRef<HTMLDivElement>(null);
  const feld = useRef<HTMLInputElement>(null);
  const [offen, setOffen] = useState(false);
  const [suche, setSuche] = useState('');
  const wort = einfach(suche);
  const treffer = wort
    ? suren.filter((s) => `${s.nr}` === wort || einfach(s.name).includes(wort) || einfach(s.quelle).includes(wort))
    : suren;
  const nimm = (nr: number) => {
    onWahl(nr);
    blatt.current?.hidePopover();
  };

  return (
    <div
      ref={blatt}
      id={id}
      popover="auto"
      role="dialog"
      aria-label={texte.titel}
      data-taglicht=""
      className="hifz-suren"
      onToggle={(e) => {
        const auf = e.newState === 'open';
        setOffen(auf);
        setSuche('');
        // Am Telefon deckte die Tastatur sonst die Liste zu
        if (auf && matchMedia('(pointer: fine)').matches) feld.current?.focus({ preventScroll: true });
      }}
    >
      <div className="flex items-center gap-2">
        <label className="hifz-suche">
          <Search aria-hidden className="size-5 shrink-0" />
          <span className="sr-only">{texte.suche}</span>
          <input
            ref={feld}
            type="search"
            value={suche}
            placeholder={texte.suche}
            autoComplete="off"
            onChange={(e) => setSuche(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' || !wort || !treffer[0]) return;
              // Der Fokus geht zurück auf den Namen der Sure: Dieselbe Taste öffnete das Blatt sonst gleich wieder
              e.preventDefault();
              nimm(treffer[0].nr);
            }}
          />
        </label>
        <button type="button" onClick={() => blatt.current?.hidePopover()} className="hifz-zu">
          <X aria-hidden className="size-6" />
          <span className="sr-only">{texte.schliessen}</span>
        </button>
      </div>
      {offen ? (
        <ul className="hifz-liste">
          {treffer.map((s) => (
            <li key={s.nr}>
              <button
                ref={
                  s.nr === aktuell && !wort
                    ? (el) => {
                        const liste = el?.closest('ul');
                        if (el && liste) liste.scrollTop = el.offsetTop - liste.offsetTop - liste.clientHeight / 3;
                      }
                    : undefined
                }
                type="button"
                aria-current={s.nr === aktuell || undefined}
                onClick={() => nimm(s.nr)}
              >
                <span className={klassen('zeit', 'w-9 shrink-0 text-end')}>{s.nr}</span>
                <span className="min-w-0 flex-1 font-bold">
                  {s.name}
                  {mitEintrag.has(s.nr) ? <span className="sr-only">, {texte.eingetragen}</span> : null}
                </span>
                {mitEintrag.has(s.nr) ? <span aria-hidden data-voll="" className="hifz-stern" /> : null}
                <span className="shrink-0 text-16">{fuelle(texte.verse, { anzahl: s.verse })}</span>
              </button>
            </li>
          ))}
          {treffer.length ? null : <li className="px-4 py-3">{texte.leer}</li>}
        </ul>
      ) : null}
    </div>
  );
}
