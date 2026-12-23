import type { CSSProperties } from 'react';
import { MAILFARBE as F, MAILMASS as M } from './farben';

/**
 * Ziegelband unter dem Mailkopf (ADR 0055): glasierte Ziegel im Raster nach dem Vorbild der Banna'i-Technik – Muster allein
 * aus versetzten Steinen, wie an seldschukischen und timuridischen Wänden. E-Mail-Programme können weder Bilder ohne
 * Nachladen noch SVG, aber Tabellenzellen: Jeder Lauf gleicher Farbe ist eine Zelle mit `bgcolor` (auch Outlook).
 */
const SPALTEN = 48;
const REIHEN = 9;
const PERIODE = 12;

/** Farbe eines Ziegels: gestufte Rauten mit Stern in der Mitte, dazwischen kleine Rauten am Rand */
function ziegel(x: number, y: number): string {
  const dx = Math.abs((x % PERIODE) - (PERIODE - 1) / 2) - 0.5;
  const dy = Math.abs(y - (REIHEN - 1) / 2);
  const d = dx + dy;
  if (d === 0) return F.weiss;
  if (d === 1) return F.koralle;
  if (d === 2) return F.gold;
  if (d === 3) return F.kobalt;
  if (d === 4) return F.weiss;
  if (d === 5) return F.tuerkis;
  if (d === 6) return F.tiefgruen;
  if (d === 7) return F.gold;
  return F.gruen;
}

type Lauf = { farbe: string; breite: number };
const MUSTER: Lauf[][] = Array.from({ length: REIHEN }, (_, y) => {
  const reihe: Lauf[] = [];
  for (let x = 0; x < SPALTEN; x++) {
    const farbe = ziegel(x, y);
    const letzter = reihe[reihe.length - 1];
    if (letzter?.farbe === farbe) letzter.breite++;
    else reihe.push({ farbe, breite: 1 });
  }
  return reihe;
});

const TABELLE: CSSProperties = { tableLayout: 'fixed', borderCollapse: 'collapse', fontSize: M.aus, lineHeight: M.aus };
const HOEHE = Number.parseInt(M.ziegel, 10);

export function Ziegelband() {
  return (
    <table
      role="presentation"
      className="igmg-band"
      data-skip-in-text="true"
      width="100%"
      cellPadding={0}
      cellSpacing={0}
      border={0}
      style={TABELLE}
    >
      <tbody>
        {/* Maßreihe: ohne sie verteilen Programme die Breiten nach den ersten Läufen */}
        <tr>
          {Array.from({ length: SPALTEN }, (_, i) => (
            <td key={i} />
          ))}
        </tr>
        {MUSTER.map((reihe, y) => (
          <tr key={y}>
            {reihe.map((l, i) => (
              <td key={i} height={HOEHE} colSpan={l.breite} {...{ bgcolor: l.farbe }} />
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
