'use client';

import '@/app/gestaltung/dienstwand.css';
import { Check } from 'lucide-react';
import { type CSSProperties, useActionState, useEffect, useRef, useState } from 'react';
import { Geraetereihe, PLAETZE_EINZELN } from '@/components/ehrenamt/Geraete';
import type { DienstSymbol } from '@/lib/ehrenamt/symbole';
import { klassen } from '@/lib/klassen';
import { schalteDienst } from '@/server/actions/dienst';

/** Fertige Sätze vom Server, damit keine Übersetzung im Skript steckt */
export type Platzworte = Record<
  'zusagen' | 'absagen' | 'voll' | 'dabei' | 'sie' | 'zurueck' | 'faelltAus' | 'geradeVoll' | 'vorbei' | 'grenze' | 'kurzVorher' | 'fehler',
  string
>;

/** Ein Doppeltipp soll nicht gleich wieder absagen */
const RUHE = 900;

/**
 * Die Plätze eines Dienstes und der eine Knopf darunter. Mit dem Tipp steht das Gerät schon in Farbe da, noch bevor der Server
 * antwortet; sagt er nein, gilt wieder, was er schickt. Die Action hängt direkt am Formular, so geht es auch ohne Skript. Auch der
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
  lage: 'offen' | 'laeuft' | 'faelltAus';
  /** beginnt in weniger als einem Tag */
  bald: boolean;
  /** „2 Plätze frei“, gezählt ohne die eigene Zusage */
  frei: string;
  /** Dienst und Tag für den Namen des Knopfs */
  wozu: string;
  kontakt: string;
  worte: Platzworte;
}) {
  const [antwort, schalte, laeuft] = useActionState(schalteDienst, { nr: 0 });
  const [ohneNetz, setOhneNetz] = useState(false);
  const zuletzt = useRef(0);
  const knopf = useRef<HTMLButtonElement>(null);
  const stand = useRef<HTMLParagraphElement>(null);
  const meldung = useRef<HTMLDivElement>(null);

  // Solange der Server rechnet, gilt schon der Wunsch
  const drin = laeuft ? !dabei : dabei;
  const platz = plaetze > andere;
  // Beim Zusagen kam heraus, dass der Dienst schon läuft oder ausfällt; auf der Wand hängt er bis zum nächsten Laden
  const zuSpaet = laeuft || dabei || antwort.will !== 'zu' ? null : zuSpaetWeil(antwort.ergebnis);
  const faelltAus = lage === 'faelltAus' || zuSpaet === 'faelltAus';
  const schaltbar = lage === 'offen' && !zuSpaet && (drin || platz);
  const frisch = drin && (laeuft || (antwort.will === 'zu' && antwort.ergebnis === 'ok'));

  // Ist der Knopf mit der Antwort verschwunden, geht der Fokus dorthin, wo steht, was geschehen ist
  useEffect(() => {
    if (antwort.nr && !knopf.current) (meldung.current?.textContent ? meldung : stand).current?.focus();
  }, [antwort.nr]);

  const satz = faelltAus ? worte.faelltAus : zuSpaet ? worte[zuSpaet] : drin ? worte.dabei : platz ? frei : worte.voll;
  const hinweis = laeuft ? null : ohneNetz ? worte.fehler : zuSpaet ? null : hinweisZu(antwort, dabei, worte);
  const wert = drin ? 'ab' : 'zu';

  return (
    <form
      action={schalte}
      onSubmit={(e) => {
        const jetzt = Date.now();
        const weg = !navigator.onLine;
        setOhneNetz(weg);
        if (weg || laeuft || jetzt - zuletzt.current < RUHE) e.preventDefault();
        else zuletzt.current = jetzt;
      }}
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
            value={wert}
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
      <div ref={meldung} role="status" tabIndex={-1} className="text-18 leading-snug outline-offset-4 empty:hidden">
        {hinweis ? <p className="mt-2 font-bold">{hinweis}</p> : null}
        {hinweis === worte.zurueck && bald ? (
          <a
            href={kontakt}
            className="inline-flex min-h-12 items-center font-bold text-gruen-950 underline decoration-2 underline-offset-6 hover:text-gruen-950 hover:decoration-4"
          >
            {worte.kurzVorher}
          </a>
        ) : null}
      </div>
    </form>
  );
}

/** Warum das Zusagen zu spät kam, als Schlüssel des Satzes dazu; sonst null */
const zuSpaetWeil = (ergebnis?: string): 'vorbei' | 'faelltAus' | null =>
  ergebnis === 'vorbei' ? 'vorbei' : ergebnis === 'abgesagt' || ergebnis === 'weg' ? 'faelltAus' : null;

/** Was unter dem Knopf steht; steht es schon in der Zeile darüber, dann nichts */
function hinweisZu({ will, ergebnis }: { will?: 'zu' | 'ab'; ergebnis?: string }, dabei: boolean, worte: Platzworte): string | null {
  switch (ergebnis) {
    case 'voll':
      return worte.geradeVoll;
    case 'vorbei':
      return worte.vorbei;
    case 'grenze':
      return worte.grenze;
    case 'fehler':
      return worte.fehler;
    case 'ok':
    case 'weg':
      return will === 'ab' && !dabei ? worte.zurueck : null;
    default:
      return null;
  }
}
