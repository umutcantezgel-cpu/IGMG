import '@/app/gestaltung/bau.css';
import type { CSSProperties } from 'react';
import { kachel } from '@/lib/ornament/geometrie';
import { pfad, type Punkt } from '@/lib/ornament/stern';

/* Zirkelriss des Bogens (Zeichenfläche 640 × 800): Achse, Kämpferlinie, halbe Weite, Versatz der Zirkelpunkte, Steinstärke */
const [ACHSE, KAEMPFER, WEITE, VERSATZ, STAERKE] = [320, 440, 150, 52, 64];
const [INNEN, AUSSEN] = [WEITE + VERSATZ, WEITE + VERSATZ + STAERKE];
const BODEN = 720;
const STEINE = 9;
const REIHEN = 6;
const GRAD = Math.PI / 180;

const spiegel = (p: readonly Punkt[]): Punkt[] => p.map(([x, y]) => [2 * ACHSE - x, y]);
/** Punkt des linken Bogenschenkels; der Zirkel steht rechts der Achse */
const punkt = (r: number, w: number): Punkt => [ACHSE + VERSATZ + r * Math.cos(w * GRAD), KAEMPFER - r * Math.sin(w * GRAD)];
const scheitel = (r: number) => KAEMPFER - Math.sqrt(r * r - VERSATZ * VERSATZ);
const LETZTER = 112;
const winkel = (i: number) => 180 - ((180 - LETZTER) * i) / STEINE;

/** Keilsteine des linken Schenkels von unten nach oben; der Schlussstein sitzt auf der Achse */
const KEILE = Array.from({ length: STEINE }, (_, i): Punkt[] => {
  const [a, m, b] = [winkel(i), winkel(i + 0.5), winkel(i + 1)];
  return [punkt(INNEN, a), punkt(INNEN, m), punkt(INNEN, b), punkt(AUSSEN, b), punkt(AUSSEN, m), punkt(AUSSEN, a)];
});
const halb: Punkt[] = [punkt(INNEN, LETZTER), punkt(AUSSEN, LETZTER)];
const SCHLUSS = pfad([halb[0]!, halb[1]!, [ACHSE, scheitel(AUSSEN) - 26], ...spiegel([halb[1]!, halb[0]!]), [ACHSE, scheitel(INNEN)]]);

const [L, R] = [ACHSE - WEITE, ACHSE + WEITE];
const bogenlinie = (r: number, unten: number) =>
  `M${ACHSE - r + VERSATZ} ${unten}V${KAEMPFER}A${r} ${r} 0 0 1 ${ACHSE} ${scheitel(r).toFixed(1)}A${r} ${r} 0 0 1 ${ACHSE + r - VERSATZ} ${KAEMPFER}V${unten}`;
const OEFFNUNG = `${bogenlinie(INNEN, BODEN)}Z`;
const [RAHMEN_L, RAHMEN_O] = [70, 118];
/** Lichtkeil vor der Tür: wie weit er je Einheit nach unten breiter wird, dieselbe Neigung wie `--neigung` in `bau.css` */
const NEIGUNG = 0.8;
const TIEFE = 1200;
const RAHMEN = `M${RAHMEN_L} ${BODEN}V${RAHMEN_O}H${640 - RAHMEN_L}V${BODEN}`;

type Schritt = { schritt: number; k?: number };
/** Zeitleiste des Meilensteins, an dem ein Teil hängt; `--k` staffelt die Teile innerhalb des Schritts (0 … 1) */
const teil = ({ schritt, k = 0 }: Schritt) => ({ '--zeit': `--bau-${schritt}`, '--k': k }) as CSSProperties;

/**
 * Ein Bogen entsteht (ADR 0055): sechs Bauschritte, je einer hängt an einem Meilenstein – Baugrund, Zirkelriss, Grundstein,
 * Pfeiler und Keilsteine, Fliesen und Tür, offene Tür. Vorbilder: osmanische Bauzeichnungen auf geritztem Raster und
 * Bögen aus hellem und rotem Stein (Ablaq). Sinnbild, keine Ansicht der Moschee. `offen` = Schritte, deren Meilenstein noch
 * aussteht: Dort bleibt es beim Riss. Rollsteuerung in `bau.css`, ohne sie steht der fertige Bogen.
 */
