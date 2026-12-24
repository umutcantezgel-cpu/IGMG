'use client';

import '@/app/gestaltung/stundenschluss.css';
import { type ReactNode, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { kurve, RUECKMELDUNG, ruhig, WECHSEL } from '@/lib/gestaltung/takt';
import { klassen } from '@/lib/klassen';
import { abonniereMerkzettel, entfalte, liesMerkzettel, type Punkt, schreibeMerkzettel } from '@/lib/lernen/stundenschluss';

export type Schlusszeile = {
  punkt: Punkt;
  /** Steht schon in der Datenbank */
  da: boolean;
  /** Name der Sache als Verweis dorthin */
  weg: ReactNode;
  /** „Heute keine“: zählt genauso; `ganz` ist der Name für Vorleseprogramme */
  ohne?: { wort: string; ganz: string };
};

const nie = () => () => {};
/** So lange dauern die Flügel; so lange wartet das Häkchen, wenn man eben erst auf die Seite kommt (Seitenwechsel) */
const FLUEGEL = 600;
const ANKUNFT = 420;
/** Winkel der Flügel: je Antwort einen Spalt weiter, zuletzt ganz auf. Etwas über den rechten Winkel hinaus, sonst steht der Flügel im Weg. */
const winkel = (fertig: number, von: number) => (fertig >= von ? 94 : fertig && 5 + fertig * 8);
/** Dreht sich der Flügel aus dem Licht, wird er dunkler */
const dunkel = (grad: number) => grad / 240;
const SEITEN = [
  { seite: 'links', dreh: 1 },
  { seite: 'rechts', dreh: -1 },
] as const;

/**
 * Abschluss der Stunde am Fuß des Tagesblatts (Welle 28): bis zu drei Zeilen, jede führt genau dorthin, wo noch etwas fehlt. In den
 * Hanen von Antalya ging morgens das Tor erst auf, wenn jeder gesagt hatte, dass von seiner Ware nichts fehlt; so stehen hier zwei
 * Flügel, die mit jeder Antwort einen Spalt weiter aufgehen, und hinter ihnen der nächste Termin. Es sperrt nichts und erinnert nur.
 *
 * Gezeichnet wird ein Häkchen nur beim ersten Mal auf diesem Gerät und erst, wenn es zu sehen ist; wer die Seite neu lädt, sieht den
 * Stand sofort. `vorbei`: Die Stunde war an einem früheren Tag. Ist sie erledigt und das Tor einmal aufgegangen, bleibt es weg.
 */
export function Stundenschluss({
  termin,
  vorbei,
  tag,
  zeilen,
  titel,
  fertig,
  zustand,
  dahinter,
  holz,
}: {
  termin: string;
  vorbei: boolean;
  /** Tag der Stunde, wenn es nicht der des Blatts ist */
  tag?: string;
  zeilen: Schlusszeile[];
  titel: string;
  fertig: string;
  zustand: { da: string; offen: string };
  dahinter: ReactNode;
  /** Muster eines Flügels */
  holz: ReactNode;
}) {
  const imBrowser = useSyncExternalStore(
    nie,
    () => true,
    () => false,
  );
  const zettel = entfalte(
    useSyncExternalStore(
      abonniereMerkzettel,
      () => liesMerkzettel(termin),
      () => '',
    ),
  );
  const [ebenAuf, setEbenAuf] = useState(false);
  const huelle = useRef<HTMLElement>(null);
  const geladen = useRef(false);
  const getippt = useRef(false);
  const steht = (z: Schlusszeile) => z.da || zettel.ohne.includes(z.punkt);
  const da = zeilen.filter(steht).map((z) => z.punkt);
  const auf = da.length === zeilen.length;
  const fertigePunkte = da.join(' ');
  const anzahl = zeilen.length;

  useLayoutEffect(() => {
    const e = huelle.current;
    // Die geladene Seite ist schon zu sehen: Ihr Stand gilt, gezeichnet wird erst, was danach dazukommt
    if (!imBrowser) {
      geladen.current = true;
      return;
    }
    const jetzt = fertigePunkte.split(' ').filter(Boolean) as Punkt[];
    const vorher = entfalte(liesMerkzettel(termin)).gesehen;
    const neu = jetzt.filter((p) => !vorher.includes(p));
    if (geladen.current || !e) {
      geladen.current = false;
      if (neu.length) schreibeMerkzettel(termin, { gesehen: jetzt });
      return;
    }
    if (!neu.length && vorher.every((p) => jetzt.includes(p))) return;

    const gang: Animation[] = [];
    if (!ruhig()) {
      const easing = kurve();
      const warten = getippt.current ? 0 : ANKUNFT;
      neu.forEach((p, i) => {
        const takt = { delay: warten + i * RUECKMELDUNG, easing, fill: 'backwards' as const };
        const marke = e.querySelector(`[data-punkt="${p}"] .schluss-haken`);
        const strich = marke?.querySelector('path');
        if (marke) gang.push(marke.animate({ scale: [0, 1] }, { ...takt, duration: WECHSEL }));
        if (strich) gang.push(strich.animate({ strokeDasharray: [1, 1], strokeDashoffset: [1, 0] }, { ...takt, duration: WECHSEL }));
      });
      const takt = {
        delay: neu.length ? warten + (neu.length - 1) * RUECKMELDUNG + WECHSEL / 2 : 0,
        duration: FLUEGEL,
        easing,
        fill: 'backwards' as const,
      };
      const [alt, ziel] = [winkel(vorher.length, anzahl), winkel(jetzt.length, anzahl)];
      for (const { seite, dreh } of SEITEN)
        for (const f of e.querySelectorAll(`.schlusstor-fluegel[data-seite="${seite}"]`)) {
          gang.push(f.animate({ rotate: [`y ${alt * dreh}deg`, `y ${ziel * dreh}deg`] }, takt));
          const schatten = f.querySelector('.schlusstor-schatten');
          if (schatten) gang.push(schatten.animate({ opacity: [dunkel(alt), dunkel(ziel)] }, takt));
        }
      // Die Schrift kommt erst, wenn die Flügel sie nicht mehr zerschneiden
      const dahinten = e.querySelector('.schlusstor-dahinter[data-auf]');
      if (dahinten) gang.push(dahinten.animate({ opacity: [0, 1] }, { ...takt, delay: takt.delay + FLUEGEL / 4, duration: WECHSEL }));
      for (const g of gang) g.pause();
    }
    const sieht = new IntersectionObserver(
      ([z]) => {
        if (!z?.isIntersecting) return;
        sieht.disconnect();
        for (const g of gang) g.play();
        getippt.current = false;
        setEbenAuf(jetzt.length === anzahl);
        schreibeMerkzettel(termin, { gesehen: jetzt });
      },
      { threshold: 0.5 },
    );
    sieht.observe(e);
    return () => {
      sieht.disconnect();
      for (const g of gang) g.cancel();
    };
  }, [imBrowser, termin, fertigePunkte, anzahl]);

  // Erledigt und schon gesehen: Eine Stunde von gestern verabschiedet sich mit dem Tor
  if (vorbei && auf && !ebenAuf && (!imBrowser || da.every((p) => zettel.gesehen.includes(p)))) return null;

  function antworte(punkt: Punkt) {
    getippt.current = true;
    const { ohne } = zettel;
    schreibeMerkzettel(termin, { ohne: ohne.includes(punkt) ? ohne.filter((p) => p !== punkt) : [...ohne, punkt] });
  }

  return (
    <section ref={huelle} id="abschluss" aria-labelledby="abschluss-titel" className="stundenschluss">
      <div className="min-w-0">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <h3 id="abschluss-titel" className="text-20 leading-tight font-bold md:text-24">
            {auf ? fertig : titel}
          </h3>
          {tag ? <p className="text-16 text-tinte-2">{tag}</p> : null}
        </div>
        <ul className="mt-2 divide-y divide-linie">
          {zeilen.map((z) => (
            <li key={z.punkt} data-punkt={z.punkt} data-da={steht(z) ? '' : undefined} className="schluss-zeile">
              <span aria-hidden className="schluss-marke">
                {steht(z) ? (
                  <svg viewBox="0 0 24 24" className="schluss-haken">
                    <path
                      d="M5 12.5l4.5 4.5L19 7.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      pathLength={1}
                    />
                  </svg>
                ) : null}
              </span>
              <span className="sr-only">{steht(z) ? zustand.da : zustand.offen}: </span>
              {z.weg}
              {z.ohne && !z.da ? (
                <button
                  type="button"
                  aria-label={z.ohne.ganz}
                  aria-pressed={steht(z)}
                  onClick={() => antworte(z.punkt)}
                  className={klassen(
                    'relative z-1 min-h-12 druck cursor-pointer rounded-pill border-2 px-3 text-16 leading-tight font-bold transition-colors duration-(--dauer-rueckmeldung) hover:border-gruen-950',
                    steht(z) ? 'border-minze bg-minze text-tinte' : 'border-rand text-tinte',
                  )}
                >
                  {z.ohne.wort}
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
      <div className="schlusstor">
        <div className="schlusstor-licht">
          {/* Steht immer da, damit das Tor nicht wächst; zu sehen und zu hören ist es erst, wenn das Tor offen ist */}
          <div aria-live="polite" data-auf={auf ? '' : undefined} className="schlusstor-dahinter">
            {dahinter}
          </div>
          {SEITEN.map(({ seite, dreh }) => (
            <span
              key={seite}
              aria-hidden
              data-seite={seite}
              className="schlusstor-fluegel"
              style={{ rotate: `y ${winkel(da.length, anzahl) * dreh}deg` }}
            >
              <span className="schlusstor-feld">{holz}</span>
              <span className="schlusstor-ring" />
              <span className="schlusstor-schatten" style={{ opacity: dunkel(winkel(da.length, anzahl)) }} />
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
