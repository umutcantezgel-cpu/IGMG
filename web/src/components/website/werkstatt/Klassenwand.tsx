'use client';

import '@/app/gestaltung/werkstatt.css';
import { Printer } from 'lucide-react';
import { type CSSProperties, type PointerEvent, useDeferredValue, useEffect, useId, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import {
  BLATT,
  type Klasse,
  KLASSEN,
  KLASSENBLATT,
  KLASSENRASTER,
  klassenwand,
  STRICH,
  type Stufe,
  type Wandblatt,
} from '@/lib/ornament/ausmalbuch';
import { stern } from '@/lib/ornament/stern';
import { GLASUREN } from '@/lib/ornament/werkstatt';
import { useInSicht } from '@/lib/zeit/useInSicht';
import type { Wand } from './teile';

export type KlassenTexte = {
  titel: string;
  text: string;
  zahl: string;
  mass: Record<Klasse, string>;
  /** „Vorschau: {zahl} Blätter, {spalten} nebeneinander, {reihen} übereinander“ */
  vorschau: string;
  hinweis: string;
  schritte: readonly string[];
  /** „{zahl} Blätter drucken“ */
  drucken: string;
  /** „Reihe {reihe}, Platz {platz}“ */
  ort: string;
  /** Kurze Anleitung auf jedem Blatt */
  schneiden: string;
  marke: string;
};

/** Halber Weg beim Wechsel der Größe: auseinander, tauschen, zusammen */
const HALB = 250;
const NUMMERNSTERN = stern(8, 23, 17.6);
/** Farben der Glasuren als geerbte Eigenschaften: Sie reichen durch `use` hindurch, Selektoren nicht. */
const BUNT = Object.fromEntries(GLASUREN.map((g, i) => [`--wandfarbe-${i}`, `var(--color-${g})`])) as CSSProperties;

/**
 * Klassenwand: Die eigene Wand wird ein großes Bild auf 12, 24 oder 48 Blättern, jedes Kind malt eines aus. Vorschau und
 * Druck zeigen dieselben Flächen (`use`), jedes Blatt durch seinen Ausschnitt der ganzen Wand. Berührte Blätter der Vorschau
 * heben sich, zeigen ihre Nummer und werden bunt. Gedruckt werden nur Linien; Namen fragt niemand ab.
 */
export function Klassenwand({
  wand,
  stufe,
  texte,
  druckt,
  beiDruck,
}: {
  wand: Wand;
  stufe: Stufe;
  texte: KlassenTexte;
  druckt: boolean;
  beiDruck: () => void;
}) {
  const id = useId();
  const [zahl, setZahl] = useState<Klasse>(24);
  /** Die Wand, die gerade hängt; beim Wechsel folgt sie der Wahl, wenn die Blätter auseinander sind */
  const [steht, setSteht] = useState<Klasse>(24);
  const [vorn, setVorn] = useState<number | null>(null);
  const [bunt, setBunt] = useState<readonly number[]>([]);
  const uhr = useRef(0);
  const platz = useRef<HTMLDivElement>(null);
  /** Bis zu 48 Zeichnungen: erst rechnen, wenn sie gleich zu sehen sind. Der Platz dafür steht schon. */
  const nah = useInSicht(platz, '500px');
  const ruhig = useDeferredValue(wand);
  const blaetter = useMemo(() => (nah ? klassenwand(ruhig, steht, stufe) : []), [nah, ruhig, steht, stufe]);
  const { spalten, reihen } = KLASSENRASTER[steht];

  useEffect(() => () => window.clearTimeout(uhr.current), []);

  function haenge(neu: Klasse) {
    window.clearTimeout(uhr.current);
    setSteht(neu);
    setVorn(null);
    setBunt([]);
  }
  function waehle(neu: Klasse) {
    window.clearTimeout(uhr.current);
    setZahl(neu);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) haenge(neu);
    else uhr.current = window.setTimeout(() => haenge(neu), HALB);
  }
  function beruehre(e: PointerEvent<HTMLDivElement>) {
    const nr = Number((e.target as Element).closest('[data-nr]')?.getAttribute('data-nr'));
    if (!nr || nr === vorn) return;
    setVorn(nr);
    setBunt((l) => (l.includes(nr) ? l : [...l, nr]));
  }
  function drucke() {
    // Die Seiten entstehen erst jetzt und müssen stehen, bevor der Druckdialog die Seite liest
    flushSync(() => {
      if (steht !== zahl) haenge(zahl);
      beiDruck();
    });
    window.print();
  }

  return (
    <section aria-labelledby={`${id}-titel`} className="klassenwand">
      <div className="klassenwand-kopf flex flex-col gap-4">
        <h3 id={`${id}-titel`} className="text-display-2 font-bold text-balance">
          {texte.titel}
        </h3>
        <p className="max-w-text text-20 leading-einleitung text-pretty">{texte.text}</p>
      </div>

      <fieldset className="klassenwand-wahl">
        <legend className="mb-3 text-20 font-bold">{texte.zahl}</legend>
        <div className="grid max-w-96 grid-cols-3 gap-2">
          {KLASSEN.map((k) => (
            <label
              key={k}
              className="flex min-h-14 cursor-pointer items-center justify-center rounded-pill border-2 border-tinte text-24 font-bold transition-colors duration-(--dauer-rueckmeldung) hover:bg-papier/50 has-checked:bg-gruen-950 has-checked:text-weiss has-focus-visible:outline-3 has-focus-visible:outline-offset-2"
            >
              <input type="radio" name={`${id}-zahl`} checked={zahl === k} onChange={() => waehle(k)} className="sr-only" />
              {k}
            </label>
          ))}
        </div>
        <p className="mt-3 text-18" role="status">
          {texte.mass[zahl]}
        </p>
      </fieldset>

      <figure className="klassenwand-bild">
        <svg aria-hidden="true" width={0} height={0} className="absolute">
          <defs>
            {blaetter.map((b) => (
              <g key={b.nr} id={`${id}-${b.nr}`}>
                {b.flaechen.map((f) => (
                  <path
                    key={`${f.lage}-${f.farbe}`}
                    d={f.d}
                    className="klassenwand-feld"
                    style={{ fill: `var(--wandfarbe-${f.farbe}, #fff)` }}
                  />
                ))}
              </g>
            ))}
          </defs>
        </svg>
        <div ref={platz} className="klassenwand-platz">
          <div
            role="img"
            aria-label={texte.vorschau
              .replace('{zahl}', String(steht))
              .replace('{spalten}', String(spalten))
              .replace('{reihen}', String(reihen))}
            data-taglicht
            data-auf={zahl === steht ? undefined : ''}
            onPointerOver={beruehre}
            onPointerLeave={(e) => (e.pointerType === 'mouse' ? setVorn(null) : undefined)}
            className="klassenwand-tafel"
            style={{ '--spalten': spalten, '--reihen': reihen } as CSSProperties}
          >
            {blaetter.map((b) => (
              <div
                key={`${steht}-${b.nr}`}
                data-nr={b.nr}
                data-vorn={vorn === b.nr ? '' : undefined}
                className="klassenwand-blatt"
                style={
                  {
                    '--zug-x': b.spalte - (spalten - 1) / 2,
                    '--zug-y': b.reihe - (reihen - 1) / 2,
                    ...(bunt.includes(b.nr) ? BUNT : null),
                  } as CSSProperties
                }
              >
                <svg viewBox={ausschnitt(b, 0, 0)} aria-hidden="true" className="stroke-tinte" strokeLinejoin="round">
                  <use href={`#${id}-${b.nr}`} />
                </svg>
                <svg viewBox="-24 -24 48 48" aria-hidden="true" className="klassenwand-nummer">
                  <path d={NUMMERNSTERN} className="fill-gruen-950" />
                  <text y={6.5} fontSize={18} textAnchor="middle" className="fill-weiss font-bold">
                    {b.nr}
                  </text>
                </svg>
              </div>
            ))}
          </div>
        </div>
        <figcaption className="mt-4 text-18 text-pretty">{texte.hinweis}</figcaption>
      </figure>

      <div className="klassenwand-weg flex flex-col gap-6">
        <ol className="flex flex-col">
          {texte.schritte.map((s, i) => (
            <li key={s} className="flex gap-4 border-t-2 border-tinte py-3 text-18 text-pretty">
              <span aria-hidden="true" className="w-5 shrink-0 text-24 leading-tight font-bold">
                {i + 1}
              </span>
              {s}
            </li>
          ))}
        </ol>
        <button
          type="button"
          onClick={drucke}
          className="inline-flex min-h-14 druck cursor-pointer items-center justify-center gap-2.5 rounded-pill bg-gruen-950 px-8 text-20 font-bold text-weiss transition-colors duration-(--dauer-rueckmeldung) hover:bg-gruen-800 md:self-start"
        >
          <Printer aria-hidden className="size-5" />
          {texte.drucken.replace('{zahl}', String(zahl))}
        </button>
      </div>

      {druckt
        ? blaetter.map((b) => (
            <div key={b.nr} className="klassenwand-seite">
              <Druckblatt blatt={b} von={steht} quelle={`${id}-${b.nr}`} stufe={stufe} texte={texte} />
            </div>
          ))
        : null}
    </section>
  );
}

