'use client';

import { type RefObject, type SubmitEvent, useActionState, useEffect, useRef, useState } from 'react';
import { schalteDienst } from '@/server/actions/dienst';

/**
 * Zusagen und absagen mit einem Tipp, gemeinsam für Dienstwand und Tafel. Mit dem Tipp gilt schon der Wunsch, noch bevor der Server
 * antwortet; sagt er nein, gilt wieder, was er schickt. Die Action hängt direkt am Formular, so geht es auch ohne Skript.
 */
export type Lage = 'offen' | 'laeuft' | 'faelltAus';
/** Fertige Sätze vom Server, damit keine Übersetzung im Skript steckt */
export type Zusageworte = Record<
  'voll' | 'dabei' | 'zurueck' | 'faelltAus' | 'geradeVoll' | 'vorbei' | 'grenze' | 'kurzVorher' | 'fehler',
  string
>;

/** Ein Doppeltipp soll nicht gleich wieder absagen */
const RUHE = 900;

export function useZusage({
  dabei,
  platz,
  lage,
  frei,
  worte,
}: {
  dabei: boolean;
  /** Außer den Zusagen der anderen ist noch etwas frei */
  platz: boolean;
  lage: Lage;
  /** „2 Plätze frei“, gezählt ohne die eigene Zusage */
  frei: string;
  worte: Zusageworte;
}) {
  const [antwort, schalte, laeuft] = useActionState(schalteDienst, { nr: 0 });
  const [ohneNetz, setOhneNetz] = useState(false);
  const zuletzt = useRef(0);
  const knopf = useRef<HTMLButtonElement>(null);
  const stand = useRef<HTMLParagraphElement>(null);
  const meldung = useRef<HTMLDivElement>(null);

  const drin = laeuft ? !dabei : dabei;
  // Beim Zusagen kam heraus, dass es schon begonnen hat oder ausfällt; auf der Seite steht es bis zum nächsten Laden
  const zuSpaet = laeuft || dabei || antwort.will !== 'zu' ? null : zuSpaetWeil(antwort.ergebnis);
  const faelltAus = lage === 'faelltAus' || zuSpaet === 'faelltAus';

  // Ist der Knopf mit der Antwort verschwunden, geht der Fokus dorthin, wo steht, was geschehen ist
  useEffect(() => {
    if (antwort.nr && !knopf.current) (meldung.current?.textContent ? meldung : stand).current?.focus();
  }, [antwort.nr]);

  return {
    laeuft,
    drin,
    faelltAus,
    schaltbar: lage === 'offen' && !zuSpaet && (drin || platz),
    /** Gerade selbst zugesagt, nicht schon beim Laden */
    frisch: drin && (laeuft || (antwort.will === 'zu' && antwort.ergebnis === 'ok')),
    satz: faelltAus ? worte.faelltAus : zuSpaet ? worte[zuSpaet] : drin ? worte.dabei : platz ? frei : worte.voll,
    hinweis: laeuft ? null : ohneNetz ? worte.fehler : zuSpaet ? null : hinweisZu(antwort, dabei, worte),
    knopf,
    stand,
    meldung,
    formular: {
      action: schalte,
      onSubmit(e: SubmitEvent) {
        const jetzt = Date.now();
        const weg = !navigator.onLine;
        setOhneNetz(weg);
        if (weg || laeuft || jetzt - zuletzt.current < RUHE) e.preventDefault();
        else zuletzt.current = jetzt;
      },
    },
  };
}

/**
 * Was nach dem Tipp zu sagen ist. Dass die Absage gilt, zeigen Bild, Zahl und Knopf schon: Der Satz dazu ist nur zu hören, sonst schöbe er
 * alles darunter weg. Kurz vor Beginn steht dann der Weg zur Gemeinde da.
 */
export function Zusagemeldung({
  meldung,
  hinweis,
  bald,
  kontakt,
  worte,
}: {
  meldung: RefObject<HTMLDivElement | null>;
  hinweis: string | null;
  /** beginnt in weniger als einem Tag */
  bald: boolean;
  kontakt: string;
  worte: Zusageworte;
}) {
  return (
    <div ref={meldung} role="status" tabIndex={-1} className="relative text-18 leading-snug outline-offset-4 empty:hidden">
      {hinweis ? <p className={hinweis === worte.zurueck ? 'sr-only' : 'mt-2 font-bold'}>{hinweis}</p> : null}
      {hinweis === worte.zurueck && bald ? (
        <a
          href={kontakt}
          className="inline-flex min-h-12 items-center font-bold text-gruen-950 underline decoration-2 underline-offset-6 hover:text-gruen-950 hover:decoration-4"
        >
          {worte.kurzVorher}
        </a>
      ) : null}
    </div>
  );
}

/** Warum das Zusagen zu spät kam, als Schlüssel des Satzes dazu; sonst null */
const zuSpaetWeil = (ergebnis?: string): 'vorbei' | 'faelltAus' | null =>
  ergebnis === 'vorbei' ? 'vorbei' : ergebnis === 'abgesagt' || ergebnis === 'weg' ? 'faelltAus' : null;

/** Was unter dem Knopf steht; steht es schon in der Zeile darüber, dann nichts */
function hinweisZu({ will, ergebnis }: { will?: 'zu' | 'ab'; ergebnis?: string }, dabei: boolean, worte: Zusageworte): string | null {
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
