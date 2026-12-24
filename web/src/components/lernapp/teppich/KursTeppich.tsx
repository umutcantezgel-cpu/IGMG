'use client';

import { ArrowDown, ArrowRight } from 'lucide-react';
import { type CSSProperties, type MouseEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { zahl, type Ziffern } from '@/lib/lernapp/format';
import { type Oberflaeche, richtung, type Sprache } from '@/lib/lernapp/kurse';
import type { Station } from '@/lib/lernapp/oberflaeche/kursverzeichnis';
import { breiteVon, Teppich, Webrahmen } from './Knuepfbild';
import { BAND, KELIM } from './muster';

type Text = { text: string; sprache?: Sprache };
export type Feld = { station: Station; kennung: string; thema: Text | null; stand: string };

/** Zur Station springen; steht sie noch nicht da (die Stationen folgen in Häppchen), einen Augenblick später. */
function springe(e: MouseEvent, nr: number) {
  if (document.getElementById(`einheit-${nr}`)) return;
  e.preventDefault();
  setTimeout(() => document.getElementById(`einheit-${nr}`)?.scrollIntoView(), 600);
}

const anders = (t: Text) => (t.sprache ? { lang: t.sprache, dir: richtung(t.sprache) } : {});

export type Anfang = {
  /** Adresse der Lektion; `null`, solange nur die Einheit bekannt ist (dann führt der Balken zu ihrer Station) */
  lektion: string | null;
  nummer: number;
  /** „Erste Lektion · Einheit 1“ */
  zeile: string;
  titel: Text;
  /** Thema der Einheit */
  einheit: Text | null;
};

/**
 * Startbalken (Welle 21): das Erste auf der Kursseite. Ein Tipp führt in die Lektion, die jetzt dran ist; daneben leise die Wege
 * zu Einstufung und Wiederholung. Ist der ganze Kurs geschafft, stehen nur sie da.
 */
export function Startbalken({ anfang, wege }: { anfang: Anfang | null; wege: ReactNode }) {
  const Pfeil = anfang?.lektion ? ArrowRight : ArrowDown;
  return (
    <div className="kursstart">
      {anfang ? (
        <a
          href={anfang.lektion ?? `#einheit-${anfang.nummer}`}
          onClick={anfang.lektion ? undefined : (e) => springe(e, anfang.nummer)}
          data-kursstart
          className="startbalken druck"
        >
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-16 font-bold md:text-18">{anfang.zeile}</span>
            <span
              {...anders(anfang.titel)}
              className="line-clamp-3 font-display text-24 leading-tight font-bold text-balance md:text-36 lg:text-48"
            >
              {anfang.titel.text}
            </span>
            {anfang.einheit ? (
              <span {...anders(anfang.einheit)} className="line-clamp-2 text-16 leading-snug md:text-18">
                {anfang.einheit.text}
              </span>
            ) : null}
          </span>
          <Pfeil aria-hidden className={`size-10 shrink-0 md:size-14 ${anfang.lektion ? 'rtl:rotate-180' : ''}`} />
        </a>
      ) : null}
      {wege}
    </div>
  );
}

/**
 * Teppich einer Stufe (ADR 0055): Jede Einheit ist ein Feld mit eigenem Motiv, jede geschaffte Lektion ein geknüpftes Stück,
 * der Rest liegt als Vorlage auf den Kettfäden. Er zeigt den Weg im Ganzen; angefangen wird darüber (`Startbalken`). Unter der
 * Maus nennt die Zeile neben der Stufe das Feld; ein Klick springt zur Station. Am Telefon wischt man über den Teppich, er
 * beginnt an der laufenden Einheit. Die Felder sind Abkürzungen für den Zeiger (dieselben Wege stehen als Liste darunter).
 */
export function KursTeppich({
  felder,
  name,
  ueberschriftId,
  marke,
  stand,
  ui,
  ziffern,
  geruest = false,
}: {
  felder: readonly Feld[];
  /** Name der Stufe */
  name: string;
  ueberschriftId: string;
  marke?: ReactNode;
  /** geschaffte Lektionen der ganzen Stufe */
  stand: string;
  ui: Oberflaeche;
  ziffern: Ziffern;
  /** nur der bespannte Webstuhl: Der Lernstand lädt noch */
  geruest?: boolean;
}) {
  const [unter, setUnter] = useState<number | null>(null);
  const lauf = useRef<HTMLDivElement>(null);
  const hier = useRef<HTMLAnchorElement>(null);
  const feld = unter === null ? null : felder[unter];
  const baender = felder.map(({ station: s }) => ({ nr: s.nummer, gesamt: s.einheit.lektionen, fertig: s.erledigt }));

  // Am Telefon passt der Teppich nicht ins Bild: Er beginnt bei der laufenden Einheit, sobald der Lernstand da ist
  useEffect(() => {
    const l = lauf.current;
    const k = hier.current;
    if (!geruest && l && k && l.scrollWidth > l.clientWidth)
      l.scrollLeft += k.getBoundingClientRect().x - l.getBoundingClientRect().x - l.clientWidth * 0.4;
  }, [geruest]);

  return (
    <div className="flex flex-col gap-3 md:gap-5">
      <div className="teppich-kopf">
        <h3 id={ueberschriftId} className="text-36 leading-none font-bold md:text-48">
          {name}
        </h3>
        {marke}
        <p className="teppich-zeile">
          {feld ? (
            <>
              {feld.kennung}
              {feld.thema ? (
                <>
                  {' · '}
                  <b {...anders(feld.thema)}>{feld.thema.text}</b>
                </>
              ) : null}
              {' · '}
              {feld.stand}
            </>
          ) : (
            stand
          )}
        </p>
      </div>
      <div ref={lauf} className="teppich-lauf" style={{ '--b': breiteVon(felder.length, true) } as CSSProperties}>
        <div className="teppich-ebene">
          <Webrahmen felder={felder.length} ab={felder[0]!.station.nummer} geknuepft={!geruest} />
          {geruest ? null : (
            <span className="absolute inset-x-0 top-0">
              <Teppich baender={baender} rand waechst />
            </span>
          )}
          <div className="absolute inset-0" onPointerLeave={() => setUnter(null)}>
            {felder.map(({ station: s }, i) => (
              <a
                key={s.einheit.schluessel}
                ref={s.aktuell ? hier : undefined}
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
        </div>
      </div>
    </div>
  );
}
