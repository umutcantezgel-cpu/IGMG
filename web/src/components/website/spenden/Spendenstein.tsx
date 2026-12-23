import '@/app/gestaltung/spende.css';
import { kachel, stern } from '@/lib/ornament/geometrie';

/** Mitte und Halbmaß des achteckigen Schafts; `K` staucht die Oberseite, weil man von oben in die Mulde sieht */
const X = 200;
const R = 160;
const K = 0.3;
const OBEN = 120;
const UNTEN = 700;
/** Halbe Breite der Vorderseite (regelmäßiges Achteck) */
const V = R * Math.tan(Math.PI / 8);

/** Umriss der sichtbaren drei Seiten zwischen zwei Höhen, `f` = Ausladung (Kopf und Sockel stehen vor) */
function seiten(oben: number, unten: number, f = 1): string[] {
  const [r, v] = [R * f, V * f];
  const [vorn, seite] = [r * K, v * K];
  const flaeche = (x1: number, y1: number, x2: number, y2: number) =>
    `M${X + x1} ${oben + y1}L${X + x2} ${oben + y2}L${X + x2} ${unten + y2}L${X + x1} ${unten + y1}Z`;
  return [flaeche(-r, seite, -v, vorn), flaeche(-v, vorn, v, vorn), flaeche(v, vorn, r, seite)];
}
const deckel = (y: number, f: number) =>
  `M${[
    [-V, -R],
    [V, -R],
    [R, -V],
    [R, V],
    [V, R],
    [-V, R],
    [-R, V],
    [-R, -V],
  ]
    .map(([a, b]) => `${X + a * f} ${y + b * f * K}`)
    .join('L')}Z`;

/** Münze: Rand, Prägung mit Achtstern; `flach` liegt sie in der Mulde */
export function Muenze({ flach = false }: { flach?: boolean }) {
  return (
    <g transform={flach ? `scale(1 ${K})` : undefined}>
      <circle r="36" cx={flach ? 0 : 5} cy={flach ? 16 : 1} className="fill-gold-tief" />
      <circle r="36" className="fill-lampe" />
      <circle r="31" className="fill-gold" />
      <path d={stern(8, 21, 16, 0)} className="fill-lampe" />
    </g>
  );
}

/**
 * Der Spendenstein (Sadaka taşı): achteckiger Schaft mit eingelegtem Achtsternmuster und einer Mulde in Sternform. Beim Rollen
 * fällt eine Münze hinein, dann läuft das Gold durch das Muster bis zum Fuß (`spende.css`); ohne Rollsteuerung und bei
 * reduzierter Bewegung liegt sie schon darin, und alles ist Gold.
 */
export function Spendenstein() {
  const b = 2 * V;
  const k = kachel('acht', b);
  // Die Seitenflächen laufen schräg weg: gestaucht und in die Flucht geschert
  const steigung = ((R - V) * K) / (R - V);
  const lage = [
    `matrix(${(R - V) / b} ${((R - V) / b) * steigung} 0 1 ${X - R} ${V * K})`,
    `translate(${X - V} ${R * K})`,
    `matrix(${(R - V) / b} ${(-(R - V) / b) * steigung} 0 1 ${X + V} ${R * K})`,
  ];
  const muster = (gold: boolean) =>
    lage.map((l, i) => (
      <g key={i} transform={l}>
        <rect y={OBEN + 40} width={b} height={UNTEN - OBEN - 70} fill={`url(#stein-${gold ? 'gold' : 'relief'})`} />
      </g>
    ));
  const mulde = stern(8, 118, 86, 0);
  const inMulde = `translate(${X} ${OBEN - 44}) scale(1 ${K})`;
  return (
    <svg aria-hidden="true" viewBox="0 0 400 800" className="stein-bild block h-auto w-full overflow-visible">
      <defs>
        {(['relief', 'gold'] as const).map((art) => (
          <pattern
            key={art}
            id={`stein-${art}`}
            width={b}
            height={k.hoehe}
            patternUnits="userSpaceOnUse"
            patternTransform={`translate(${b / 2} 40)`}
          >
            {k.flaechen.slice(0, 1).map((d) => (
              <path key={d} d={d} className={art === 'gold' ? 'fill-gold' : 'stein-tief'} />
            ))}
            <path
              d={k.linien}
              fill="none"
              strokeWidth={art === 'gold' ? 5 : 7}
              className={art === 'gold' ? 'stroke-gold-tief' : 'stein-rille'}
            />
          </pattern>
        ))}
        <clipPath id="stein-mulde">
          <path d={mulde} transform={inMulde} />
        </clipPath>
        {/* Die Münze verschwindet hinter dem vorderen Rand der Mulde */}
        <clipPath id="stein-schlund">
          <path d={`M-200-900H600V${OBEN - 44}H-200Z`} />
          <path d={mulde} transform={inMulde} />
        </clipPath>
      </defs>
      {/* Von unten nach oben gemalt: zwei Sockelstufen, Schaft, Muster, Gold */}
      {[
        [UNTEN + 6, UNTEN + 52, 1.24],
        [UNTEN - 26, UNTEN + 6, 1.11],
      ].map(([o, u, f]) => (
        <g key={o}>
          {seiten(o, u, f).map((d, i) => (
            <path key={d} d={d} data-seite={i} className="stein-seite" />
          ))}
          <path d={deckel(o, f)} className="stein-kante" />
        </g>
      ))}
      {seiten(OBEN, UNTEN - 26).map((d, i) => (
        <path key={d} d={d} data-seite={i} className="stein-seite" />
      ))}
      {muster(false)}
      <g className="stein-gold">{muster(true)}</g>
      {/* Kopf mit Mulde; darin liegt das Gegebene */}
      {seiten(OBEN - 44, OBEN + 4, 1.12).map((d, i) => (
        <path key={d} d={d} data-seite={i} className="stein-seite" />
      ))}
      <path d={deckel(OBEN - 44, 1.12)} className="stein-kante" />
      <g clipPath="url(#stein-mulde)">
        <rect y={0} width={400} height={OBEN} className="fill-gruen-950" />
        <g className="stein-licht">
          <path d={mulde} transform={inMulde} className="fill-gold" />
          {(
            [
              [-46, -44],
              [44, -48],
              [6, -34],
            ] as const
          ).map(([dx, dy]) => (
            <g key={dx} transform={`translate(${X + dx} ${OBEN + dy})`}>
              <Muenze flach />
            </g>
          ))}
        </g>
      </g>
      <g clipPath="url(#stein-schlund)">
        <g transform={`translate(${X} ${OBEN - 40}) scale(1.25)`}>
          <g className="stein-fall">
            <g className="stein-dreht">
              <Muenze />
            </g>
          </g>
        </g>
      </g>
    </svg>
  );
}
