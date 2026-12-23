import type { ReactNode } from 'react';
import { buchstabeFuer, zeichen } from '@/lib/elifbe/alphabet';
import { mondUmriss } from '@/lib/kalender/mond';
import { stern } from '@/lib/ornament/geometrie';
import type { Tag } from '@/lib/ramadankalender/tage';

const HOLZ = 'color-mix(in oklab, var(--color-koralle) 55%, var(--color-tinte))';
const KRUSTE = 'color-mix(in oklab, var(--color-gold) 62%, var(--color-koralle))';
const DATTEL = 'color-mix(in oklab, var(--color-koralle) 48%, var(--color-tinte))';
const SUPPE = 'color-mix(in oklab, var(--color-gold) 45%, var(--color-koralle))';

/** Schale von der Seite, Oberkante bei y = 0 */
function Schale({ x, y, b, farbe }: { x: number; y: number; b: number; farbe: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path
        d={`M${-b} 0H${b}Q${b * 0.86} ${b * 0.82} ${b * 0.34} ${b * 0.9}H${-b * 0.34}Q${-b * 0.86} ${b * 0.82} ${-b} 0Z`}
        className={farbe}
      />
      <path d={`M${-b * 0.93} ${b * 0.22}Q0 ${b * 0.44} ${b * 0.93} ${b * 0.22}`} fill="none" strokeWidth="3.5" className="stroke-papier" />
      <path d={`M${-b * 0.36} ${b * 0.9}H${b * 0.36}V${b * 1.02}H${-b * 0.36}Z`} className={farbe} />
    </g>
  );
}

const Dampf = ({ x, y }: { x: number; y: number }) => (
  <path
    d={`M${x - 14} ${y}q-7-10 0-19t0-19M${x} ${y}q-7-10 0-19t0-19M${x + 14} ${y}q-7-10 0-19t0-19`}
    fill="none"
    strokeWidth="4"
    strokeLinecap="round"
    style={{ stroke: KRUSTE }}
    opacity="0.55"
  />
);

const Sternform = ({ x, y, r, farbe, zacken = 8 }: { x: number; y: number; r: number; farbe: string; zacken?: number }) => (
  <path d={stern(zacken, r, r * 0.765)} transform={`translate(${x} ${y})`} className={farbe} />
);

