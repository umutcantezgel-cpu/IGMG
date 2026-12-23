import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';
import type { CSSProperties } from 'react';
import { blaetter, GLASUREN, type Schild, schriftImKasten, type Zustand } from '@/lib/druckwerkstatt/angaben';
import { klassen } from '@/lib/klassen';
import { e, kasten, Seite, Stern, Stueck } from './mass';
import { Papierwand } from './Papierwand';

const PFEILBILD = { links: ArrowLeft, rechts: ArrowRight, gerade: ArrowUp, runter: ArrowDown } as const;
/** Platte innerhalb des weißen Rands, den jeder Drucker lässt */
const RAND = 8;
const B = 297 - 2 * RAND;
const H = 210 - 2 * RAND;
/** Vier Sterne hoch; die Wand endet zum Text hin mit ganzen Sternen */
const KACHEL = H / 4;
const WAND = KACHEL * 2;
const TEXT = B - WAND - 16;

/** Türschild, 297 × 210 im Entwurf; A5 ist derselbe Entwurf, um √2 kleiner */
export function Tuerschild({
  schild: s,
  glasur,
  linien = false,
  leer,
}: {
  schild: Schild;
  glasur: Zustand['tuerschild']['glasur'];
  linien?: boolean;
  /** Text, solange kein Raumname eingetragen ist */
  leer: string;
}) {
  const g = GLASUREN[glasur];
  const links = s.pfeil === 'links';
  const Pfeilbild = s.pfeil === 'keiner' ? null : PFEILBILD[s.pfeil];
  const titel = s.titel.trim() || leer;
  const gross = schriftImKasten(titel, TEXT, s.zweit.trim() || s.arabisch.trim() ? 84 : 130, 62, 12).mass;
  const zweit = Math.min(gross * 0.62, schriftImKasten(s.zweit, TEXT, 44, 34, 9).mass);
  const arabisch = Math.min(34, Math.max(gross * 0.95, 18), (TEXT / Math.max(s.arabisch.length, 1)) * 1.65);
  const farbe = (name: string) => `var(--color-${name})`;
  return (
    <div
      className={klassen('dw-tuerschild', linien && 'dw-linien')}
      style={
        {
          ...kasten(RAND, RAND, B, H),
          '--grund': farbe(g.grund),
          '--schrift': farbe(linien ? 'tinte' : g.schrift),
          '--akzent': farbe(linien ? 'tinte' : g.akzent),
        } as CSSProperties
      }
    >
      <div style={kasten(links ? 0 : B - WAND, 0, WAND, H)}>
        <Papierwand
          breite={WAND}
          hoehe={H}
          kachel={KACHEL}
          ursprung={[KACHEL / 2, KACHEL / 2]}
          glasur={glasur}
          kante={links ? 'rechts' : 'links'}
          linien={linien}
          className="size-full"
        />
        {Pfeilbild ? (
          <Stern x={WAND / 2} y={H / 2} d={KACHEL * 1.72}>
            <Pfeilbild aria-hidden strokeWidth={3} style={{ width: e(44), height: e(44) }} />
          </Stern>
        ) : null}
      </div>
      <div className="dw-tuerschild-text" style={kasten(links ? WAND + 6 : 14, 13, TEXT - 4, H - 24)}>
        <p style={{ fontSize: e(gross) }}>{titel}</p>
        {s.zweit.trim() ? (
          <p className="dw-zweit" lang="tr" style={{ fontSize: e(zweit) }}>
            {s.zweit}
          </p>
        ) : null}
        {s.arabisch.trim() ? (
          <p className="dw-arabisch" lang="ar" dir="rtl" style={{ fontSize: e(arabisch) }}>
            {s.arabisch}
          </p>
        ) : null}
      </div>
    </div>
  );
}

export function tuerschildSeiten(a: Zustand['tuerschild'], leer: string) {
  const schild = (s: Schild) => <Tuerschild schild={s} glasur={a.glasur} linien={a.linien} leer={leer} />;
  if (a.format === 'a4')
    return a.schilder.map((s, i) => (
      <Seite key={i} lage="quer">
        {schild(s)}
      </Seite>
    ));
  return blaetter(a.schilder, 2).map((paar, i) => (
    <Seite key={i}>
      {paar.map((s, j) => (
        <Stueck key={j} y={j * 148.5} b={297} h={210} faktor={Math.SQRT1_2}>
          {schild(s)}
        </Stueck>
      ))}
      <div className="dw-schnitt" style={{ top: e(148.5) }} />
    </Seite>
  ));
}
