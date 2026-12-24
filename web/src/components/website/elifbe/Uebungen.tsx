'use client';

import '@/app/gestaltung/karalama.css';
import { lazy, Suspense, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { BLATT, legeAb, leseBlatt, satz } from '@/lib/elifbe/karalama';
import {
  type Aufgabe,
  buchstabeVon,
  FORTSCHRITT_SCHLUESSEL,
  istRichtig,
  leseFortschritt,
  runde,
  trageEin,
  type UebungsArt,
} from '@/lib/elifbe/uebung';
import { boxenVon, Streifen } from './Blatt';
import { abonniereBlatt, blattRoh, speichereBlatt } from './blattspeicher';
import { meldeFortschritt } from './Fortschrittswand';
import { Nachspuren } from './Nachspuren';
import { fuelle, RUNDE, type UebenDaten, type UebenTexte } from './uebenTypen';

const Blattansicht = lazy(() => import('./Blattansicht'));

const STERN = 'M12 3.5 14.5 6H18v3.5l2.5 2.5-2.5 2.5V18h-3.5L12 20.5 9.5 18H6v-3.5L3.5 12 6 9.5V6h3.5z';

/** Achtstern der Runde: leer (Umriss) oder golden mit Häkchen; der eben gewonnene füllt sich von unten (B-18). */
function Stern({ voll, neu }: { voll: boolean; neu: boolean }) {
  return (
    <svg aria-hidden viewBox="2.5 2.5 19 19" className="size-8 overflow-visible md:size-10">
      <path d={STERN} className="fill-weiss" />
      {voll ? <path d={STERN} className={`fill-gold ${neu ? 'stern-fuellt' : ''}`} /> : null}
      <path d={STERN} className="fill-none stroke-tinte" strokeWidth={1.4} strokeLinejoin="round" />
      {voll ? (
        <path
          d="m8.5 12.2 2.4 2.4 4.6-5"
          className="fill-none stroke-tinte"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : null}
    </svg>
  );
}

function speichere(slug: string, arten: UebungsArt[]) {
  try {
    const f = trageEin(leseFortschritt(localStorage.getItem(FORTSCHRITT_SCHLUESSEL)), slug, arten.length > 1 ? 'alle' : arten[0]);
    localStorage.setItem(FORTSCHRITT_SCHLUESSEL, JSON.stringify(f));
    meldeFortschritt();
  } catch {
    // Speicher gesperrt oder voll: Übung geht weiter
  }
}

/** Fläche des gefragten Zeichens, dieselbe Glasur wie die Platte der Übungsart. */
const FLAECHE: Record<Exclude<UebungsArt, 'nachspuren'>, string> = {
  erkennen: 'bg-zypresse text-weiss',
  zuordnen: 'bg-koralle text-weiss',
  lesen: 'bg-gruen-950 text-weiss',
};

type Phase = 'frage' | 'richtig' | 'falsch';

/**
 * Übungsmaschine (Lazy-Chunk): acht Aufgaben je Runde. Rückmeldung nach B-18: richtig → der Achtstern füllt sich,
 * falsch → Farbe und Text, ohne Bewegung. Nach der Antwort geht der Fokus auf „Weiter“. Fortschritt lokal.
 *
 * Wer nachspurt, füllt nebenbei sein Übungsblatt (Karalama): In reinen Nachspur-Runden liegt die laufende Zeile statt der Sterne unter
 * dem Zeichenfeld, und am Ende der Runde steht das Blatt. In gemischten Runden gehen die Buchstaben still darauf.
 */
export function Uebungen({
  arten,
  daten,
  texte,
  zurueck,
}: {
  arten: UebungsArt[];
  daten: UebenDaten;
  texte: UebenTexte;
  zurueck: () => void;
}) {
  const [aufgaben, setAufgaben] = useState<Aufgabe[]>(() => runde(arten, daten, Math.random, RUNDE));
  const [nr, setNr] = useState(0);
  const [phase, setPhase] = useState<Phase>('frage');
  const [wahl, setWahl] = useState<string | null>(null);
  const [ergebnisse, setErgebnisse] = useState<boolean[]>([]);
  const weiterKnopf = useRef<HTMLButtonElement>(null);
  const titel = useRef<HTMLHeadingElement>(null);
  const feld = useRef<SVGSVGElement>(null);
  const [ansicht, setAnsicht] = useState(false);
  const roh = useSyncExternalStore(abonniereBlatt, blattRoh, () => null);
  const blatt = useMemo(() => leseBlatt(roh, daten.spurBuchstaben), [roh, daten]);
  const glyphen = useMemo(() => Object.fromEntries(daten.spur.map((g) => [g.slug, g])), [daten]);
  const { voll, zeile } = satz(
    blatt.zeichen.map((z) => z.b),
    boxenVon(glyphen),
  );
  const nurSpur = arten.length === 1 && arten[0] === 'nachspuren';
  const a = aufgaben[nr];
  const fertig = nr >= aufgaben.length;

  useEffect(() => {
    if (phase !== 'frage') weiterKnopf.current?.focus();
  }, [phase]);

  // Neue Aufgabe: Passt sie nicht ganz auf den Schirm, beginnt sie an seiner Oberkante
  useEffect(() => {
    titel.current?.focus({ preventScroll: true });
    const teil = titel.current?.closest('section');
    const r = teil?.getBoundingClientRect();
    if (r && (r.top < 0 || r.bottom > innerHeight)) teil?.scrollIntoView({ block: 'start' });
  }, [nr, aufgaben]);

  function antworte(wert: string) {
    if (!a || phase !== 'frage') return;
    const ok = istRichtig(a, wert);
    setWahl(wert);
    setPhase(ok ? 'richtig' : 'falsch');
    setErgebnisse((e) => [...e, ok]);
    if (ok) speichere(buchstabeVon(a), arten);
  }

  function weiter() {
    setNr((n) => n + 1);
    setPhase('frage');
    setWahl(null);
  }

  function gespurt(zuege: number[][] | null) {
    if (!a) return;
    if (zuege) {
      if (!voll) speichereBlatt(JSON.stringify(legeAb(blatt, a.ziel, zuege)));
      antworte(a.ziel);
    } else {
      setErgebnisse((e) => [...e, false]);
      weiter();
    }
  }

  function neueRunde() {
    setAufgaben(runde(arten, daten, Math.random, RUNDE));
    setErgebnisse([]);
    setNr(0);
    setPhase('frage');
    setWahl(null);
    setAnsicht(false);
  }

  const sterne = (
    <div
      className="flex flex-wrap items-center gap-1 md:gap-2"
      role="img"
      aria-label={`${texte.sterne}: ${ergebnisse.filter(Boolean).length}/${aufgaben.length}`}
    >
      {aufgaben.map((_, i) => (
        <Stern key={i} voll={ergebnisse[i] === true} neu={i === ergebnisse.length - 1 && phase === 'richtig'} />
      ))}
    </div>
  );

  const laden = (
    <p role="status" className="min-h-120 text-18 text-tinte-2">
      {texte.laden}
    </p>
  );
  if (ansicht || (nurSpur && (fertig || (voll && phase === 'frage')))) {
    return (
      <Suspense fallback={laden}>
        <Blattansicht
          blatt={blatt}
          glyphen={glyphen}
          voll={voll}
          texte={texte}
          nochmal={neueRunde}
          zurueck={zurueck}
          neu={() => {
            speichereBlatt(null);
            neueRunde();
          }}
        />
      </Suspense>
    );
  }

  if (fertig || !a) {
    const richtig = ergebnisse.filter(Boolean).length;
    return (
      <section aria-labelledby="ueben-fertig" className="flex flex-col items-start gap-6 rounded-lg bg-gold p-6 text-tinte md:p-12">
        <h2 id="ueben-fertig" ref={titel} tabIndex={-1} className="text-display-1 outline-none">
          {texte.fertigTitel}
        </h2>
        {sterne}
        <p className="max-w-text text-24 leading-snug">{texte.fertig[richtig] ?? ''}</p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={neueRunde}
            className="min-h-14 druck rounded-pill bg-gruen-950 px-7 text-20 font-bold text-weiss hover:bg-gruen-800"
          >
            {texte.nochEineRunde}
          </button>
          <button
            type="button"
            onClick={zurueck}
            className="min-h-14 druck rounded-pill border-2 border-gruen-950 px-7 text-20 font-bold text-gruen-950 hover:bg-gruen-950 hover:text-weiss"
          >
            {texte.andereUebung}
          </button>
        </div>
        {arten.includes('nachspuren') && blatt.zeichen.length ? (
          <button
            type="button"
            onClick={() => setAnsicht(true)}
            className="min-h-12 text-18 font-bold underline decoration-weiss decoration-2 underline-offset-6"
          >
            {texte.blatt.ansehen}
          </button>
        ) : null}
      </section>
    );
  }

  const kopf = (
    <div className="karalama-kopf flex flex-wrap items-center justify-between gap-3 border-b-2 border-tinte pb-4 lg:col-span-full">
      <span className="font-display text-20 font-bold md:text-24">{fuelle(texte.aufgabe, { nr: nr + 1, anzahl: aufgaben.length })}</span>
      {nurSpur ? null : sterne}
    </div>
  );
  const weiterTaste = (
    <button
      ref={weiterKnopf}
      type="button"
      onClick={weiter}
      className="min-h-14 druck justify-self-end rounded-pill bg-gruen-950 px-10 text-20 font-bold text-weiss hover:bg-gruen-800 lg:col-start-2"
    >
      {texte.weiter}
    </button>
  );

  if (a.art === 'nachspuren') {
    return (
      <section aria-labelledby="ueben-frage" className="karalama-tisch scroll-mt-4">
        {kopf}
        <Nachspuren
          key={nr}
          glyphe={daten.spur.find((s) => s.slug === a.ziel) ?? daten.spur[0]!}
          texte={texte}
          titel={titel}
          feld={feld}
          fertig={gespurt}
          gesperrt={phase !== 'frage'}
          streifen={
            nurSpur ? (
              <Streifen
                blatt={blatt}
                glyphen={glyphen}
                feld={feld}
                fliegt={phase === 'richtig'}
                name={fuelle(texte.blatt.zeile, { nr: zeile + 1, anzahl: BLATT.zeilen })}
                leer={texte.blatt.leer}
              />
            ) : null
          }
          weiter={weiterTaste}
        />
      </section>
    );
  }

  const frage =
    a.art === 'erkennen'
      ? texte.frageErkennen
      : a.art === 'zuordnen'
        ? `${texte.frageZuordnen} (${texte.formen[a.form]})`
        : texte.frageLesen;
  const loesung = a.optionen.find((o) => o.wert === a.ziel)?.text ?? a.ziel;

  return (
    <section
      aria-labelledby="ueben-frage"
      className="grid scroll-mt-4 gap-5 lg:grid-cols-2 lg:grid-rows-[auto_auto_1fr_auto_auto] lg:gap-x-12"
    >
      {kopf}
      <h2 id="ueben-frage" ref={titel} tabIndex={-1} className="text-30 text-balance outline-none md:text-display-2 lg:col-start-2">
        {frage}
      </h2>
      <p
        lang="ar"
        dir="rtl"
        className={`flex min-h-56 items-center justify-center rounded-lg pb-4 text-center text-[length:8rem] leading-[1.7] lg:col-start-1 lg:row-span-4 lg:row-start-2 lg:min-h-120 lg:text-[length:16rem] ${FLAECHE[a.art]}`}
      >
        {a.zeige}
      </p>
      <div className="grid grid-cols-2 content-start gap-3 lg:col-start-2">
        {a.optionen.map((o) => {
          const gewaehlt = wahl === o.wert;
          const loest = phase !== 'frage' && o.wert === a.ziel;
          const zustand =
            phase === 'frage'
              ? 'border-tinte bg-weiss hover:bg-gruen-950 hover:text-weiss'
              : loest
                ? 'border-gruen-700 bg-gruen-700 text-weiss'
                : gewaehlt
                  ? 'border-fehler bg-fehler-toenung text-fehler'
                  : 'border-linie bg-weiss text-tinte-3';
          return (
            <button
              key={o.wert}
              type="button"
              disabled={phase !== 'frage'}
              aria-pressed={gewaehlt}
              onClick={() => antworte(o.wert)}
              className={`min-h-20 druck rounded-lg border-2 px-3 font-display font-bold transition duration-(--dauer-rueckmeldung) md:min-h-28 ${zustand} ${
                a.art === 'zuordnen' ? 'text-48 leading-none' : 'text-30'
              }`}
            >
              <span lang={a.art === 'zuordnen' ? 'ar' : undefined}>{o.text}</span>
            </button>
          );
        })}
      </div>
      <div role="status" className="min-h-16 lg:col-start-2">
        {phase === 'richtig' ? (
          <p className="text-24 leading-snug font-bold text-gruen-800">{texte.richtig}</p>
        ) : phase === 'falsch' ? (
          <p className="text-24 leading-snug font-bold text-fehler">{fuelle(texte.falsch, { antwort: loesung })}</p>
        ) : null}
      </div>
      {phase !== 'frage' ? weiterTaste : null}
    </section>
  );
}
