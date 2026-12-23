import '@/app/gestaltung/spende.css';
import type { CSSProperties, ReactNode } from 'react';
import { stern } from '@/lib/ornament/stern';

export const ZIELE = ['moschee', 'unterricht', 'jugend', 'nachbarschaft'] as const;
export type SpendenZiel = (typeof ZIELE)[number];

/** {8/2}-Stern wie `sternform`, um (0,0) */
const S = (r: number) => stern(8, r, r * 0.7654);
const reihe = (n: number) => Array.from({ length: n }, (_, i) => i);

/** Osmanischer Kielbogen, unten gerade (wie im Raumbild) */
function kiel(x: number, y: number, b: number, h: number): string {
  const p = (u: number, v: number) => `${(x + u * b).toFixed(1)} ${(y + v * b).toFixed(1)}`;
  return `M${x} ${y + h}V${(y + 0.475 * b).toFixed(1)}C${p(0, 0.31)} ${p(0.13, 0.2)} ${p(0.29, 0.1425)}C${p(0.4, 0.1)} ${p(0.47, 0.065)} ${p(0.5, 0)}C${p(0.53, 0.065)} ${p(0.6, 0.1)} ${p(0.71, 0.1425)}C${p(0.87, 0.2)} ${p(1, 0.31)} ${p(1, 0.475)}V${y + h}Z`;
}

