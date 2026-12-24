'use client';

import { type CSSProperties, type PointerEvent, useId, useMemo, useRef, useState } from 'react';
import { glypheVon, Schreibweg } from '@/components/website/elifbe/Schreibweg';
import type { Buchstabe } from '@/lib/elifbe/alphabet';
import { bewerteSpur } from '@/lib/elifbe/uebung';
import { anfang, schreibweg } from '@/lib/elifbe/zuege';
import { formatiere, type Werte, type Ziffern } from '@/lib/lernapp/format';
import type { UiSprache, WeitereTexte } from '../typen';

type Punkt = [number, number];

/** Rand um den Buchstaben: Platz für den grünen Anfangspunkt und den Finger */
const RAND = 110;

/** Ausschnitt dicht am Buchstaben: So steht er im Feld so groß wie möglich; kleine Buchstaben bleiben erkennbar kleiner. */
function nah(box: readonly number[]): [number, number, number, number] {
  const [x1 = 0, y1 = 0, x2 = 0, y2 = 0] = box;
  const breite = Math.max(820, x2 - x1 + 2 * RAND);
  const hoehe = Math.max(700, Math.max(y2, 40) - y1 + 2 * RAND);
  return [Math.round((x1 + x2 - breite) / 2), Math.round((y1 + Math.max(y2, 40) - hoehe) / 2), breite, hoehe];
}

/** Mitte und Größe eines Punkts oder Zeichens aus den Koordinaten seines Zugs */
function lage({ d, breite }: { d: string; breite: number }): [number, number, number] {
  const z = [...d.matchAll(/-?\d+(?:\.\d+)?/g)].map(Number);
  const spanne = (werte: number[]) => [Math.min(...werte), Math.max(...werte)] as const;
  const [x1, x2] = spanne(z.filter((_, i) => i % 2 === 0));
  const [y1, y2] = spanne(z.filter((_, i) => i % 2 === 1));
  return [(x1 + x2) / 2, (y1 + y2) / 2, Math.max(x2 - x1, y2 - y1) + 1.6 * breite];
}

/**
 * Nachspuren im Vorkurs Arabisch (PLAN §4.4, B-17): In der Zeile darüber zeigt der Schreibweg der Elifbe-Seiten
 * (`Schreibweg.tsx`), wie der Buchstabe entsteht; dann wird Zug für Zug vom grünen Punkt aus nachgespurt (tolerant,
 * `bewerteSpur` aus `lib/elifbe/uebung.ts`, wie `/elifbe/ueben`) und zuletzt jeder Punkt mit einem Tipp gesetzt. Ziehen ist nie
 * nötig (WCAG 2.5.1, 2.5.7): Der Anfangspunkt ist ein Knopf, der den Zug mit der Taste zeichnet, und „Ich habe ihn auf Papier
 * geschrieben“ steht immer da. Das Feld rechnet seine Höhe aus dem Schirm (`spurrahmen`), ein Finger zeichnet, zwei rollen.
 * Eigener Chunk mit Glyphen und Zügen.
 */
