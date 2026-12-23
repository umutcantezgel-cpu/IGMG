'use client';

import { type RefObject, useEffect, useState } from 'react';
import type { Auswertung } from '@/lib/lernapp/aufgaben/schema';
import { isoliert } from './InhaltText';
import { richtung, type SpielerTexte, type UiSprache } from './typen';

const STERN = 'M12 3.5 14.5 6H18v3.5l2.5 2.5-2.5 2.5V18h-3.5L12 20.5 9.5 18H6v-3.5L3.5 12 6 9.5V6h3.5z';

/** Achtstern, der sich von unten füllt (B-18; reduziert: sofort gefüllt). */
function Stern() {
  return (
    <svg aria-hidden viewBox="2.5 2.5 19 19" className="size-11 shrink-0 overflow-visible">
      <path d={STERN} className="fill-none stroke-weiss" strokeWidth={1} strokeLinejoin="round" />
      <path d={STERN} className="stern-fuellt fill-gold" />
    </svg>
  );
}

export type RueckmeldungProps = {
  auswertung: Auswertung | null;
  texte: SpielerTexte['spieler'];
  /** Sprache der angezeigten Lösung (`lang`/`dir`, isoliert in der Zeile) */
  loesungSprache: UiSprache | null;
  /** die Aufgabe kommt am Ende der Lektion noch einmal */
  wirdWiederholt: boolean;
  /** Meldung während der Aufgabe (z. B. Paare), in derselben Live-Region */
  meldung: string;
  /** Die Meldung gehört zum Überspringen: Sie steht über der nächsten Aufgabe, der Knopf bleibt frei */
  oben?: boolean;
  onWeiter: () => void;
  weiterRef: RefObject<HTMLButtonElement | null>;
  /** „Fehler melden“ (Schalter `lernapp_meldungen`, L3-06b): Knopf im Blatt, Hinweis (z. B. ohne Netz) in der Live-Region */
  melden?: { knopf: string; onMelden: () => void; hinweis: string };
  /** Knopf „Fehler melden“ (Fokus nach dem Schließen des Dialogs) */
  meldenRef?: RefObject<HTMLButtonElement | null>;
};

const sichtbareHinweise = (a: Auswertung) => a.hinweise.filter((h) => h !== 'leer');
const zeigeLoesung = (a: Auswertung) => Boolean(a.loesung) && (a.urteil !== 'richtig' || sichtbareHinweise(a).length > 0);

/** Text für die Live-Region: Urteil, Hinweise, Lösung, Wiederholung. */
export function ansage(a: Auswertung, texte: SpielerTexte['spieler'], wirdWiederholt: boolean): string {
  return [
    texte[a.urteil],
    ...sichtbareHinweise(a).map((h) => texte.hinweis[h]),
    zeigeLoesung(a) ? `${texte.loesung} ${isoliert(a.loesung ?? '')}` : '',
    wirdWiederholt ? texte.spaeter : '',
  ]
    .filter(Boolean)
    .join(' ');
}

/**
 * Rückmeldeblatt (B-29): kommt von unten (24 px, Kurve „Eintritt“); bei „richtig“ und „Tippfehler“ füllt sich der
 * Achtstern, bei „noch nicht“ nur Farbe und Text ohne Bewegung (nur Deckkraft). Reduziert: nur Deckkraft. Der Fokus liegt
 * danach auf „Weiter“; das Blatt steht im Fluss am Ende des Spielers und verdeckt keinen Fokus.
 */
function Blatt({
  auswertung,
  texte,
  loesungSprache,
  wirdWiederholt,
  onWeiter,
  weiterRef,
  melden,
  meldenRef,
}: Omit<RueckmeldungProps, 'meldung' | 'auswertung' | 'oben'> & { auswertung: Auswertung }) {
  const [da, setDa] = useState(false);
  useEffect(() => {
    const r = requestAnimationFrame(() => setDa(true));
    return () => cancelAnimationFrame(r);
  }, []);
  const angenommen = auswertung.urteil !== 'falsch';
  const hinweise = sichtbareHinweise(auswertung);
  const farbe = angenommen ? 'blatt-richtig bg-gruen-700 text-weiss' : 'blatt-nochnicht bg-gold text-tinte';
  const lage = da ? 'translate-y-0 opacity-100' : angenommen ? 'translate-y-6 opacity-0 motion-reduce:translate-y-0' : 'opacity-0';
  return (
    <div
      className={`blatt flex flex-wrap items-end justify-between gap-x-8 gap-y-4 py-4 transition duration-(--dauer-wechsel) ease-eintritt md:py-6 ${farbe} ${lage}`}
    >
      <div className="flex min-w-0 flex-1 basis-72 flex-col gap-2">
        <p className="flex items-center gap-3 font-display text-30 leading-ueberschrift font-bold md:text-36">
          {angenommen ? <Stern /> : null}
          {texte[auswertung.urteil]}
        </p>
        {hinweise.length ? (
          <ul className="flex list-disc flex-col gap-1 ps-6 text-18">
            {hinweise.map((h) => (
              <li key={h}>{texte.hinweis[h]}</li>
            ))}
          </ul>
        ) : null}
        {zeigeLoesung(auswertung) ? (
          <p className="blatt-loesung text-18 md:text-20">
            {texte.loesung}{' '}
            <bdi lang={loesungSprache ?? undefined} dir={loesungSprache ? richtung(loesungSprache) : undefined} className="font-bold">
              {auswertung.loesung}
            </bdi>
          </p>
        ) : null}
        {wirdWiederholt ? <p className="text-16">{texte.spaeter}</p> : null}
      </div>
      <div className="flex flex-wrap items-center justify-end gap-x-6 gap-y-3 max-sm:w-full">
        {melden ? (
          <button
            ref={meldenRef}
            type="button"
            onClick={melden.onMelden}
            className="min-h-12 font-bold underline underline-offset-4 outline-current"
          >
            {melden.knopf}
          </button>
        ) : null}
        <button
          ref={weiterRef}
          type="button"
          onClick={onWeiter}
          className={`min-h-14 shrink-0 druck rounded-pill px-12 text-20 font-bold max-sm:flex-1 ${angenommen ? 'bg-weiss text-tinte outline-weiss hover:bg-gold' : 'bg-gruen-950 text-weiss hover:bg-gruen-800'}`}
        >
          {texte.weiter}
        </button>
      </div>
      {melden?.hinweis ? (
        <p aria-hidden className="w-full text-16 font-bold">
          {melden.hinweis}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Rückmeldung mit der einen Live-Region des Spielers (KERN §8): Sie steht immer im DOM und trägt die Ansage nach dem
 * Prüfen bzw. die Meldung während der Aufgabe. Das sichtbare Blatt zeigt dasselbe mit „Weiter“.
 */
export function Rueckmeldung({ auswertung, meldung, oben, ...rest }: RueckmeldungProps) {
  return (
    <div className={`meldung ${!auswertung && meldung && oben ? 'meldung-oben' : ''}`}>
      <p role="status" className="sr-only">
        {auswertung ? rest.melden?.hinweis || ansage(auswertung, rest.texte, rest.wirdWiederholt) : meldung}
      </p>
      {auswertung ? (
        <Blatt key={`${auswertung.urteil}:${auswertung.loesung}:${auswertung.hinweise.join()}`} auswertung={auswertung} {...rest} />
      ) : meldung ? (
        <p aria-hidden className="meldung-text">
          {meldung}
        </p>
      ) : null}
    </div>
  );
}