/** Hängelampe aus Glas; Licht und Hof gehen erst mit dem Gold an */
function Lampe({ x, y, k = 1, kette = 300 }: { x: number; y: number; k?: number; kette?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M0-${kette}V0`} strokeWidth="2" className="stroke-gold" />
      <g transform={`scale(${k})`}>
        <path d="M-15-22H15L9-7C26 0 28 20 12 30L16 40H-16L-12 30C-28 20-26 0-9-7Z" className="fill-minze stroke-gold" strokeWidth="3" />
        <g className="gabe-licht">
          <circle cy="10" r="62" className="fill-lampe opacity-25" />
          <circle cy="10" r="40" className="fill-lampe opacity-30" />
          <path d="M-15-22H15L9-7C26 0 28 20 12 30L16 40H-16L-12 30C-28 20-26 0-9-7Z" className="fill-lampe stroke-gold" strokeWidth="3" />
        </g>
        <path d={S(8)} transform="translate(0 11)" className="fill-koralle" />
      </g>
    </g>
  );
}

/** Gebetsraum: Nische, Buntglas, Fliesen, Teppich mit Plätzen */
function Moschee() {
  return (
    <>
      <path d="M0 0H300V400H0Z" className="gabe-putz" />
      {[34, 222].map((x) => (
        <g key={x}>
          <path d={kiel(x - 6, 128, 56, 92)} className="fill-weiss" />
          <path d={kiel(x, 136, 44, 78)} className="fill-zypresse" />
          <g className="gabe-licht">
            <path d={kiel(x, 136, 44, 78)} className="fill-gold" />
          </g>
          <path d={S(13)} transform={`translate(${x + 22} 172)`} className="fill-koralle stroke-weiss" strokeWidth="2.5" />
          <path d={S(8)} transform={`translate(${x + 22} 200)`} className="fill-tuerkis-hell stroke-weiss" strokeWidth="2.5" />
        </g>
      ))}
      <path d="M0 236H300V308H0Z" className="fill-zypresse" />
      {[0, 1].flatMap((r) =>
        reihe(9).map((i) => (
          <g key={`${r}${i}`} transform={`translate(${i * 36 + 6} ${254 + r * 36})`}>
            <path d={S(17)} className="fill-minze" />
            <path d={S(9)} className={i % 2 === r ? 'fill-gold' : 'fill-salbei'} />
          </g>
        )),
      )}
      <path d="M0 230H300V238H0Z" className="fill-gold" />
      {/* Nische */}
      <path d="M92 104H208V310H92Z" className="fill-gruen-950" />
      <path d="M98 110H202V310H98Z" className="fill-gold" />
      <path d="M102 114H198V310H102Z" className="fill-gruen-800" />
      <path d={kiel(110, 126, 80, 184)} className="fill-gold" />
      <path d={kiel(115, 133, 70, 177)} className="fill-gruen-950" />
      {[0, 1, 2].map((r) =>
        reihe(5 - r).map((i) => {
          const b = 70 / (5 - r);
          return (
            <path
              key={`${r}${i}`}
              d={kiel(115.5 + i * b, 196 - r * 15, b - 1, 18)}
              className={`${r % 2 ? 'fill-salbei' : 'fill-minze'} stroke-gold`}
              strokeWidth="1.2"
            />
          );
        }),
      )}
      <g className="gabe-licht">
        <path d="M115 214H185V310H115Z" className="fill-lampe opacity-30" />
      </g>
      <Lampe x={150} y={232} k={0.6} kette={94} />
      {/* Teppich */}
      <path d="M0 308H300V400H0Z" className="fill-koralle" />
      <path d="M0 308H300V314H0Z" className="fill-gold" />
      {reihe(5).map((i) => (
        <g key={i} transform={`translate(${i * 62 + 26} 0)`}>
          <path d="M-25 400V350h8v-8h8v-8H9v8h8v8h8V400Z" className="fill-gruen-950 stroke-gold" strokeWidth="2.5" />
          <path d={S(7)} transform="translate(0 356)" className="fill-gold" />
        </g>
      ))}
    </>
  );
}

/** Unterrichtsraum: Kreidetafel, Buch auf dem Ständer, Stifte */
function Unterricht() {
  return (
    <>
      <path d="M0 0H300V400H0Z" className="fill-minze" />
      <path d="M0 292H300V400H0Z" className="fill-salbei" />
      <path d="M46 118H254V244H46Z" className="fill-gold" />
      <path d="M54 126H246V236H54Z" className="fill-gruen-950" />
      <g className="fill-none stroke-weiss" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M78 157h44v44H78z" />
        <path d="M78 157h44v44H78z" transform="rotate(45 100 179)" />
        <circle cx="100" cy="179" r="31.5" strokeDasharray="3 6" />
        <path d="M154 152c14-6 20 6 32 0s18 4 30-2M154 180c12-5 18 5 28 0s14 4 22 0M154 208c14-6 20 6 32 0" />
      </g>
      <path d="M150 238h44v6h-44z" className="fill-weiss" />
      {/* Tisch */}
      <path d="M22 318H278V334H22Z" className="fill-gold" />
      <path d="M36 334H52V400H36ZM248 334H264V400H248Z" className="fill-gold-tief" />
      <path d="M22 330H278V336H22Z" className="fill-gold-tief" />
      {/* Bücher */}
      <path d="M36 300h62v18H36z" className="fill-koralle" />
      <path d="M42 304h56v10H42z" className="fill-weiss" />
      <path d="M42 284h54v16H42z" className="fill-gruen-950" />
      <path d="M48 288h48v8H48z" className="fill-weiss" />
      {/* Buch auf dem Ständer */}
      <g transform="translate(108 244) scale(.74)">
        <path d="M60 40C46 28 26 26 8 32v34c18-5 38-3 52 9 14-12 34-14 52-9V32c-18-6-38-4-52 8z" className="fill-weiss" />
        <path d="M60 40v35" className="fill-none stroke-gold" strokeWidth="3" />
        <path d="M6 72 14 66 97 100H84z" className="fill-gruen-950" />
        <path d="m114 72-8-6-83 34h13z" className="fill-koralle" />
      </g>
      {/* Stifte */}
      <path d="M222 292l-6-34 7-1 5 35zM232 292l1-40h7l-1 40zM243 292l7-32 7 2-8 30z" className="fill-koralle" />
      <path d="M232 292l1-40h7l-1 40z" className="fill-gold" />
      <path d="M216 286h42l-4 32h-34z" className="fill-gruen-950" />
      <path d={S(9)} transform="translate(237 302)" className="fill-gold" />
      <Lampe x={150} y={74} k={0.72} />
    </>
  );
}

/** Bolzplatz am Abend: Tor, Ball, Rucksack, Flutlicht */
function Jugend() {
  return (
    <>
      <path d="M0 0H300V400H0Z" className="fill-zypresse" />
      <path d="M0 150H300V262H0Z" className="fill-salbei" />
      <path
        d="M0 262V214c20-26 44-24 58-4 16-34 50-30 62-2 18-22 44-20 56 2 14-30 46-34 62-6 18-22 46-18 62 4V262Z"
        className="fill-gruen-950"
      />
      {/* Flutlicht */}
      {[52, 248].map((x) => (
        <g key={x}>
          <path d={`M${x - 2.5} 118h5v146h-5z`} className="fill-gold" />
          <path d={`M${x - 24} 96h48v26h-48z`} className="fill-gruen-950 stroke-gold" strokeWidth="3" />
          <path d={`M${x - 18} 102h10v14h-10zM${x - 5} 102h10v14h-10zM${x + 8} 102h10v14h-10z`} className="fill-minze" />
          <g className="gabe-licht">
            <path d={`M${x - 24} 122h48L${x < 150 ? 172 : 300} 400H${x < 150 ? 0 : 128}Z`} className="fill-lampe opacity-20" />
            <circle cx={x} cy="109" r="42" className="fill-lampe opacity-25" />
            <path d={`M${x - 18} 102h10v14h-10zM${x - 5} 102h10v14h-10zM${x + 8} 102h10v14h-10z`} className="fill-lampe" />
          </g>
        </g>
      ))}
      <path d="M0 260H300V400H0Z" className="fill-gruen-700" />
      <path d="M0 292H300V326H0ZM0 366H300V400H0Z" className="fill-gruen-800" />
      <path d="M0 262H300M34 400L70 286H230L266 400" fill="none" strokeWidth="4" className="stroke-weiss" />
      {/* Tor */}
      <path
        d="M96 200H204M92 214H208M92 228H208M92 242H208M92 256H208M104 188V270M120 188V270M136 188V270M152 188V270M168 188V270M184 188V270M198 188V270"
        strokeWidth="1.4"
        className="stroke-weiss opacity-60"
      />
      <path d="M88 276V184H212V276" fill="none" strokeWidth="8" strokeLinejoin="round" className="stroke-weiss" />
      {/* Ball mit Stern statt Fünfecken */}
      <ellipse cx="136" cy="372" rx="38" ry="7" className="fill-gruen-950 opacity-50" />
      <circle cx="134" cy="338" r="34" className="fill-weiss" />
      <path d={S(17)} transform="translate(134 338)" className="fill-gruen-950" />
      <path
        d="M134 321V304M134 355V372M117 338H100M151 338H168M122 326l-12-12M146 326l12-12M122 350l-12 12M146 350l12 12"
        strokeWidth="4"
        className="stroke-gruen-950"
      />
      {/* Rucksack */}
      <path d="M206 338c-10 4-14 18-13 36h12z" className="fill-gold-tief" />
      <path d="M204 330c0-26 10-40 28-40s28 14 28 40v48h-56z" className="fill-koralle" />
      <path d="M222 292c0-14 20-14 20 0" fill="none" strokeWidth="5" className="stroke-gold" />
      <path d="M210 340h44v32h-44z" className="fill-gold" />
      <path d="M210 340h44v7h-44z" className="fill-gold-tief" />
      <path d={S(9)} transform="translate(232 317)" className="fill-weiss" />
    </>
  );
}

/** Haus im Fachwerk der Altstadt: Giebel, Balken, Fenster (`f`: Lage der Fenster) */
function Haus({
  x,
  y,
  b,
  putz,
  fenster,
}: {
  x: number;
  y: number;
  b: number;
  putz: string;
  fenster: readonly (readonly [number, number])[];
}) {
  const m = x + b / 2;
  const traufe = y + b * 0.62;
  return (
    <g>
      <path d={`M${x} 330V${traufe}L${m} ${y}L${x + b} ${traufe}V330Z`} className={putz} />
      <path
        d={`M${x + 3} 330V${traufe}M${x + b - 3} 330V${traufe}M${x} ${traufe}H${x + b}M${x} ${traufe + 52}H${x + b}M${x} ${traufe + 104}H${x + b}M${m} ${y + 8}V${traufe}M${x + b * 0.27} ${traufe}L${m} ${traufe - b * 0.34}L${x + b * 0.73} ${traufe}M${x + 3} ${traufe + 52}l${b * 0.2} -50M${x + b - 3} ${traufe + 52}l${-b * 0.2} -50`}
        fill="none"
        strokeWidth="5"
        className="stroke-gold-tief"
      />
      <path d={`M${x - 9} ${traufe + 7}L${m} ${y - 4}L${x + b + 9} ${traufe + 7}`} fill="none" strokeWidth="9" className="stroke-koralle" />
      {fenster.map(([fx, fy]) => (
        <g key={`${fx}/${fy}`} transform={`translate(${m + fx} ${traufe + fy})`}>
          <path d="M-10-13H10V13H-10Z" className="fill-zypresse" />
          <g className="gabe-licht">
            <circle r="24" className="fill-gold opacity-30" />
            <path d="M-10-13H10V13H-10Z" className="fill-gold" />
            <path d="M-6-8H6V9H-6Z" className="fill-lampe" />
          </g>
          <path d="M-10-13H10V13H-10ZM0-13V13M-10-1H10" fill="none" strokeWidth="2.6" className="stroke-weiss" />
        </g>
      ))}
    </g>
  );
}

/** Gasse mit gedeckter Tafel: Fachwerkhäuser, Lichterkette, Teegläser */
function Nachbarschaft() {
  // Lampen auf dem durchhängenden Seil
  const seil = (t: number) => [-6 + 312 * t, 118 + 4 * 46 * t * (1 - t)] as const;
  return (
    <>
      <path d="M0 0H300V400H0Z" className="fill-gruen-950" />
      <path d={S(9)} transform="translate(150 62)" className="fill-gold" />
      <path d={S(4)} transform="translate(92 96)" className="fill-gold" />
      <path d={S(4)} transform="translate(214 88)" className="fill-gold" />
      <path d="M0 330V170c40-34 84-38 126-18 52-44 118-42 174 6V330Z" className="fill-zypresse" />
      <Haus
        x={96}
        y={102}
        b={104}
        putz="gabe-putz"
        fenster={[
          [-26, 26],
          [26, 26],
          [0, 78],
        ]}
      />
      <Haus
        x={-6}
        y={140}
        b={92}
        putz="fill-minze"
        fenster={[
          [14, 28],
          [14, 80],
        ]}
      />
      <Haus
        x={212}
        y={132}
        b={96}
        putz="fill-minze"
        fenster={[
          [-14, 28],
          [-14, 80],
        ]}
      />
      <path d={`M-6 118Q150 210 306 118`} fill="none" strokeWidth="2" className="stroke-gold" />
      {reihe(9).map((i) => {
        const [x, y] = seil((i + 0.9) / 9.8);
        return (
          <g key={i} transform={`translate(${x.toFixed(1)} ${(y + 9).toFixed(1)})`}>
            <circle r="5.500" className="fill-minze" />
            <g className="gabe-licht">
              <circle r="15" className="fill-lampe opacity-30" />
              <circle r="6.500" className="fill-lampe" />
            </g>
          </g>
        );
      })}
      <path d="M0 326H300V400H0Z" className="fill-salbei" />
      <path d="M0 326H300V331H0Z" className="fill-gold" />
      {/* Tafel */}
      <path d="M14 344H286L292 372H8Z" className="fill-weiss" />
      <path d="M8 372H292V400H8Z" className="fill-minze" />
      <path d={`M8 372${'l11.833 12 11.833-12'.repeat(12)}Z`} className="fill-weiss" />
      {[52, 110, 236].map((x) => (
        <g key={x} transform={`translate(${x} 318) scale(.62)`}>
          <path d="M3 0h30c-1 12-7 16-7 26s6 14 5 26H5C4 40 10 36 10 26S4 12 3 0z" className="fill-weiss stroke-salbei" strokeWidth="2" />
          <path d="M5.500 9h25c-2 8-6 10-6 17s5 13 4.500 22h-22C6.500 39 11.500 33 11.500 26s-4-9-6-17z" className="fill-koralle" />
          <path d="M-4 52h44v6H-4z" className="fill-gold" />
        </g>
      ))}
      {/* Schale mit Datteln */}
      <g transform="translate(176 336)">
        <path d="M-24 0c2-8 10-10 14-8 4-8 16-8 20 0 6-3 12 1 14 8z" className="fill-gold-tief" />
        <path d="M-30-2H30C28 14 14 20 0 20S-28 14-30-2Z" className="fill-koralle" />
        <path d="M-30-2H30V3H-30Z" className="fill-gold" />
      </g>
    </>
  );
}

const BILD: Record<SpendenZiel, () => ReactNode> = {
  moschee: Moschee,
  unterricht: Unterricht,
  jugend: Jugend,
  nachbarschaft: Nachbarschaft,
};

/**
 * Bogenfenster der Spendenseite (ADR 0055): eine kleine Szene je Aufgabe, ohne Menschen. Solange das Gold noch unterwegs ist,
 * liegt sie im Schatten; dann läuft der Rahmen von der Spitze her golden, und drinnen gehen die Lichter an (`spende.css`).
 * Ohne Rollsteuerung und bei reduzierter Bewegung ist alles schon erleuchtet. Reine Zeichnung, der Name steht darunter.
 */
export function Szene({ ziel, nr }: { ziel: SpendenZiel; nr: number }) {
  const Bild = BILD[ziel];
  const id = `gabe-${ziel}`;
  return (
    <svg aria-hidden="true" data-taglicht="" viewBox="0 -12 300 412" className="gabe-szene" style={{ '--i': nr } as CSSProperties}>
      <clipPath id={id}>
        <path d={kiel(10, 12, 280, 380)} />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <Bild />
        <path d="M0 0H300V400H0Z" className="gabe-schatten fill-gruen-950" />
      </g>
      <path d={kiel(5, 5, 290, 391)} fill="none" strokeWidth="9" className="stroke-salbei" />
      <path d={kiel(5, 5, 290, 391)} fill="none" strokeWidth="9" className="gabe-rahmen stroke-gold" />
    </svg>
  );
}
