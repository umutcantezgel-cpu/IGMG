import type { CSSProperties } from 'react';
import { kachelFelder, pfad, type OrnamentArt, type Punkt } from '@/lib/ornament/geometrie';
import { klassen } from '@/lib/klassen';

const BREITE = 3600;

/**
 * Je Bereich ein eigenes Muster: Größe und Versatz so gewählt, dass ganze Sterne auf der Unterkante stehen; `sonne`: Reihe des
 * Hauptsterns, der als Sonne leuchtet
 */
const WAENDE = {
  islam: { art: 'feld36', breite: 275.28, winkel: 63, versatz: 115, sonne: 115 },
  bildung: { art: 'zwoelf34', breite: 200, winkel: 67.5, versatz: 100, sonne: 100 },
  organisationen: { art: 'acht', breite: 400 / 3, winkel: 67.5, versatz: 200 / 3, sonne: 200 },
} satisfies Record<string, { art: OrnamentArt; breite: number; winkel: number; versatz: number; sonne: number }>;
export type Wand = keyof typeof WAENDE;

const mittelpunkt = (p: readonly Punkt[]): Punkt => [
  p.reduce((s, q) => s + q[0], 0) / p.length,
  p.reduce((s, q) => s + q[1], 0) / p.length,
];

/**
 * Wand eines Bereichs (ADR 0055): dieselben Farben der Gebetszeit wie `Himmel`, aber je Bereich ein eigenes Sternmuster –
 * Islam zehnzackig, Bildung zwölfzackig, Organisationen achtzackig; Moschee und Startseite behalten Stern und Kreuz.
 */
export function Bereichswand({
  wand,
  id,
  reihen = [1, 3, 5, 7],
  kante,
  auslauf,
  sonne,
  className,
}: {
  wand: Wand;
  id: string;
  /** Farbreihen von oben nach unten wie in `Himmel`; zwei Reihen für den flachen Kopf */
  reihen?: readonly number[];
  /** Farbe der folgenden Fläche: Sie wächst in die Unterkante der Wand hinein */
  kante?: string;
  auslauf?: string;
  sonne?: boolean;
  className?: string;
}) {
  const w = WAENDE[wand];
  const hoehe = reihen.length * 100;
  // Eine Zeichnungseinheit im Kasten (`himmel-raster` misst seine Höhe)
  const einheit = `(100cqh / ${hoehe})`;
  const k = kachelFelder(w.art, w.breite, w.winkel);
  const nach = new Map<string, string>();
  const dazu = (farbe: string, d: string) => nach.set(farbe, (nach.get(farbe) ?? '') + d);
  const haupt = k.felder.find((f) => f.haupt && Math.abs(mittelpunkt(f.p)[0]) + Math.abs(mittelpunkt(f.p)[1]) < 1)?.p ?? [];
  let rand = '';
  let linien = '';
  for (const f of k.felder)
    for (let j = -1; j * k.hoehe < hoehe + k.hoehe; j++)
      for (const i of [-1, 0, 1]) {
        const p = f.p.map(([x, y]): Punkt => [x + i * k.breite, y + j * k.hoehe + w.versatz]);
        const xs = p.map((q) => q[0]);
        const ys = p.map((q) => q[1]);
        // Nur Felder, die in das Musterfeld ragen
        if (Math.max(...xs) < 0.1 || Math.min(...xs) > k.breite - 0.1 || Math.max(...ys) < 0.1 || Math.min(...ys) > hoehe - 0.1) continue;
        const mitte = mittelpunkt(p);
        const d = pfad(p);
        linien += d;
        // Was über die Unterkante ragt, gehört schon zur folgenden Fläche: Sie wächst in die Wand hinein
        if (kante && Math.max(...ys) > hoehe + 1) {
          rand += d;
          continue;
        }
        const r = reihen[Math.min(reihen.length - 1, Math.max(0, Math.floor(mitte[1] / 100)))];
        dazu(f.haupt ? `var(--reihe-${r})` : f.stern ? `var(--kern-${r})` : `var(--kreuz-${r})`, d);
        if (!f.haupt) continue;
        const kern = pfad(p.map((q): Punkt => [mitte[0] + (q[0] - mitte[0]) * 0.52, mitte[1] + (q[1] - mitte[1]) * 0.52]));
        dazu(`var(--kern-${r})`, kern);
        linien += kern;
      }
  const kasten = { viewBox: `0 0 ${BREITE} ${hoehe}`, preserveAspectRatio: 'xMinYMin slice' } as const;
  return (
    <div aria-hidden className={klassen('himmel-raster absolute inset-0 overflow-clip', className)}>
      <div className={klassen('absolute inset-0', auslauf)}>
        <svg {...kasten} className="absolute inset-0 size-full">
          <defs>
            <pattern id={`${id}-f`} width={k.breite} height={hoehe} patternUnits="userSpaceOnUse">
              {[...nach].map(([farbe, d]) => (
                <path key={farbe} d={d} style={{ fill: farbe, stroke: farbe }} strokeWidth="0.6" />
              ))}
            </pattern>
            <pattern id={`${id}-l`} width={k.breite} height={hoehe} patternUnits="userSpaceOnUse">
              <path d={linien} fill="none" strokeWidth="1.4" strokeLinejoin="round" style={{ stroke: 'var(--licht-linie)' }} />
            </pattern>
          </defs>
          <rect width={BREITE} height={hoehe} fill={`url(#${id}-f)`} />
        </svg>
        <div className="absolute inset-0 buehne-schein" />
        <svg {...kasten} className="absolute inset-0 size-full buehne-lichtkegel">
          <rect width={BREITE} height={hoehe} fill={`url(#${id}-l)`} />
        </svg>
        {sonne ? (
          // Die Sonne ist ein Hauptstern der Wand: auf ganze Kacheln gerundet, wie in `Himmel`
          <svg
            viewBox="-100 -100 200 200"
            className="himmel-sonne absolute overflow-visible text-licht-glanz"
            style={{
              width: `calc(200 * ${einheit})`,
              height: `calc(200 * ${einheit})`,
              left: `calc(round(var(--buehne-x), ${k.breite} * ${einheit}) - 100 * ${einheit})`,
              top: `calc(${w.sonne - 100} * ${einheit})`,
            }}
          >
            <path d={pfad(haupt)} fill="currentColor" />
          </svg>
        ) : null}
      </div>
      {rand ? (
        <svg {...kasten} className="absolute inset-0 size-full">
          <defs>
            <pattern id={`${id}-r`} width={k.breite} height={hoehe} patternUnits="userSpaceOnUse">
              <path d={rand} strokeWidth="1" style={{ fill: kante, stroke: kante } as CSSProperties} />
            </pattern>
          </defs>
          <rect width={BREITE} height={hoehe} fill={`url(#${id}-r)`} />
          {/* Kein Haar vom Grund unter der Wand, wenn der Kasten krumme Pixel hat */}
          <rect y={hoehe - 1.5} width={BREITE} height="4" style={{ fill: kante }} />
        </svg>
      ) : null}
    </div>
  );
}
