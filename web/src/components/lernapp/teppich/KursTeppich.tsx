'use client';

import { ArrowDown } from 'lucide-react';
import { type CSSProperties, type MouseEvent, useEffect, useRef, useState } from 'react';
import { zahl, type Ziffern } from '@/lib/lernapp/format';
import { type Oberflaeche, richtung, type Sprache } from '@/lib/lernapp/kurse';
import type { Station } from '@/lib/lernapp/oberflaeche/kursverzeichnis';
import { arbeitskante, breiteVon, Teppich } from './Knuepfbild';
import { BAND, KELIM } from './muster';

export type Feld = { station: Station; kennung: string; thema: { text: string; sprache: Sprache } | null; stand: string };

/** Zur Station springen; steht sie noch nicht da (die Stationen folgen in Häppchen), einen Augenblick später. */
function springe(e: MouseEvent, nr: number) {
  if (document.getElementById(`einheit-${nr}`)) return;
  e.preventDefault();
  setTimeout(() => document.getElementById(`einheit-${nr}`)?.scrollIntoView(), 600);
}

/**
 * Teppich einer Stufe (ADR 0055): Jede Einheit ist ein Feld mit eigenem Motiv, jede geschaffte Lektion ein geknüpftes Stück,
 * der Rest liegt als Vorlage auf den Kettfäden. Unter der Maus nennt die Zeile darüber das Feld; ein Klick springt zur
 * Station. Am Telefon wischt man über den Teppich, er beginnt an der Arbeitskante. Die Felder sind Abkürzungen für den
 * Zeiger (dieselben Wege stehen als Liste darunter); per Tastatur führt „Hier geht es weiter“ zur laufenden Einheit.
 */
export function KursTeppich({
  felder,
  name,
  ueberschriftId,
  marke,
  aktuell,
  ui,
  ziffern,
}: {
  felder: readonly Feld[];
  /** Name der Stufe */
  name: string;
  ueberschriftId: string;
  marke?: React.ReactNode;
  /** Text „Hier geht es weiter“ */
  aktuell: string;
  ui: Oberflaeche;
  ziffern: Ziffern;
}) {
  const [unter, setUnter] = useState<number | null>(null);
  const lauf = useRef<HTMLDivElement>(null);
  const kante = useRef<HTMLAnchorElement>(null);
  const hier = Math.max(
    0,
    felder.findIndex((f) => f.station.aktuell),
  );
  const feld = felder[unter ?? hier]!;
  const baender = felder.map(({ station: s }) => ({ nr: s.nummer, gesamt: s.einheit.lektionen, fertig: s.erledigt }));
  const rapporte = felder.length > 5 ? 2 : 1;

  // Am Telefon passt der Teppich nicht ins Bild: Er beginnt an der Arbeitskante
  useEffect(() => {
    const l = lauf.current;
    const k = kante.current;
    if (l && k && l.scrollWidth > l.clientWidth)
      l.scrollLeft += k.getBoundingClientRect().x - l.getBoundingClientRect().x - l.clientWidth * 0.4;
  }, []);

  return (
    <div className="teppich-buehne flex flex-col gap-6 overflow-clip md:gap-8">
      <div className="teppich-kopf grid items-end gap-x-12 gap-y-3 md:grid-cols-[auto_minmax(0,1fr)]">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <h3 id={ueberschriftId} className="text-buehne font-bold">
            {name}
          </h3>
          {marke}
        </div>
        <p className="flex min-h-22 flex-col justify-end gap-1 md:min-h-32 md:items-end md:text-end">
          <span className="text-18 text-gruen-100">
            {feld.kennung} · {feld.stand}
          </span>
          {feld.thema ? (
            <span
              lang={feld.thema.sprache}
              dir={richtung(feld.thema.sprache)}
              className="line-clamp-3 text-24 leading-tight font-bold text-balance md:text-30 lg:text-36"
            >
              {feld.thema.text}
            </span>
          ) : null}
        </p>
      </div>
      <div ref={lauf} className="teppich-lauf" style={{ '--b': breiteVon(felder.length, true) } as CSSProperties}>
        <div className="relative w-max pb-24">
          <Teppich baender={baender} rapporte={rapporte} rand waechst />
          <div className="absolute inset-0" onPointerLeave={() => setUnter(null)}>
            {felder.map(({ station: s }, i) => (
              <a
                key={s.einheit.schluessel}
                href={`#einheit-${s.nummer}`}
                tabIndex={-1}
                aria-hidden
                onClick={(e) => springe(e, s.nummer)}
                onPointerEnter={(e) => e.pointerType === 'mouse' && setUnter(i)}
                className="teppich-feld"
                style={{ '--ab': KELIM.length + i * (BAND + 1) } as CSSProperties}
              >
                <span className={s.aktuell ? 'bg-gold px-2 text-tinte' : ''}>{zahl(s.nummer, ui, ziffern)}</span>
              </a>
            ))}
          </div>
          <a
            ref={kante}
            href={`#einheit-${felder[hier]!.station.nummer}`}
            onClick={(e) => springe(e, felder[hier]!.station.nummer)}
            className={`teppich-kante ${hier > felder.length * 0.6 ? 'teppich-kante-vor' : ''}`}
            style={{ '--ab': arbeitskante(baender, true) } as CSSProperties}
          >
            {aktuell}
            <ArrowDown aria-hidden className="size-5" />
          </a>
        </div>
      </div>
    </div>
  );
}