export function Bogenbau({
  zuordnung,
  erledigt,
  className,
}: {
  zuordnung: readonly number[];
  erledigt: readonly boolean[];
  className?: string;
}) {
  const an = (s: number) => erledigt[zuordnung[s]!] === true;
  const z = (s: number, k?: number) => teil({ schritt: zuordnung[s]!, k });
  const fliese = kachel('acht', 96, 67.5);
  const tuer = kachel('tuer72', 210);
  const stein = (i: number) => (i % 2 ? 'fill-koralle' : 'fill-papier');
  return (
    <svg viewBox="0 0 640 800" aria-hidden="true" className={className}>
      <defs>
        <pattern id="bau-raster" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M40 0H0V40" fill="none" className="stroke-gruen-100/30" strokeWidth="1" />
        </pattern>
        <pattern
          id="bau-fliese"
          width={fliese.breite}
          height={fliese.hoehe}
          patternUnits="userSpaceOnUse"
          patternTransform={`translate(${ACHSE} ${RAHMEN_O})`}
        >
          <rect width={fliese.breite} height={fliese.hoehe} className="fill-zypresse" />
          {fliese.flaechen.map((d, i) => (
            <path key={i} d={d} className={i === 0 ? 'fill-minze' : 'fill-papier'} />
          ))}
          <path d={fliese.linien} fill="none" strokeWidth="3" className="stroke-papier" />
        </pattern>
        <pattern
          id="bau-tuer"
          width={tuer.breite}
          height={tuer.hoehe}
          patternUnits="userSpaceOnUse"
          patternTransform={`translate(${ACHSE} 470)`}
        >
          <rect width={tuer.breite} height={tuer.hoehe} className="fill-gold-tief" />
          {tuer.flaechen.map((d, i) => (
            <path key={i} d={d} className={i === 0 ? 'fill-gold' : i === 1 ? 'fill-papier' : 'fill-koralle'} />
          ))}
          <path d={tuer.linien} fill="none" strokeWidth="9" className="stroke-gruen-950" />
          <path d={tuer.linien} fill="none" strokeWidth="2.5" className="stroke-gold" />
        </pattern>
        <radialGradient id="bau-licht" cx={ACHSE} cy="560" r="420" gradientUnits="userSpaceOnUse">
          <stop offset="0" className="[stop-color:var(--color-lampe)]" />
          <stop offset="0.45" className="[stop-color:var(--color-lampe)]" />
          <stop offset="1" className="[stop-color:var(--color-gold)]" />
        </radialGradient>
        <clipPath id="bau-oeffnung">
          <path d={OEFFNUNG} />
        </clipPath>
        <clipPath id="bau-zwickel">
          <path
            clipRule="evenodd"
            d={`${RAHMEN}ZM${ACHSE - AUSSEN + VERSATZ} ${BODEN}${bogenlinie(AUSSEN, BODEN)
              .slice(1)
              .replace(/^\S+ \S+?(?=V)/, '')}Z`}
          />
        </clipPath>
      </defs>

      {/* 1 Baugrund: das Raster des Zeichners und die Schnur am Boden */}
      <g style={z(0)}>
        <rect x="0" y="0" width="640" height={BODEN} fill="url(#bau-raster)" className="bau-raster" />
        <path d={`M0 ${BODEN}H640`} pathLength={1} fill="none" strokeWidth="5" className="bau-riss stroke-gold" />
      </g>

      {/* 2 Zirkelriss: Achse, Kämpferlinie, volle Zirkelschläge, Rahmen */}
      <g fill="none" strokeWidth="2" className="stroke-gruen-100">
        {[
          `M${ACHSE} 40V${BODEN}`,
          `M20 ${KAEMPFER}H620`,
          RAHMEN,
          ...[VERSATZ, -VERSATZ].flatMap((v) =>
            [INNEN, AUSSEN].map((r) => `M${ACHSE + v - r} ${KAEMPFER}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0`),
          ),
        ].map((d, i, alle) => (
          <path key={d} d={d} pathLength={1} style={z(1, i / alle.length)} className="bau-riss" />
        ))}
        {[ACHSE - VERSATZ, ACHSE + VERSATZ].map((x) => (
          <circle key={x} cx={x} cy={KAEMPFER} r="7" style={z(1, 0.9)} className="bau-stein fill-gold stroke-none" />
        ))}
      </g>

      {/* 5a Fliesen in den Zwickeln und die geschlossene Tür – hinter dem Stein, darum hier */}
      {an(4) ? (
        <g style={z(4)}>
          <g clipPath="url(#bau-zwickel)">
            <rect
              x={RAHMEN_L}
              y={RAHMEN_O}
              width={640 - 2 * RAHMEN_L}
              height={BODEN - RAHMEN_O}
              fill="url(#bau-fliese)"
              className="bau-waechst"
            />
          </g>
          <path d={RAHMEN} pathLength={1} fill="none" strokeWidth="14" className="bau-riss stroke-gold" />
        </g>
      ) : null}
      {an(5) ? <path d={OEFFNUNG} fill="url(#bau-licht)" style={z(5)} className="bau-licht" /> : null}
      {an(4) ? (
        <g clipPath="url(#bau-oeffnung)">
          <g style={z(4, 0.6)} className="bau-tuer">
            {[0, 1].map((i) => (
              <g key={i} style={z(5)} data-seite={i ? 'rechts' : 'links'} className={an(5) ? 'bau-fluegel' : undefined}>
                <rect x={i ? ACHSE : L} y={scheitel(INNEN)} width={WEITE} height={BODEN - scheitel(INNEN)} fill="url(#bau-tuer)" />
                <path d={`M${i ? ACHSE + 4 : ACHSE - 4} 200V${BODEN}`} strokeWidth="8" className="stroke-gruen-950" />
              </g>
            ))}
          </g>
        </g>
      ) : null}

      {/* 3 Grundstein in Gold, dann der Sockel */}
      {an(2) ? (
        <g className="stroke-gruen-950" strokeWidth="3">
          <rect x={R - 14} y={BODEN - 40} width={STAERKE + 28} height="40" style={z(2, 0.5)} className="bau-stein fill-papier" />
          <rect x={L - STAERKE - 14} y={BODEN - 40} width={STAERKE + 28} height="40" style={z(2)} className="bau-stein fill-gold" />
        </g>
      ) : null}

      {/* 4 Rohbau: Pfeiler Schicht um Schicht, dann die Keilsteine von beiden Seiten, zuletzt der Schlussstein */}
      {an(3) ? (
        <g className="stroke-gruen-950" strokeWidth="3" strokeLinejoin="round">
          {Array.from({ length: REIHEN }, (_, i) => {
            const h = (BODEN - 40 - KAEMPFER) / REIHEN;
            return [L - STAERKE, R].map((x) => (
              <rect
                key={`${i}-${x}`}
                x={x}
                y={BODEN - 40 - h * (i + 1)}
                width={STAERKE}
                height={h}
                style={z(3, (i / (REIHEN + STEINE + 1)) * 0.9)}
                className={`bau-stein ${stein(i + 1)}`}
              />
            ));
          })}
          {KEILE.flatMap((k, i) =>
            [k, spiegel(k)].map((p, seite) => (
              <path
                key={`${i}-${seite}`}
                d={pfad(p)}
                style={z(3, ((REIHEN + i) / (REIHEN + STEINE + 1)) * 0.9)}
                className={`bau-stein ${stein(i + 1)}`}
              />
            )),
          )}
          <path d={SCHLUSS} style={z(3, 0.95)} className="bau-stein fill-gold" />
        </g>
      ) : null}

      {/* 6 Das Licht fällt über die Schwelle. Es reicht weit unter die Zeichnung; die Bühne schneidet es ab, `Einlass` nimmt es auf */}
      {an(5) ? (
        <path
          d={`M${L} ${BODEN + 3}H${R}l${NEIGUNG * TIEFE} ${TIEFE}H${L - NEIGUNG * TIEFE}Z`}
          style={z(5)}
          className="bau-schein fill-lampe"
        />
      ) : null}
    </svg>
  );
}