/** Fenster auf die ganze Wand: ein Blatt, rechts und unten um den Klebestreifen länger */
const ausschnitt = (b: Wandblatt, rechts: number, unten: number) =>
  `${b.spalte * KLASSENBLATT.b} ${b.reihe * KLASSENBLATT.h} ${KLASSENBLATT.b + rechts} ${KLASSENBLATT.h + unten}`;

/** Eine Seite A4 in Millimetern: Bild, Schnittmarken, Nummer, kurze Anleitung und Lageplan */
function Druckblatt({
  blatt,
  von,
  quelle,
  stufe,
  texte,
}: {
  blatt: Wandblatt;
  von: Klasse;
  quelle: string;
  stufe: Stufe;
  texte: KlassenTexte;
}) {
  const { spalten, reihen } = KLASSENRASTER[von];
  const { x, y, b, h, kleben } = KLASSENBLATT;
  // Am Rand der Wand gibt es kein Nachbarblatt und darum keinen Streifen
  const rechts = blatt.spalte < spalten - 1 ? kleben : 0;
  const unten = blatt.reihe < reihen - 1 ? kleben : 0;
  const [x1, y1] = [x + b, y + h];
  const ph = 15 / reihen;
  const pb = (ph * b) / h;
  const px = x1 - pb * spalten;
  return (
    <svg viewBox={`0 0 ${BLATT.b} ${BLATT.h}`} aria-hidden="true" data-taglicht>
      <svg
        x={x}
        y={y}
        width={b + rechts}
        height={h + unten}
        viewBox={ausschnitt(blatt, rechts, unten)}
        strokeWidth={STRICH[stufe]}
        strokeLinejoin="round"
        className="stroke-tinte"
      >
        <use href={`#${quelle}`} />
      </svg>
      <path
        d={[x, x1].map((m) => `M${m} 4V10M${m} ${y1 + 6.5}v6`).join('') + [y, y1].map((m) => `M4 ${m}H10M${x1 + 6.5} ${m}h6`).join('')}
        strokeWidth={0.25}
        className="stroke-tinte"
      />
      <g className="fill-tinte">
        <text x={x} y={289} fontSize={15} className="font-display font-bold">
          {blatt.nr}
        </text>
        <text x={x + 22} y={281} fontSize={4.6} className="font-bold">
          {texte.ort.replace('{reihe}', String(blatt.reihe + 1)).replace('{platz}', String(blatt.spalte + 1))}
        </text>
        <text x={x + 22} y={286} fontSize={3.4}>
          {texte.schneiden}
        </text>
        <text x={x + 22} y={290.5} fontSize={3.4}>
          {texte.marke}
        </text>
      </g>
      <g strokeWidth={0.25} className="stroke-tinte">
        {Array.from({ length: von }, (_, i) => (
          <rect
            key={i}
            x={(px + (i % spalten) * pb).toFixed(2)}
            y={(275.5 + Math.floor(i / spalten) * ph).toFixed(2)}
            width={pb.toFixed(2)}
            height={ph.toFixed(2)}
            className={i + 1 === blatt.nr ? 'fill-tinte' : 'fill-none'}
          />
        ))}
      </g>
    </svg>
  );
}