export default function Nachspuren({
  buchstabe,
  name,
  texte,
  sprache,
  ziffern,
  gesperrt,
  fertig,
}: {
  buchstabe: Buchstabe;
  name: string;
  texte: WeitereTexte['aufgaben2']['schriftAr'];
  sprache: UiSprache;
  ziffern: Ziffern;
  gesperrt: boolean;
  fertig: (spur: 'gezeichnet' | 'papier') => void;
}) {
  const id = useId().replace(/[^a-zA-Z0-9-]/g, '');
  const glyphe = glypheVon(buchstabe.slug);
  const weg = useMemo(() => schreibweg(buchstabe), [buchstabe]);
  /** erst die Züge, dann die Punkte */
  const [schritt, setSchritt] = useState(0);
  const [spur, setSpur] = useState<Punkt[]>([]);
  const [fast, setFast] = useState(false);
  const svg = useRef<SVGSVGElement>(null);
  const pfad = useRef<SVGPathElement>(null);
  const zeichnet = useRef(false);
  if (!glyphe) return null;
  const [vx, vy, vb, vh] = nah(glyphe.box);
  const zuege = weg.zuege.length;
  const punkte = weg.punkte.length;
  const aktuell = weg.zuege[schritt];
  const punktNr = schritt - zuege;
  const punkt = weg.punkte[punktNr];
  const alles = schritt >= zuege + punkte;
  const stelle = aktuell ? [...anfang(aktuell.d), 0] : punkt ? lage(punkt) : null;
  const f = (vorlage: string, werte?: Werte) => formatiere(vorlage, werte, sprache, ziffern);
  const auftrag = alles
    ? texte.geschafft
    : fast
      ? texte.nochmal
      : aktuell
        ? f(texte.zugNr, { nr: schritt + 1, anzahl: zuege })
        : punkte > 1
          ? f(texte.punktNr, { nr: punktNr + 1, anzahl: punkte })
          : buchstabe.punkte.anzahl
            ? texte.punkt
            : texte.zeichenSetzen;

  function ort(e: PointerEvent<SVGSVGElement>): Punkt | null {
    const m = svg.current?.getScreenCTM();
    if (!m) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return [p.x, p.y];
  }

  function naechster() {
    setFast(false);
    setSchritt(schritt + 1);
    if (schritt + 1 >= zuege + punkte) fertig('gezeichnet');
  }

  function los(e: PointerEvent<SVGSVGElement>) {
    if (gesperrt || !aktuell || !e.isPrimary) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    zeichnet.current = true;
    setFast(false);
    const p = ort(e);
    setSpur(p ? [p] : []);
  }

  function bewege(e: PointerEvent<SVGSVGElement>) {
    if (!zeichnet.current) return;
    const p = ort(e);
    if (p) setSpur((s) => [...s, p]);
  }

  /** Der Browser hat übernommen (zwei Finger rollen): kein Versuch */
  function abbruch() {
    zeichnet.current = false;
    setSpur([]);
  }

  function ende() {
    const linie = pfad.current;
    if (!zeichnet.current || !aktuell || !linie) return;
    abbruch();
    const laenge = linie.getTotalLength();
    const proben: Punkt[] = Array.from({ length: 40 }, (_, i) => {
      const q = linie.getPointAtLength((laenge * i) / 39);
      return [q.x, q.y];
    });
    if (bewerteSpur(spur, proben, Math.max(70, aktuell.breite * 0.7)).ok) naechster();
    else setFast(true);
  }

  const maske = { maskUnits: 'userSpaceOnUse' as const, x: vx, y: vy, width: vb, height: vh };
  const kopien = glyphe.punkte.map((p) => <path key={p} d={p} />);
  return (
    <div className="spurpaar">
      <div className="lerntafel spurtafel">
        <Schreibweg buchstabe={buchstabe} id={`${id}-weg`} bild={name} ton="dunkel" eng className="spurbild" />
        <p className={`text-18 leading-snug font-bold md:text-24 ${fast ? 'text-gold' : ''}`} aria-live="off">
          {auftrag}
        </p>
      </div>
      <div data-taglicht className={`spurrahmen ${alles ? 'spurrahmen-fertig' : ''}`}>
        <svg
          ref={svg}
          viewBox={`${vx} ${vy} ${vb} ${vh}`}
          role="img"
          aria-label={f(texte.zeichenfeld, { name })}
          className="spurfeld select-none"
          onPointerDown={los}
          onPointerMove={bewege}
          onPointerUp={ende}
          onPointerCancel={abbruch}
        >
          <defs>
            <mask id={`${id}-m`} {...maske}>
              <g fill="none" className="stroke-weiss" strokeLinecap="round" strokeLinejoin="round">
                {weg.zuege.slice(0, schritt).map((z) => (
                  <path key={z.d} d={z.d} strokeWidth={z.breite} />
                ))}
              </g>
            </mask>
            <mask id={`${id}-p`} {...maske}>
              <g fill="none" className="stroke-weiss" strokeLinecap="round" strokeLinejoin="round">
                {weg.punkte.slice(0, Math.max(0, punktNr)).map((z) => (
                  <path key={z.d} d={z.d} strokeWidth={z.breite} />
                ))}
              </g>
            </mask>
          </defs>
          <line x1={vx} x2={vx + vb} y1="0" y2="0" className="stroke-linie" strokeWidth={6} strokeDasharray="24 18" />
          <g className="fill-linie">
            <path d={glyphe.rumpf} />
            {kopien}
          </g>
          <path d={glyphe.rumpf} mask={`url(#${id}-m)`} className="fill-gruen-950" />
          <g mask={`url(#${id}-p)`} className="fill-gold">
            {kopien}
          </g>
          {aktuell ? (
            <>
              <path
                ref={pfad}
                d={aktuell.d}
                fill="none"
                className="stroke-gruen-700"
                strokeWidth={10}
                strokeDasharray="28 30"
                strokeLinecap="round"
              />
              <circle cx={stelle?.[0]} cy={stelle?.[1]} r={46} className="fill-gruen-700 stroke-weiss" strokeWidth={10} />
            </>
          ) : null}
          {spur.length > 1 ? (
            <polyline
              points={spur.map((p) => p.join(',')).join(' ')}
              fill="none"
              className="stroke-gruen-800"
              strokeWidth={34}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={0.55}
            />
          ) : null}
        </svg>
        {stelle && !gesperrt ? (
          <button
            type="button"
            aria-label={aktuell ? f(texte.zugZeigen, { nr: schritt + 1 }) : auftrag}
            onClick={naechster}
            className={`spurstelle ${aktuell ? 'spurstelle-zug' : ''}`}
            style={
              {
                '--x': (stelle[0] ?? 0) - vx - vb / 2,
                '--y': (stelle[1] ?? 0) - vy - vh / 2,
                '--breite': vb,
                '--hoehe': vh,
                '--gross': stelle[2],
              } as CSSProperties
            }
          />
        ) : null}
      </div>
      <div className="spurfuss">
        <p className="text-16 leading-snug text-pretty text-tinte-2">{texte.vorschlag}</p>
        {!alles && !gesperrt ? (
          <button
            type="button"
            onClick={() => fertig('papier')}
            className="min-h-12 druck rounded-pill border-2 border-gruen-950 bg-weiss px-5 text-18 font-bold text-gruen-950 hover:bg-gruen-950 hover:text-weiss"
          >
            {texte.papier}
          </button>
        ) : null}
      </div>
    </div>
  );
}
