'use client';

import '@/app/gestaltung/handbuch.css';
import { Search } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { Kapiteltreffer } from './Kapiteltreffer';
import { useKapitelsuche } from './useKapitelsuche';

/**
 * „Was möchtest du tun?“ über dem Regal. Mit JavaScript findet das Feld beim Tippen, ohne ist es ein GET-Formular (`?q=`), dessen
 * Treffer der Server als `children` mitbringt.
 */
export function Kapitelsuche({
  regal,
  quelle = `${regal}/verzeichnis`,
  frage: anfang,
  texte,
  children,
}: {
  regal: string;
  /** GET-Route mit allen Kapiteln */
  quelle?: string;
  frage: string;
  texte: { frage: string; beispiel: string; suchen: string; leer: string };
  children?: ReactNode;
}) {
  const [frage, setFrage] = useState(anfang);
  const treffer = useKapitelsuche(quelle, frage);
  return (
    <search className="hb-suche">
      <form action={regal}>
        <label htmlFor="hb-frage">{texte.frage}</label>
        <div>
          <input
            id="hb-frage"
            type="search"
            name="q"
            value={frage}
            onChange={(e) => setFrage(e.target.value)}
            placeholder={texte.beispiel}
            autoComplete="off"
            maxLength={120}
          />
          <button type="submit" className="druck">
            <Search aria-hidden className="size-6" />
            <span className="sr-only">{texte.suchen}</span>
          </button>
        </div>
      </form>
      {/* Bis das Verzeichnis da ist, bleibt stehen, was der Server gefunden hat */}
      <div role="status">
        {treffer ? (
          treffer.length ? (
            <Kapiteltreffer regal={regal} treffer={treffer} />
          ) : (
            <p>{texte.leer}</p>
          )
        ) : frage.trim() ? (
          children
        ) : null}
      </div>
    </search>
  );
}
