'use client';

import '@/app/gestaltung/dienstwand.css';
import { Check } from 'lucide-react';
import type { CSSProperties } from 'react';
import { Geraetereihe, PLAETZE_EINZELN } from '@/components/ehrenamt/Geraete';
import type { DienstSymbol } from '@/lib/ehrenamt/symbole';
import { klassen } from '@/lib/klassen';
import { type Lage, useZusage, Zusagemeldung, type Zusageworte } from './Zusage';

export type Platzworte = Zusageworte & Record<'zusagen' | 'absagen' | 'sie', string>;

/**
 * Die Plätze eines Dienstes und der eine Knopf darunter. Mit dem Tipp steht das Gerät schon in Farbe da (`Zusage.tsx`). Auch der
 * leere Umriss lässt sich antippen; für Tastatur und Vorlesen gibt es den Knopf.
 */
export function Dienstplatz({
  dienstId,
  symbol,
  plaetze,
  andere,
  dabei,
  lage,
  bald,
  frei,
  wozu,
  kontakt,
  worte,
}: {
  dienstId: string;
  symbol: DienstSymbol;
  plaetze: number;
  /** Plätze, die andere übernommen haben */
  andere: number;
  dabei: boolean;
  lage: Lage;
  /** beginnt in weniger als einem Tag */
  bald: boolean;
  /** „2 Plätze frei“, gezählt ohne die eigene Zusage */
  frei: string;
  /** Dienst und Tag für den Namen des Knopfs */
  wozu: string;
  kontakt: string;
  worte: Platzworte;
}) {
  const { formular, laeuft, drin, frisch, faelltAus, schaltbar, satz, hinweis, knopf, stand, meldung } = useZusage({
    dabei,
    platz: plaetze > andere,
    lage,
    frei,
    worte,
  });

  return (
    <form
      {...formular}
      className="dienst-form"
      data-frisch={frisch ? (plaetze - andere === 1 ? 'alle' : 'ich') : undefined}
      data-aus={faelltAus || undefined}
    >
      <input type="hidden" name="dienstId" value={dienstId} />
      <div className="dienst-leiste" data-gross={plaetze > PLAETZE_EINZELN || undefined} style={{ '--plaetze': plaetze } as CSSProperties}>
        <Geraetereihe
          symbol={symbol}
          plaetze={plaetze}
          vergeben={andere}
          eigener={
            drin ? (
              <span aria-hidden className="dienst-ich">
                <span className="sternform" />
                {worte.sie}
              </span>
            ) : undefined
          }
        />
        {schaltbar && !drin ? (
          <button type="submit" name="will" value="zu" tabIndex={-1} aria-hidden="true" className="dienst-antippen print:hidden" />
        ) : null}
      </div>
      <div className="flex min-h-14 flex-wrap items-center justify-between gap-2">
        <p ref={stand} role="status" tabIndex={-1} className="flex items-center gap-2 text-20 leading-snug font-bold outline-offset-4">
          {drin && !faelltAus ? <Check aria-hidden strokeWidth={3} className="size-6 shrink-0" /> : null}
          {satz}
        </p>
        {schaltbar ? (
          <button
            ref={knopf}
            type="submit"
            name="will"
            value={drin ? 'ab' : 'zu'}
            aria-label={`${drin ? worte.absagen : worte.zusagen}: ${wozu}`}
            aria-disabled={laeuft || undefined}
            className={klassen(
              'inline-flex min-h-14 min-w-36 druck cursor-pointer items-center justify-center rounded-pill px-5 text-20 leading-tight font-bold transition-colors duration-(--dauer-rueckmeldung) min-[24rem]:min-w-44 print:hidden',
              drin ? 'border-2 border-tinte text-tinte hover:bg-sand' : 'dienst-zu bg-gruen-950 text-weiss hover:bg-gruen-800',
            )}
          >
            {drin ? worte.absagen : worte.zusagen}
          </button>
        ) : null}
      </div>
      <Zusagemeldung meldung={meldung} hinweis={hinweis} bald={bald} kontakt={kontakt} worte={worte} />
    </form>
  );
}
