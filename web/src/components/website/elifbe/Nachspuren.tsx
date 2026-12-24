'use client';

import '@/app/gestaltung/karalama.css';
import { type PointerEvent, type ReactNode, type RefObject, useEffect, useRef, useState } from 'react';
import { FEDER, glaette, type Punkt, rohrstrich } from '@/lib/elifbe/karalama';
import { bewerteSpur } from '@/lib/elifbe/uebung';
import { fuelle, type SpurGlyphe, type UebenTexte } from './uebenTypen';

/** So lange zeichnet die Seite einen Zug vor (ms), wie `--dauer-geste` */
const VORMACHEN = 480;

/**
 * Nachspuren mit Zeiger oder Finger (tolerant, `bewerteSpur`): Zug für Zug vom grünen Punkt aus. Es schreibt eine schräge Feder; ein
 * angenommener Zug bleibt in der eigenen Handschrift über der weißen Vorlage stehen. „Zug für mich zeichnen“ macht den Zug vor und zählt
 * genauso: der Weg für Tastatur, Schalter und alle, die nicht ziehen können (WCAG 2.5.1 und 2.5.7).
 */
export function Nachspuren({
  glyphe,
  texte,
  titel,
  feld,
  fertig,
  gesperrt,
  streifen,
  weiter,
}: {
  glyphe: SpurGlyphe;
  texte: UebenTexte;
  titel: RefObject<HTMLHeadingElement | null>;
  feld: RefObject<SVGSVGElement | null>;
  /** Mit den eigenen Zügen, oder `null`, wenn der Buchstabe übersprungen wurde */
  fertig: (zuege: number[][] | null) => void;
  gesperrt: boolean;
  streifen: ReactNode;
  weiter: ReactNode;
}) {
  const [eigene, setEigene] = useState<number[][]>([]);
  const [fast, setFast] = useState<{ nr: number; d: string }>({ nr: 0, d: '' });
  const [zeigt, setZeigt] = useState(false);
  const pfad = useRef<SVGPathElement>(null);
  const tinte = useRef<SVGPathElement>(null);
  const spur = useRef<Punkt[]>([]);
  const zeiger = useRef<number | null>(null);
  const bildfolge = useRef(0);
  const nr = eigene.length;
  const zug = glyphe.zuege[nr];
  const start = /^M(-?[\d.]+)[ ,](-?[\d.]+)/.exec(zug?.d ?? '');

  useEffect(() => () => cancelAnimationFrame(bildfolge.current), []);

  /** Die Feder schreibt am Zustand vorbei direkt ins Bild: So bleibt sie auch auf einem langsamen Telefon unter dem Finger */
  function schreibe(p: readonly Punkt[]) {
    const z = p.length === 1 ? [...p[0]!, ...p[0]!].map(Math.round) : glaette(p);
    tinte.current?.setAttribute('d', rohrstrich(z));
  }

  function proben(): Punkt[] {
    const el = pfad.current;
    if (!el) return [];
    const laenge = el.getTotalLength();
    return Array.from({ length: 40 }, (_, i) => {
      const q = el.getPointAtLength((laenge * i) / 39);
      return [q.x, q.y];
    });
  }

  function nimm(p: readonly Punkt[]) {
    const alle = [...eigene, glaette(p)];
    tinte.current?.setAttribute('d', '');
    setEigene(alle);
    setFast((f) => ({ nr: f.nr, d: '' }));
    if (alle.length >= glyphe.zuege.length) fertig(alle);
  }

  function sammle(e: PointerEvent<SVGSVGElement>) {
    const m = e.currentTarget.getScreenCTM()?.inverse();
    if (!m) return;
    const alle = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const { clientX, clientY } of alle.length ? alle : [e]) {
      const p = new DOMPoint(clientX, clientY).matrixTransform(m);
      spur.current.push([p.x, p.y]);
    }
    schreibe(spur.current);
  }

  function los(e: PointerEvent<SVGSVGElement>) {
    if (gesperrt || zeigt || !zug || zeiger.current !== null || e.button) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    zeiger.current = e.pointerId;
    spur.current = [];
    sammle(e);
  }

  function bewege(e: PointerEvent<SVGSVGElement>) {
    if (zeiger.current === e.pointerId) sammle(e);
  }

  function ende(e: PointerEvent<SVGSVGElement>) {
    if (zeiger.current !== e.pointerId || !zug) return;
    zeiger.current = null;
    if (bewerteSpur(spur.current, proben(), Math.max(70, zug.breite * 0.7)).ok) return nimm(spur.current);
    // Der Zug verblasst, statt plötzlich zu fehlen. Erst lesen, dann leeren: React rechnet den neuen Zustand oft erst später aus
    const d = tinte.current?.getAttribute('d') ?? '';
    setFast((f) => ({ nr: f.nr + 1, d }));
    tinte.current?.setAttribute('d', '');
  }

  function macheVor() {
    const p = proben();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return nimm(p);
    setZeigt(true);
    const beginn = performance.now();
    const bild = (jetzt: number) => {
      const n = Math.ceil(((jetzt - beginn) / VORMACHEN) * p.length);
      if (n >= p.length) {
        setZeigt(false);
        return nimm(p);
      }
      schreibe(p.slice(0, Math.max(1, n)));
      bildfolge.current = requestAnimationFrame(bild);
    };
    bildfolge.current = requestAnimationFrame(bild);
  }

  const feder = { strokeWidth: FEDER.kante, strokeLinejoin: 'round' as const };
  const knopf =
    'min-h-12 cursor-pointer text-18 font-bold text-gruen-800 underline decoration-minze decoration-2 underline-offset-6 hover:decoration-gruen-800';

  return (
    <>
      <h2 id="ueben-frage" ref={titel} tabIndex={-1} className="karalama-frage text-24 text-balance outline-none md:text-36">
        <span role="status">
          {!zug
            ? fuelle(texte.spurGeschafft, { name: glyphe.name })
            : fast.d
              ? texte.spurNochmal
              : fuelle(glyphe.zuege.length > 1 ? texte.frageNachspuren : texte.spurEins, {
                  name: glyphe.name,
                  nr: nr + 1,
                  anzahl: glyphe.zuege.length,
                })}
        </span>
      </h2>
      <svg
        ref={feld}
        viewBox={glyphe.viewBox}
        role="img"
        aria-label={fuelle(texte.zeichenfeld, { name: glyphe.name })}
        className="karalama-feld bg-minze"
        onPointerDown={los}
        onPointerMove={bewege}
        onPointerUp={ende}
        onPointerCancel={ende}
      >
        <line x1="-2000" x2="3000" y1="0" y2="0" className="stroke-weiss" strokeWidth={6} strokeDasharray="24 18" />
        <g className="fill-weiss">
          <path d={glyphe.rumpf} />
          {glyphe.punkte.map((p) => (
            <path key={p} d={p} />
          ))}
        </g>
        <g className="fill-gruen-950 stroke-gruen-950" {...feder}>
          {fast.d ? <path key={fast.nr} d={fast.d} className="karalama-verblasst" /> : null}
          {eigene.map((z, i) => (
            <path key={i} d={rohrstrich(z)} />
          ))}
        </g>
        {zug ? (
          <>
            <path
              ref={pfad}
              d={zug.d}
              fill="none"
              className="stroke-gruen-700"
              strokeWidth={10}
              strokeDasharray="28 30"
              strokeLinecap="round"
            />
            {start ? <circle cx={start[1]} cy={start[2]} r={46} className="fill-gruen-700 stroke-weiss" strokeWidth={10} /> : null}
          </>
        ) : (
          <g className="karalama-punkte fill-gruen-950">
            {glyphe.punkte.map((p) => (
              <path key={p} d={p} />
            ))}
          </g>
        )}
        <path ref={tinte} className="fill-gruen-950 stroke-gruen-950" {...feder} />
      </svg>
      {streifen}
      <div className="karalama-griffe">
        {gesperrt ? (
          weiter
        ) : (
          <>
            <button type="button" disabled={zeigt} onClick={macheVor} className={knopf}>
              {texte.blatt.zeichnen}
            </button>
            <button type="button" disabled={zeigt} onClick={() => fertig(null)} className={knopf}>
              {texte.spurUeberspringen}
            </button>
          </>
        )}
      </div>
    </>
  );
}