/** Bilder zu Wörtern, Taten und Wegen; Zeichenfläche 120 × 150, das Fensterbrett liegt bei y = 132 */
const BILDER: Record<string, ReactNode> = {
  fenster: (
    <>
      <path d="M30 132V62C30 42 48 40 60 26C72 40 90 42 90 62V132Z" className="fill-kobalt" />
      <path d="M30 132V62C30 42 48 40 60 26C72 40 90 42 90 62V132Z" fill="none" strokeWidth="6" className="stroke-papier" />
      <path d="M60 28V132M30 82H90M30 107H90" strokeWidth="4" className="stroke-papier" />
      <Sternform x={60} y={58} r={11} farbe="fill-gold" />
    </>
  ),
  tisch: (
    <>
      <path d="M8 92H112L104 132H16Z" className="fill-papier" />
      <path d="M8 92H112L110 102H10Z" className="fill-koralle" />
      <path d="M24 102V132M42 102V132M60 102V132M78 102V132M96 102V132" strokeWidth="3" className="stroke-tuerkis" />
      <ellipse cx="60" cy="88" rx="24" ry="6" className="fill-weiss" />
      <path d="M44 86Q60 62 76 86Z" style={{ fill: KRUSTE }} />
      <path d="M20 66H34L32 91H22Z" className="fill-tuerkis-hell" />
      <path d="M86 66H100L98 91H88Z" className="fill-tuerkis-hell" />
    </>
  ),
  datteln: (
    <>
      {[
        [42, 86, 20],
        [62, 80, -12],
        [80, 87, 35],
        [52, 72, -30],
        [70, 68, 18],
      ].map(([x, y, w]) => (
        <g key={`${x}`} transform={`translate(${x} ${y})rotate(${w})`}>
          <ellipse rx="15" ry="9" style={{ fill: DATTEL }} />
          <path d="M-8-3Q0-7 8-3" fill="none" strokeWidth="2.4" strokeLinecap="round" className="stroke-gold/70" />
        </g>
      ))}
      <Schale x={60} y={90} b={41} farbe="fill-kobalt" />
    </>
  ),
  telefon: (
    <>
      <rect x="34" y="34" width="52" height="98" rx="9" className="fill-gruen-950" />
      <rect x="40" y="44" width="40" height="72" rx="3" className="fill-papier" />
      <circle cx="60" cy="68" r="11" className="fill-koralle" />
      <path d="M42 106C44 88 76 88 78 106Z" className="fill-koralle" />
      <circle cx="60" cy="124" r="3.5" className="fill-gold" />
      <path d="M96 46q9 9 0 24M104 36q16 20 0 44" fill="none" strokeWidth="4" strokeLinecap="round" className="stroke-kobalt" />
    </>
  ),
  werkstatt: (
    <>
      <path d="M12 44H108V132H12Z" className="fill-kobalt" />
      {[36, 84].map((x) => [68, 116].map((y) => <Sternform key={`${x}${y}`} x={x} y={y} r={23} farbe="fill-papier" />))}
      <Sternform x={36} y={68} r={12} farbe="fill-koralle" />
      <Sternform x={84} y={68} r={12} farbe="fill-gold" />
      <Sternform x={36} y={116} r={12} farbe="fill-tuerkis" />
    </>
  ),
  nachbarn: (
    <>
      <Dampf x={60} y={78} />
      <Schale x={60} y={88} b={36} farbe="fill-gruen-700" />
      <path d="M26 88Q60 66 94 88Z" style={{ fill: SUPPE }} />
      <path d="M14 126H106L100 132H20Z" className="fill-papier" />
    </>
  ),
  himmel: (
    <>
      <circle cx="60" cy="86" r="45" className="fill-gold" />
      <circle cx="60" cy="86" r="37" className="fill-gruen-950" />
      <circle cx="60" cy="76" r="22" fill="none" strokeWidth="3" className="stroke-tuerkis-hell" />
      <circle cx="60" cy="86" r="30" fill="none" strokeWidth="1.6" className="stroke-papier/60" />
      <path d="M22 86H98M60 49V123" strokeWidth="1.6" className="stroke-papier/60" />
      <path d="M36 114L86 56" strokeWidth="6" strokeLinecap="round" className="stroke-koralle" />
      <circle cx="60" cy="86" r="5" className="fill-gold" />
      <circle cx="60" cy="34" r="7" fill="none" strokeWidth="5" className="stroke-gold" />
    </>
  ),
  suppe: (
    <>
      <Dampf x={60} y={76} />
      <ellipse cx="60" cy="88" rx="42" ry="9" style={{ fill: SUPPE }} />
      <Schale x={60} y={88} b={43} farbe="fill-tuerkis" />
    </>
  ),
  besen: (
    <>
      <path d="M78 26L58 92" strokeWidth="6" strokeLinecap="round" style={{ stroke: HOLZ }} />
      <path d="M46 88L70 95L66 132H22Z" className="fill-gold" />
      <path d="M44 94L68 101M36 130L50 100M48 131L57 103M58 131L63 104" strokeWidth="3" className="stroke-koralle" />
      <Sternform x={90} y={120} r={9} farbe="fill-papier" />
      <Sternform x={98} y={98} r={6} farbe="fill-papier" />
    </>
  ),
  licht: (
    <>
      <path d="M4 40Q60 58 116 40" fill="none" strokeWidth="2.5" className="stroke-tinte" />
      {[
        [20, 74],
        [40, 78],
        [60, 80],
        [80, 78],
        [100, 74],
        [30, 96],
        [50, 100],
        [70, 100],
        [90, 96],
        [40, 116],
        [60, 120],
        [80, 116],
      ].map(([x, y], i) => (
        <g key={i}>
          <path d={`M${x} ${(y ?? 0) - 8}V46`} strokeWidth="1" className="stroke-tinte/50" />
          <circle cx={x} cy={y} r="7" className="fill-weiss" />
          <circle cx={x} cy={y} r="7" fill="none" strokeWidth="2.5" className="stroke-koralle" />
        </g>
      ))}
    </>
  ),
  brot: (
    <>
      <ellipse cx="60" cy="88" rx="48" ry="42" style={{ fill: KRUSTE }} />
      <ellipse cx="60" cy="86" rx="40" ry="34" className="fill-gold" />
      <path
        d="M30 66L82 118M46 56L98 102M22 84L62 120M90 66L38 118M74 56L22 102M98 84L58 120"
        strokeWidth="6"
        strokeLinecap="round"
        style={{ stroke: KRUSTE }}
      />
      {[
        [48, 74],
        [66, 82],
        [56, 96],
        [78, 92],
        [40, 90],
        [70, 66],
        [62, 108],
      ].map(([x, y]) => (
        <ellipse key={`${x}${y}`} cx={x} cy={y} rx="2.6" ry="1.6" className="fill-tinte" />
      ))}
    </>
  ),
  geschenk: (
    <>
      <path d="M22 78H98V132H22Z" className="fill-kobalt" />
      <path d="M16 62H104V80H16Z" className="fill-tuerkis" />
      <path d="M53 62H67V132H53Z" className="fill-gold" />
      <path
        d="M60 62C38 62 34 40 46 38C56 37 60 52 60 62C60 52 64 37 74 38C86 40 82 62 60 62Z"
        fill="none"
        strokeWidth="6"
        className="stroke-gold"
      />
    </>
  ),
  papierstern: (
    <>
      <path d={stern(8, 46, 32)} transform="translate(60 86)" className="fill-weiss" />
      <path d={stern(8, 46, 32)} transform="translate(60 86)" fill="none" strokeWidth="2" className="stroke-tinte/40" />
      <path
        d="M60 40V132M14 86H106M27.500 53.500L92.500 118.500M92.500 53.500L27.500 118.500"
        strokeWidth="1.6"
        strokeDasharray="4 4"
        className="stroke-tinte/50"
      />
      {Array.from({ length: 8 }, (_, i) => (
        <path key={i} d="M0-26L6-19L0-12L-6-19Z" transform={`translate(60 86)rotate(${i * 45 + 22.5})`} style={{ fill: KRUSTE }} />
      ))}
      <Sternform x={60} y={86} r={7} farbe="fill-koralle" />
    </>
  ),
  laterne: (
    <>
      <circle cx="60" cy="28" r="7" fill="none" strokeWidth="4" className="stroke-gruen-950" />
      <path d="M44 50Q60 26 76 50Z" className="fill-gruen-950" />
      <path d="M38 50H82L88 110H32Z" className="fill-weiss" />
      <path d="M53 50L49 110M67 50L71 110M35 80H85" strokeWidth="4" className="stroke-gruen-950" />
      <path d="M38 50H82L88 110H32Z" fill="none" strokeWidth="5" strokeLinejoin="round" className="stroke-gruen-950" />
      <path d="M60 98C48 90 56 80 60 66C64 80 72 90 60 98Z" className="fill-koralle" />
      <path d="M26 110H94L84 132H36Z" className="fill-gruen-950" />
      <path d="M40 120H80" strokeWidth="3" strokeDasharray="3 5" className="stroke-gold" />
    </>
  ),
  danke: (
    <>
      <path d="M60 128V80M60 112L40 78M60 112L80 78" strokeWidth="4" strokeLinecap="round" className="stroke-gruen-700" />
      <Sternform x={60} y={58} r={17} farbe="fill-koralle" zacken={10} />
      <Sternform x={34} y={72} r={14} farbe="fill-kobalt" zacken={10} />
      <Sternform x={86} y={72} r={14} farbe="fill-papier" zacken={10} />
      <circle cx="60" cy="58" r="6" className="fill-gold" />
      <circle cx="34" cy="72" r="5" className="fill-gold" />
      <circle cx="86" cy="72" r="5" className="fill-gold" />
      <path d="M40 104H80L74 132H46Z" className="fill-tuerkis" />
      <path d="M38 100H82V108H38Z" className="fill-gruen-950" />
    </>
  ),
  stern: (
    <>
      <Sternform x={60} y={84} r={46} farbe="fill-kobalt" />
      <path d={stern(8, 36, 27.5)} transform="translate(60 84)" fill="none" strokeWidth="3" className="stroke-papier" />
      <Sternform x={60} y={84} r={20} farbe="fill-papier" />
      <Sternform x={60} y={84} r={9} farbe="fill-koralle" />
    </>
  ),
  lernwort: (
    <>
      <path d="M60 62Q36 46 12 56V122Q36 112 60 128Q84 112 108 122V56Q84 46 60 62Z" className="fill-koralle" />
      <path d="M60 58Q38 44 18 52V114Q38 106 60 120Z" className="fill-papier" />
      <path d="M60 58Q82 44 102 52V114Q82 106 60 120Z" className="fill-weiss" />
      <path
        d="M28 66Q40 62 50 68M28 80Q40 76 50 82M28 94Q40 90 50 96"
        fill="none"
        strokeWidth="3.5"
        strokeLinecap="round"
        className="stroke-tinte/60"
      />
      <Sternform x={81} y={82} r={14} farbe="fill-kobalt" />
    </>
  ),
  bayramkarte: (
    <>
      <path d="M14 60H106V130H14Z" className="fill-papier" />
      <path d="M14 130L48 96M106 130L72 96" strokeWidth="3" className="stroke-gold" />
      <path d="M14 60L60 104L106 60Z" className="fill-koralle" />
      <Sternform x={60} y={96} r={13} farbe="fill-gold" />
    </>
  ),
  girlande: (
    <>
      <path d="M2 50Q60 78 118 50" fill="none" strokeWidth="3" className="stroke-tinte" />
      <path d="M14 57H40L27 98Z" className="fill-koralle" />
      <path d="M47 65H73L60 108Z" className="fill-kobalt" />
      <path d="M80 57H106L93 98Z" className="fill-tuerkis" />
      <Sternform x={27} y={70} r={7} farbe="fill-gold" />
      <Sternform x={60} y={78} r={7} farbe="fill-gold" />
      <Sternform x={93} y={70} r={7} farbe="fill-gold" />
    </>
  ),
  kochen: (
    <>
      <Dampf x={60} y={66} />
      <path d="M18 76H102V122Q102 132 92 132H28Q18 132 18 122Z" className="fill-gruen-700" />
      <path d="M8 86H18M102 86H112" strokeWidth="8" strokeLinecap="round" className="stroke-gruen-950" />
      <path d="M14 70H106V79H14Z" className="fill-gruen-950" />
      <path d="M22 104H98" strokeWidth="5" strokeDasharray="5 7" className="stroke-gold" />
    </>
  ),
  nacht: (
    <>
      <path d="M8 34H112V132H8Z" className="fill-gruen-950" />
      <Sternform x={60} y={74} r={24} farbe="fill-gold" />
      <Sternform x={60} y={74} r={12} farbe="fill-weiss" />
      {[
        [24, 52],
        [96, 54],
        [30, 98],
        [92, 104],
        [60, 116],
        [40, 42],
        [78, 42],
      ].map(([x, y]) => (
        <Sternform key={`${x}${y}`} x={x ?? 0} y={y ?? 0} r={5} farbe="fill-lampe" />
      ))}
    </>
  ),
  schluss: (
    <>
      <path d="M22 30H98V132H22Z" className="fill-papier" />
      <path d="M27 35H93V127H27Z" fill="none" strokeWidth="3" className="stroke-gold" />
      <path d="M40 98H80M46 108H74" strokeWidth="4" strokeLinecap="round" className="stroke-tinte/60" />
      <Sternform x={60} y={66} r={22} farbe="fill-koralle" />
      <Sternform x={60} y={66} r={11} farbe="fill-gold" />
    </>
  ),
};

/** Bild eines Tages (dekorativ): Buchstabe, Mond in seiner Phase oder eine kleine Zeichnung */
export function Bild({ tag, phase, className }: { tag: Tag; phase: number; className?: string }) {
  const b = tag.art === 'buchstabe' ? buchstabeFuer(tag.buchstabe) : undefined;
  return (
    <svg aria-hidden="true" viewBox="0 0 120 150" preserveAspectRatio="xMidYMax meet" className={className}>
      {b ? (
        <text x="60" y="104" textAnchor="middle" className="fill-gruen-950 font-arabic text-[84px]">
          {zeichen(b)}
        </text>
      ) : tag.art === 'mond' ? (
        <>
          <path d="M8 34H112V132H8Z" className="fill-gruen-950" />
          <circle cx="60" cy="83" r="33" className="fill-weiss/12" />
          <path d={mondUmriss(phase, 60, 83, 33)} className="fill-lampe" />
        </>
      ) : (
        BILDER[tag.schluessel]
      )}
      <path d="M0 132H120V138H0Z" style={{ fill: HOLZ }} />
      <path d="M0 138H120V150H0Z" style={{ fill: KRUSTE }} />
    </svg>
  );
}
