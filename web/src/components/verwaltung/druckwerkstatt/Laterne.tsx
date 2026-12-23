import type { CSSProperties } from 'react';
import { GLASUREN, type Glasur, type Zustand } from '@/lib/druckwerkstatt/angaben';
import { klassen } from '@/lib/klassen';
import { e, kasten, Seite } from './mass';
import { Papierwand } from './Papierwand';

/** Laterne aus einem Blatt A4 quer: 275 mm Umfang samt Klebekante, darunter der Henkel */
export const LATERNE = { b: 275, h: 168 } as const;
const X = (297 - LATERNE.b) / 2;
const Y = 6;
const KLEBE = 11;
const KACHEL = (LATERNE.b - KLEBE) / 12;
const SAUM = KACHEL * 1.5;
/** Sechzehn Streifen; geschnitten wird nur zwischen den beiden Säumen */
const STREIFEN = 16;
const S = (LATERNE.b - KLEBE) / STREIFEN;
const HENKEL = { y: Y + LATERNE.h + 6, h: 20 };

/** Streifen im Wechsel aus den Farben der Glasur, damit die Laterne beim Aufstellen leuchtet */
const ZWEITE: Record<Glasur, string> = {
  kobalt: 'tuerkis-hell',
  tuerkis: 'gold',
  koralle: 'gold',
  nacht: 'gold',
  gold: 'koralle',
  himmel: 'kobalt',
};

/** Das Blatt der Laterne: oben und unten ein Saum aus Sternen, dazwischen die Streifen mit Schnittlinien */
export function Laternenblatt({ glasur, linien = false, kleben = '' }: { glasur: Glasur; linien?: boolean; kleben?: string }) {
  const grund = `var(--color-${linien ? 'weiss' : GLASUREN[glasur].grund})`;
  const breite = LATERNE.b - KLEBE;
  const saum = (kante: 'oben' | 'unten') => (
    <Papierwand
      breite={breite}
      hoehe={SAUM}
      kachel={KACHEL}
      ursprung={[KACHEL / 2, 0]}
      glasur={glasur}
      kante={kante === 'oben' ? 'unten' : 'oben'}
      linien={linien}
      className="size-full"
    />
  );
  return (
    <div className={klassen('dw-laterne', linien && 'dw-linien')} style={kasten(0, 0, LATERNE.b, LATERNE.h)}>
      <svg viewBox={`0 0 ${LATERNE.b} ${LATERNE.h}`} aria-hidden="true" className="absolute inset-0 size-full">
        {Array.from({ length: STREIFEN }, (_, i) => (
          <rect
            key={i}
            x={i * S}
            y={0}
            width={S + 0.05}
            height={LATERNE.h}
            style={{ fill: linien ? 'none' : i % 2 ? `var(--color-${ZWEITE[glasur]})` : grund }}
          />
        ))}
      </svg>
      <div style={{ ...kasten(0, 0, breite, SAUM - KACHEL / 2), background: grund } as CSSProperties} />
      <div style={{ ...kasten(0, LATERNE.h - SAUM + KACHEL / 2, breite, SAUM - KACHEL / 2), background: grund } as CSSProperties} />
      <div style={kasten(0, 0, breite, SAUM)}>{saum('oben')}</div>
      <div style={kasten(0, LATERNE.h - SAUM, breite, SAUM)}>{saum('unten')}</div>
      <svg viewBox={`0 0 ${LATERNE.b} ${LATERNE.h}`} aria-hidden="true" className="dw-laterne-linien">
        <path d={Array.from({ length: STREIFEN - 1 }, (_, i) => `M${(i + 1) * S} ${SAUM + 3}V${LATERNE.h - SAUM - 3}`).join('')} />
        <path d={`M0 ${LATERNE.h / 2}H${breite}`} strokeDasharray="1 1.6" />
        <path d={`M0 0H${LATERNE.b}V${LATERNE.h}H0Z`} />
      </svg>
      <p className="dw-umschlag-lasche" style={kasten(breite, 0, KLEBE, LATERNE.h)}>
        {kleben}
      </p>
    </div>
  );
}

export function laterneSeiten(a: Zustand['laterne'], t: { kleben: string; henkel: string; anleitung: string }) {
  return [
    <Seite key="laterne" lage="quer">
      <div style={kasten(X, Y, LATERNE.b, LATERNE.h)}>
        <Laternenblatt glasur={a.glasur} linien={a.linien} kleben={t.kleben} />
      </div>
      <div className={klassen('dw-laterne', a.linien && 'dw-linien')} style={kasten(X, HENKEL.y, 150, HENKEL.h)}>
        <Papierwand
          breite={150}
          hoehe={HENKEL.h}
          kachel={HENKEL.h}
          ursprung={[HENKEL.h / 2, HENKEL.h / 2]}
          glasur={a.glasur}
          linien={a.linien}
          className="size-full"
        />
        <svg viewBox={`0 0 150 ${HENKEL.h}`} aria-hidden="true" className="dw-laterne-linien">
          <path d={`M0 0H150V${HENKEL.h}H0Z`} />
        </svg>
      </div>
      <p className="dw-umschlag-anleitung" style={{ ...kasten(X + 156, HENKEL.y, LATERNE.b - 156, HENKEL.h + 6), fontSize: e(3.7) }}>
        {t.anleitung}
      </p>
    </Seite>,
  ];
}
