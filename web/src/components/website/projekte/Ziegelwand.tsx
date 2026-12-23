import '@/app/gestaltung/ziegel.css';
import type { CSSProperties } from 'react';
import { lampen } from '@/lib/ornament/lichtschrift';

/** Ein Punkt der Schrift ist zwei Köpfe breit und zwei Lagen hoch */
const PUNKT = 2;
/** Lagen über und unter der Schrift */
const RAND = 4;

/** Zusammenhängende Punkte je Schriftreihe als [Anfang, Länge] */
function laeufe(jahr: string): { breite: number; reihen: [number, number][][] } {
  // Die Null ohne Schrägstrich, wie sie im Mauerwerk steht
  const { breite, punkte } = lampen(jahr.replaceAll('0', 'O'));
  const reihen = Array.from({ length: 7 }, (_, y) => {
    const spalten = punkte.filter((p) => p[1] === y).map((p) => p[0]);
    const r: [number, number][] = [];
    for (const x of spalten.sort((a, b) => a - b)) {
      const letzter = r.at(-1);
      if (letzter && letzter[0] + letzter[1] === x) letzter[1] += 1;
      else r.push([x, 1]);
    }
    return r;
  });
  return { breite, reihen };
}

/**
 * Jahr als Bauinschrift im Ziegelverband (ADR 0055): rohe Ziegel als Läufer, die Schrift aus glasierten Köpfen, wie im
 * Bannâ'î der Bauten Irans und Zentralasiens. Beim Heranrollen setzt sich die Mauer Lage für Lage von unten auf (`ziegel.css`);
 * als Seitenkopf (`kopf`) steht sie schon, und nur die obersten Lagen setzen sich beim Laden, darunter das Sims.
 * Reines Bild (`aria-hidden`): Das Jahr steht daneben als Text.
 */
export function Ziegelwand({ jahr, kopf = false }: { jahr: string; kopf?: boolean }) {
  const { breite, reihen } = laeufe(jahr);
  const lagen = 7 * PUNKT + 2 * RAND;
  const links = -(breite * PUNKT) / 2;
  return (
    <div aria-hidden="true" className="ziegelwand" data-kopf={kopf ? '' : undefined}>
      {Array.from({ length: lagen }, (_, i) => {
        const y = i - RAND;
        const schrift = y >= 0 && y < 7 * PUNKT ? reihen[Math.floor(y / PUNKT)] : [];
        const ruhig = y >= -1 && y <= 7 * PUNKT;
        return (
          <div key={i} className="ziegel-lage" style={{ '--r': lagen - 1 - i, '--p': i % 2, '--s': i % 2 ? 1 : -1 } as CSSProperties}>
            {ruhig ? (
              <span className="ziegel-ruhe" style={{ '--x': links - PUNKT, '--n': breite * PUNKT + 2 * PUNKT } as CSSProperties} />
            ) : null}
            {schrift.map(([x, n]) => (
              <span key={x} className="ziegel-glasur" style={{ '--x': links + x * PUNKT, '--n': n * PUNKT } as CSSProperties} />
            ))}
          </div>
        );
      })}
    </div>
  );
}
