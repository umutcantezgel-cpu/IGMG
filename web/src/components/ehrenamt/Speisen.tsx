import '@/app/gestaltung/tafel.css';
import type { ReactNode } from 'react';
import { type Speise, SPEISEN } from '@/lib/ehrenamt/symbole';
import { type Punkt, stern, zufall } from '@/lib/ornament/stern';

/**
 * Die Speisen der gemeinsamen Tafel (Welle 30), streng von oben wie die Sofra auf `/ramadan`. Jede hat ihr eigenes Geschirr und damit
 * ihren eigenen Umriss, sonst sähen acht runde Teller in 64 px alle gleich aus. Licht von links oben, Farben aus `gestaltung/tafel.css`
 * (tagfest: Essen sieht auch nachts nach Essen aus). Zeichenfläche 200 × 200 um die Mitte. Rein dekorativ.
 */
const f = (name: string) => `var(--speise-${name})`;
const z = (n: number) => Math.round(n * 10) / 10;
const auf = (r: number, grad: number): Punkt => [z(r * Math.cos((grad * Math.PI) / 180)), z(r * Math.sin((grad * Math.PI) / 180))];
/** Bogen auf einem Kreis, für Glanz und Kanten */
const bogen = (r: number, von: number, bis: number, [x, y]: Punkt = [0, 0]) => {
  const [a, b] = [auf(r, von), auf(r, bis)];
  return `M${z(x + a[0])} ${z(y + a[1])}A${r} ${r} 0 ${bis - von > 180 ? 1 : 0} 1 ${z(x + b[0])} ${z(y + b[1])}`;
};
/** Rand aus n Buckeln (getriebenes Kupfer, Blütenteller, Paprika) */
const gewellt = (n: number, r: number, bucht: number) => {
  const p = Array.from({ length: n }, (_, i) => auf(r - bucht, (i * 360) / n - 90));
  const k = z((r - bucht) * Math.sin(Math.PI / n) * 1.12);
  return `M${p[0]!.join(' ')}${p.map((_, i) => `A${k} ${k} 0 0 1 ${p[(i + 1) % n]!.join(' ')}`).join('')}Z`;
};
/** Raute um die Mitte x|y */
const raute = (x: number, y: number, b: number, h: number) => `M${z(x)} ${z(y - h)}l${b} ${h} ${-b} ${h} ${-b} ${-h}z`;

/** Linie mit runden Enden */
const Zug = ({ d, s, b, o }: { d: string; s: string; b: number; o?: number }) => (
  <path d={d} fill="none" stroke={f(s)} strokeWidth={b} strokeLinecap="round" strokeLinejoin="round" opacity={o} />
);
/** Viele gleiche Punkte als eine einzige Linie: Züge ohne Länge mit runden Enden */
const Punkte = ({ liste, r, s, o }: { liste: readonly Punkt[]; r: number; s: string; o?: number }) => (
  <Zug d={liste.map(([x, y]) => `M${z(x)} ${z(y)}h0`).join('')} s={s} b={2 * r} o={o} />
);
/** Runde Schale: Rand mit Glanz, dahinter die Wand, die links oben im Schatten liegt */
const Schale = ({ r, rand, wand, boden }: { r: number; rand: number; wand: string; boden: string }) => (
  <>
    <circle r={r - rand} fill={f(wand)} />
    <circle cx="2.5" cy="3" r={r - rand - 3} fill={f(boden)} />
  </>
);
const Stelle = ({ x, y, w = 0, g = 1, children }: { x: number; y: number; w?: number; g?: number; children: ReactNode }) => (
  <g transform={`translate(${x} ${y})${w ? `rotate(${w})` : ''}${g === 1 ? '' : `scale(${g})`}`}>{children}</g>
);
/** Ein Stück, das eine Speise mehrmals zeigt, liegt nur einmal im Vorrat (`teil`); seine Farbe erbt es von hier */
const Teil = ({ von, x = 0, y = 0, w = 0, g = 1, ton }: { von: string; x?: number; y?: number; w?: number; g?: number; ton?: string }) => (
  <use href={`#tafel-${von}-teil`} transform={`translate(${x} ${y})rotate(${w})${g === 1 ? '' : `scale(${g})`}`} fill={ton && f(ton)} />
);
const Minze = () => (
  <>
    <path d="M0 0C5-15 24-18 34-8C26 7 9 10 0 0Z" fill={f('blatt')} />
    <Zug d="M4-1Q16-5 27-7" s="salat" b={2} />
  </>
);

/** Ruhende Umrisse: `form` trägt Schatten, Goldrand und den leeren Teller, `mulde` seine Vertiefung */
type Zeichnung = { form: ReactNode; mulde: ReactNode; zeichen: string; teil?: ReactNode; bild: ReactNode };

const DATTEL = 'M-29 0C-29-9-17-13 0-13C18-13 30-9 30 1C30 10 17 13 0 13C-17 13-29 9-29 0Z';
const datteln: Zeichnung = {
  form: <path d={gewellt(18, 86, 4)} />,
  mulde: <circle r="64" />,
  zeichen:
    'M-33 5C-31-7-9-24 5-25C17-26 19-15 9-7C-2 2-20 13-28 13C-32 13-34 10-33 5ZM-19 2Q-6-10 3-14M-15 26C-13 14 9-3 23-4C35-5 37 6 27 14C16 23-2 34-10 34C-14 34-16 31-15 26ZM-1 23Q12 11 21 7',
  teil: (
    <>
      <path d={DATTEL} transform="translate(1 5)" fill={f('dattel-tief')} />
      <path d={DATTEL} />
      <path d="M-20 5C-6 11 16 11 27 4C24 11 14 13 0 13C-10 13-17 11-20 5Z" fill={f('dattel-tief')} opacity="0.55" />
      <Zug d="M-17-6Q0-11 16-7" s="dattel-hell" b={4.5} />
      <circle cx="-28" r="3.5" fill={f('holz-hell')} />
    </>
  ),
  bild: (
    <>
      <path d={gewellt(18, 86, 4)} fill={f('kupfer')} />
      <Zug d={bogen(79, 190, 285)} s="kupfer-hell" b={4} />
      <Schale r={86} rand={14} wand="kupfer-tief" boden="kupfer-matt" />
      {(
        [
          [-46, 10, 82],
          [-32, -40, -38],
          [22, -48, 14],
          [51, -10, 74],
          [38, 38, 128],
          [-14, 50, 8],
          [-14, 18, 28],
          [-8, -14, -20],
          [24, 4, 58],
        ] as const
      ).map(([x, y, w], i) => (
        <Teil key={i} von="datteln" x={x} y={y} w={w} ton={i % 3 === 1 ? 'dattel-warm' : 'dattel'} />
      ))}
    </>
  ),
};

/** Schale mit schrägem Löffel: Mitte links unten, damit der Stiel rechts oben Platz hat */
const LOEFFEL = 'M19-29L74-85A7.5 7.5 0 0 1 85-74L29-19Z';
const spirale = Array.from({ length: 34 }, (_, i) => auf(5 + i * 1.18, i * 21 - 60));
const suppe: Zeichnung = {
  form: (
    <>
      <circle cx="-9" cy="9" r="79" />
      <path d={LOEFFEL} />
    </>
  ),
  mulde: <circle cx="-9" cy="9" r="57" />,
  zeichen: 'M-9 6C-15 2-9-7 0-3C12 2 6 22-9 21C-29 19-33-7-15-17C3-26 26-13 27 8C27 28 10 40-8 40',
  bild: (
    <>
      <Stelle x={-9} y={9}>
        <circle r="79" fill={f('glasur')} />
        <Zug d={bogen(74, 185, 280)} s="glasur-hell" b={4} />
        <circle r="69" fill={f('porzellan')} />
        <Schale r={69} rand={10} wand="porzellan-tief" boden="suppe" />
        <path d={bogen(50, -10, 125) + `A62 62 0 0 0 ${auf(50, -10).join(' ')}Z`} fill={f('suppe-hell')} />
        <Zug d={`M${spirale.map((p) => p.join(' ')).join('L')}`} s="butter" b={7.5} />
        <Zug d={`M${spirale.map(([x, y]) => `${z(x - 1)} ${z(y - 1.5)}`).join('L')}`} s="paprika" b={3.5} />
      </Stelle>
      <Stelle x={-34} y={34} w={-14}>
        <Minze />
        <Stelle x={2} y={2} w={-96} g={0.85}>
          <Minze />
        </Stelle>
        <Stelle x={0} y={2} w={118} g={0.7}>
          <Minze />
        </Stelle>
      </Stelle>
      <path d={LOEFFEL} transform="translate(-2 9)" fill={f('schatten')} opacity="0.22" />
      <path d={LOEFFEL} fill={f('holz')} />
      <Zug d="M28-31L77-80" s="holz-hell" b={3.5} />
    </>
  ),
};

/** Rand eines krausen Blatts: Buckel auf einer Ellipse, vom Stiel aus */
const krause = (() => {
  const p = Array.from({ length: 13 }, (_, i): Punkt => {
    const w = Math.PI + ((i + 0.5) / 13) * 2 * Math.PI;
    return [z(46 + 40 * Math.cos(w)), z(27 * Math.sin(w))];
  });
  return `M2 0L${p[0]!.join(' ')}${p
    .slice(1)
    .map((q, i) => {
      const k = z(Math.hypot(q[0] - p[i]![0], q[1] - p[i]![1]) * 0.56);
      return `A${k} ${k} 0 0 1 ${q.join(' ')}`;
    })
    .join('')}Z`;
})();
const Tomate = ({ x, y, w }: { x: number; y: number; w: number }) => (
  <Stelle x={x} y={y} w={w}>
    <circle cx="1" cy="3" r="17" fill={f('blatt-tief')} opacity="0.45" />
    <circle r="17" fill={f('tomate')} />
    <circle r="13" fill={f('tomate-hell')} />
    <path d="M-2-10A10 10 0 0 0-10 5L-2 1ZM2-10A10 10 0 0 1 10 5L2 1ZM-7 8A10 10 0 0 0 7 8L0 4Z" fill={f('tomate')} />
  </Stelle>
);
const Gurke = ({ x, y }: { x: number; y: number }) => (
  <Stelle x={x} y={y} w={x}>
    <circle cx="1" cy="3" r="16" fill={f('blatt-tief')} opacity="0.45" />
    <circle r="16" fill={f('blatt')} />
    <circle r="13" fill={f('gurke')} />
    <Punkte liste={[0, 60, 120, 180, 240, 300].map((w) => auf(6.5, w))} r={1.8} s="salat" />
  </Stelle>
);
const salat: Zeichnung = {
  form: <circle r="84" />,
  mulde: <circle r="62" />,
  zeichen: 'M-28 28C-34-6-6-34 32-30C36 6 8 34-28 28ZM-28 28L16-14M-10 11L-8-12M4-2L22 2',
  teil: (
    <>
      <path d={krause} transform="translate(-1 3)" fill={f('blatt-tief')} opacity="0.45" />
      <path d={krause} />
      <Zug d="M10 0Q44 3 70 0M34 1L46-12M34 2L48 13M52 1L62-9M52 2L62 10" s="salat-ader" b={3} />
    </>
  ),
  bild: (
    <>
      <circle r="84" fill={f('holz')} />
      <Zug d={bogen(79, 185, 285)} s="holz-hell" b={4} />
      <circle r="74" fill={f('holz-tief')} />
      {[10, 58, 104, 150, 196, 244, 292, 332].map((w, i) => (
        <Teil key={w} von="salat" w={w} ton={i % 2 ? 'salat' : 'salat-tief'} g={i % 3 ? 0.98 : 1.04} />
      ))}
      {[32, 124, 218, 304].map((w, i) => (
        <Teil key={w} von="salat" w={w} ton={i % 2 ? 'salat-tief' : 'salat'} g={0.62} />
      ))}
      <Tomate x={-36} y={-26} w={10} />
      <Tomate x={34} y={-32} w={70} />
      <Tomate x={6} y={42} w={-30} />
      <Gurke x={44} y={16} />
      <Gurke x={-34} y={24} />
      <Gurke x={-2} y={-54} />
      <g fill="none" stroke={f('zwiebel')} strokeWidth="4">
        <ellipse cx="4" cy="-8" rx="17" ry="13" transform="rotate(24 4 -8)" />
        <ellipse cx="22" cy="24" rx="13" ry="10" transform="rotate(-30 22 24)" />
      </g>
      <g fill={f('olive')}>
        <circle cx="-14" cy="6" r="8.5" />
        <circle cx="62" cy="-10" r="8" />
        <circle cx="-22" cy="56" r="8" />
      </g>
      <Punkte
        liste={[
          [-17, 3],
          [59, -13],
          [-25, 53],
        ]}
        r={2.4}
        s="porzellan"
      />
    </>
  ),
};

const GRIFF = 'M-64-27H-76A19 19 0 0 0-95-8V8A19 19 0 0 0-76 27H-64ZM64-27H76A19 19 0 0 1 95-8V8A19 19 0 0 1 76 27H64Z';
const streu = zufall('tafel');
const korn = ([x, y]: Punkt, l: number) => {
  const [a, b] = auf(l, streu() * 180);
  return `M${z(x - a)} ${z(y - b)}l${z(2 * a)} ${z(2 * b)}`;
};
/** Reiskörner auf der linken Hälfte der Pfanne, kurze Striche in zwei Tönen */
const REIS = Array.from({ length: 120 }, (_, i): Punkt => [
  ((i % 12) - 11) * 5.4 + streu() * 5,
  (Math.floor(i / 12) - 4.5) * 11 + streu() * 8,
])
  .filter(([x, y]) => Math.hypot(x, y) < 52 && x < -7 - Math.sin(y / 15) * 7)
  .map((p) => korn(p, 2.6));
const KAROTTEN = [
  [14, -36],
  [40, -14],
  [12, 6],
  [38, 24],
  [12, 44],
] as const;
const warmes: Zeichnung = {
  form: (
    <>
      <path d={GRIFF} />
      <circle r="76" />
    </>
  ),
  mulde: <circle r="56" />,
  zeichen: 'M-18 30C-30 14-6 4-18-14C-24-22-20-28-16-32M4 30C-8 14 16 4 4-14C-2-22 2-28 6-32M26 30C14 14 38 4 26-14C20-22 24-28 28-32',
  bild: (
    <>
      <path d={GRIFF} fill={f('messing')} />
      <path d="M-66-13H-75A8 8 0 0 0-83-5V5A8 8 0 0 0-75 13H-66ZM66-13H75A8 8 0 0 1 83-5V5A8 8 0 0 1 75 13H66Z" fill={f('kupfer-tief')} />
      <circle r="76" fill={f('kupfer')} />
      <Zug d={bogen(71, 188, 285)} s="kupfer-hell" b={4} />
      <circle r="66" fill={f('zinn')} />
      <Schale r={66} rand={5} wand="sosse-tief" boden="sosse" />
      <Zug d="M27-46Q49-41 52-24M25-20Q31-6 52 4M25 20Q31 34 24 52M46 36Q38 45 34 44" s="bohne-tief" b={12} />
      <Zug d="M27-48Q49-43 52-26M25-22Q31-8 52 2M25 18Q31 32 24 50M46 34Q38 43 34 42" s="bohne" b={9} />
      <Punkte liste={KAROTTEN.map(([x, y]) => [x + 1, y + 3])} r={10} s="sosse-tief" />
      <Punkte liste={KAROTTEN} r={10} s="karotte" />
      <Punkte liste={KAROTTEN} r={5} s="karotte-hell" />
      <Punkte
        liste={[
          [30, -30],
          [48, 14],
          [24, 30],
          [56, -6],
        ]}
        r={5}
        s="reis"
      />
      <path
        d="M1-57C-14-42 6-28-2-14C-10 0 8 14 0 28C-6 40 2 48-1 57A57 57 0 0 1 1-57Z"
        transform="translate(3 3)"
        fill={f('sosse-tief')}
      />
      <path d="M1-57C-14-42 6-28-2-14C-10 0 8 14 0 28C-6 40 2 48-1 57A57 57 0 0 1 1-57Z" fill={f('reis')} />
      <Zug d={REIS.filter((_, i) => i % 4).join('')} s="reis-tief" b={3.4} />
      <Zug d={REIS.filter((_, i) => !(i % 4)).join('')} s="kruste" b={3.4} />
      <Stelle x={-34} y={2} w={-30} g={0.7}>
        <Minze />
      </Stelle>
    </>
  ),
};

const imLaib = (rx: number, ry: number): Punkt => {
  const [x, y] = auf(1000 * Math.sqrt(streu()), streu() * 360);
  return [z((x / 1000) * rx), z((y / 1000) * ry)];
};
const SESAM = Array.from({ length: 26 }, () => korn(imLaib(68, 38), 2.4)).join('');
const KUEMMEL = Array.from({ length: 9 }, () => korn(imLaib(66, 36), 2.4)).join('');
/** Kissen zwischen den Fingermulden, am Rand vom Laib beschnitten */
const KISSEN = Array.from({ length: 63 }, (_, i): Punkt => [((i % 9) - 4) * 18, (Math.floor(i / 9) - 3) * 16.5]).filter(
  (_, i) => i % 2 === 0,
);
const brot: Zeichnung = {
  form: <ellipse rx="96" ry="66" transform="rotate(-24)" />,
  mulde: <ellipse rx="74" ry="46" transform="rotate(-24)" />,
  zeichen:
    'M-34 24L34-24M-14 10C-26 6-28-4-24-10C-14-8-10 0-14 10ZM2-1C-10-5-12-15-8-21C2-19 6-11 2-1ZM18-12C6-16 4-26 8-32C18-30 22-22 18-12ZM-8 12C-4 24 6 28 13 25C13 14 4 8-8 12ZM8 1C12 13 22 17 29 14C29 3 20-3 8 1Z',
  bild: (
    <g transform="rotate(-24)">
      <ellipse rx="96" ry="66" fill={f('holz')} />
      <Zug d="M-86-22Q-40-34 0-58M60 50Q80 38 90 14M-70 42Q-40 60 0 61" s="holz-tief" b={2} o={0.6} />
      <ellipse cx="1" cy="5" rx="87" ry="57" fill={f('holz-tief')} />
      <ellipse rx="87" ry="57" fill={f('kruste')} />
      <ellipse rx="83" ry="53" cx="-1" cy="-1" fill={f('teig')} />
      <path d="M-79-8C-71-40-30-51 6-50" fill="none" stroke={f('kruste-hell')} strokeWidth="5" strokeLinecap="round" />
      <ellipse rx="73" ry="43" fill={f('kruste-tief')} />
      <g clipPath="url(#tafel-laib)">
        <path
          d={KISSEN.map(([x, y]) => raute(x, y, 11, 9.5)).join('')}
          fill={f('teig')}
          stroke={f('teig')}
          strokeWidth="7"
          strokeLinejoin="round"
        />
        <Zug d={KISSEN.map(([x, y]) => `M${x - 11} ${y}l11-9.5`).join('')} s="kruste-hell" b={2.5} />
      </g>
      <Zug d={SESAM} s="reis" b={3.8} />
      <Zug d={KUEMMEL} s="olive" b={3.2} />
    </g>
  ),
};

const RAUTEN = Array.from({ length: 45 }, (_, i): Punkt => {
  const reihe = Math.floor(i / 5);
  return [((i % 5) - 2) * 45 + (reihe % 2 ? 22.5 : 0), (reihe - 4) * 26];
}).filter(([x, y]) => Math.abs(x) < 95 && Math.abs(y) < 80);
const suesses: Zeichnung = {
  form: <rect x="-92" y="-68" width="184" height="136" rx="18" />,
  mulde: <rect x="-74" y="-50" width="148" height="100" rx="8" />,
  zeichen: 'M0-34L34 0L0 34L-34 0ZM-17-17L17 17M17-17L-17 17',
  bild: (
    <>
      <rect x="-92" y="-68" width="184" height="136" rx="18" fill={f('kupfer')} />
      <Zug d="M-86-30V-50A12 12 0 0 1-74-62H10" s="kupfer-hell" b={4} />
      <rect x="-80" y="-56" width="160" height="112" rx="8" fill={f('kupfer-tief')} />
      <g clipPath="url(#tafel-blech)">
        <rect x="-80" y="-56" width="160" height="112" fill={f('sirup')} />
        <path d={RAUTEN.map(([x, y]) => raute(x, y, 20.5, 24)).join('')} fill={f('baklava')} />
        <Zug d={RAUTEN.map(([x, y]) => `M${z(x - 17)} ${y}L${x} ${y - 19.5}`).join('')} s="baklava-hell" b={4} />
        <Zug d={RAUTEN.map(([x, y]) => `M${z(x + 16)} ${y + 2}L${x} ${y + 20.5}`).join('')} s="baklava-tief" b={3.5} />
        <path
          d={RAUTEN.map(([x, y]) => raute(x, y, 7, 8)).join('')}
          fill={f('pistazie')}
          stroke={f('pistazie')}
          strokeWidth="5"
          strokeLinejoin="round"
        />
        <Punkte
          liste={RAUTEN.flatMap(([x, y]): Punkt[] => [
            [x - 3, y - 4],
            [x + 4, y + 1],
          ])}
          r={2.4}
          s="pistazie-hell"
        />
        <path d="M-80-56H80V-50H-73V56H-80Z" fill={f('schatten')} opacity="0.28" />
      </g>
    </>
  ),
};

const KERNE = (
  [
    [10, 5, 0],
    [20, 10, 10],
    [29.5, 15, 4],
  ] as const
).flatMap(([r, n, w]) => Array.from({ length: n }, (_, i) => auf(r, (i * 360) / n + w)));
const TRAUBEN: Punkt[] = [
  [-22, 0],
  [0, -4],
  [22, 0],
  [-32, 16],
  [-11, 15],
  [11, 15],
  [32, 14],
  [-21, 31],
  [0, 32],
  [21, 30],
  [-10, 46],
  [11, 46],
  [0, 60],
];
const FEIGE = 'M0-34C5-34 5-25 9-19C22-10 28 2 26 13C24 27 12 33 0 33C-12 33-24 27-26 13C-28 2-22-10-9-19C-5-25-5-34 0-34Z';
const Feige = ({ x, y, w }: { x: number; y: number; w: number }) => (
  <Stelle x={x} y={y} w={w}>
    <path d={FEIGE} transform={`rotate(${-w})translate(3 5)rotate(${w})`} fill={f('schatten')} opacity="0.2" />
    <path d={FEIGE} fill={f('feige')} />
    <ellipse cy="9" rx="20.5" ry="18.5" fill={f('reis')} />
    <ellipse cy="10" rx="15" ry="13.5" fill={f('feige-innen')} />
    <Punkte
      liste={[
        [-8, 6],
        [0, 2],
        [8, 6],
        [-6, 14],
        [6, 14],
        [0, 9],
        [0, 19],
      ]}
      r={1.9}
      s="kruste-hell"
    />
  </Stelle>
);
const obst: Zeichnung = {
  form: <path d={gewellt(8, 92, 13)} />,
  mulde: <circle r="58" />,
  zeichen: 'M-26 10A26 26 0 1 0 26 10A26 26 0 0 0 8-15L12-32L0-24L-12-32L-8-15A26 26 0 0 0-26 10ZM-8 2V3M8 2V3M0 14V15M-13 16V17M13 16V17',
  bild: (
    <>
      <path d={gewellt(8, 92, 13)} fill={f('porzellan')} />
      <path d={gewellt(8, 84, 12)} fill="none" stroke={f('glasur')} strokeWidth="4" />
      <Schale r={72} rand={4} wand="porzellan-tief" boden="porzellan" />
      <Feige x={46} y={-34} w={38} />
      <Feige x={54} y={20} w={112} />
      <Stelle x={-24} y={-24}>
        <circle cx="3" cy="6" r="42" fill={f('schatten')} opacity="0.2" />
        <path d={stern(5, 17, 8)} transform="translate(-31 -31)rotate(-45)" fill={f('granat-tief')} />
        <circle r="42" fill={f('granat-tief')} />
        <circle r="37" fill={f('reis')} />
        <Punkte liste={KERNE} r={4.6} s="granat" />
        <Punkte liste={KERNE.map(([x, y]) => [x - 1.4, y - 1.5])} r={1.4} s="reis" />
        <Zug d={[20, 92, 164, 236, 308].map((w) => `M0 0L${auf(36, w).join(' ')}`).join('')} s="reis" b={3} />
      </Stelle>
      <Stelle x={-8} y={28}>
        <Punkte liste={TRAUBEN.map(([x, y]) => [x + 2, y + 5])} r={12} s="schatten" o={0.2} />
        <Zug d="M0-6Q6-16 18-18" s="holz-tief" b={5} />
        {TRAUBEN.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="12.5" fill={f(i % 3 ? 'traube' : 'traube-tief')} stroke={f('traube-rand')} strokeWidth="1.5" />
        ))}
        <Punkte liste={TRAUBEN.map(([x, y]) => [x - 4, y - 4])} r={2.8} s="porzellan" />
      </Stelle>
    </>
  ),
};

/** Kupferkanne mit Ayran von oben: Ausguss, Griff, Schaum mit Blasen und ein Blatt Minze */
/** Von oben. Sie liegt gedreht (70 Grad), damit der Henkel nicht unter die Gläser gerät; der Glanz ist schon darauf eingestellt. */
const Kanne = () => (
  <>
    <path d="M26 14C46 22 44 42 24 38" fill="none" stroke={f('kupfer-tief')} strokeWidth="8" strokeLinecap="round" />
    <path d="M-36-8C-41-24-48-36-56-46C-42-42-24-40-8-36Z" fill={f('kupfer')} />
    <Zug d="M-47-37L-34-24" s="kupfer-tief" b={4.5} />
    <circle r="37" fill={f('kupfer')} />
    <Zug d={bogen(33, 115, 215)} s="kupfer-hell" b={3.5} />
    <circle r="29.5" fill={f('porzellan-tief')} />
    <circle cx="1.5" cy="2" r="27.5" fill={f('porzellan')} />
    <Punkte liste={[200, 236, 40, 78, 120].map((w, i) => auf(22 - (i % 2) * 6, w))} r={2.4} s="schaum" />
    <Stelle x={-6} y={-2} w={-20} g={0.7}>
      <Minze />
    </Stelle>
  </>
);
const Tee = ({ r }: { r: number }) => (
  <>
    <circle r={r} fill={f('porzellan')} />
    <circle r={r - 5} fill="none" stroke={f('tomate')} strokeWidth="4" strokeDasharray="7 6" />
    <circle cx="2" cy="4" r={r * 0.62} fill={f('schatten')} opacity="0.2" />
    <circle r={r * 0.62} fill={f('messing')} />
    <circle r={r * 0.62 - 2.5} fill={f('porzellan')} />
    <circle r={r * 0.62 - 5} fill={f('tee')} />
    <path d={bogen(r * 0.62 - 9, 10, 120)} fill="none" stroke={f('tee-hell')} strokeWidth="5" strokeLinecap="round" />
    <Zug d={bogen(r * 0.62 - 10, 200, 250)} s="porzellan" b={3.5} />
  </>
);
/** Ein Tablett je Platz, mit Kanne und zwei Gläsern: So bleibt es auch leer ein Ding und eine Zahl */
const getraenke: Zeichnung = {
  form: <circle r="89" />,
  mulde: <circle r="70" />,
  zeichen:
    'M-25-33H15M-18-33C-18-13-29-8-29 11C-29 27-19 34-6 34C7 34 17 27 17 11C17-8 6-13 6-33M10-17C31-22 36 7 16 12M-25-33C-28-27-24-22-18-21',
  bild: (
    <>
      <circle r="89" fill={f('tablett-tief')} />
      <circle r="84" fill={f('tablett')} />
      <circle r="74" fill="none" stroke={f('tablett-tief')} strokeWidth="2.5" strokeDasharray="1 9" strokeLinecap="round" />
      <circle r="66" fill={f('tablett-tief')} />
      <circle cx="1.5" cy="2" r="64" fill={f('tablett-hell')} />
      <Zug d={bogen(79, 195, 262)} s="porzellan" b={4} />
      {[
        [-23, -16, 37],
        [36, -32, 27],
        [22, 41, 27],
      ].map(([x, y, r]) => (
        <circle key={y} cx={x! + 4} cy={y! + 6} r={r} fill={f('schatten')} opacity="0.28" />
      ))}
      <Stelle x={-23} y={-16} w={70}>
        <Kanne />
      </Stelle>
      <Stelle x={36} y={-32}>
        <Tee r={27} />
      </Stelle>
      <Stelle x={22} y={41}>
        <Tee r={27} />
      </Stelle>
    </>
  ),
};

const SPEISEBILD: Record<Speise, Zeichnung> = { datteln, suppe, salat, warmes, brot, suesses, obst, getraenke };

/** Der leere Teller: derselbe Umriss in Porzellan, in der Mitte ganz klein aufgemalt, was hier noch fehlt */
const Leer = ({ form, mulde, zeichen }: Zeichnung) => (
  <>
    <g fill={f('porzellan')} stroke={f('saum')} strokeWidth="3">
      {form}
    </g>
    <g fill={f('porzellan')}>{form}</g>
    <g fill={f('porzellan-tief')}>{mulde}</g>
    <g fill={f('mulde')} transform="translate(2.5 3)">
      {mulde}
    </g>
    <g fill="none" stroke={f('saum')} strokeWidth="3">
      {mulde}
    </g>
    <path d={zeichen} fill="none" stroke={f('zeichen')} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
  </>
);

/**
 * Vorrat der Speisen, einmal je Seite und nur die gebrauchten: der volle Teller, der leere und der bloße Umriss (Schatten und
 * Goldrand). Die Gedecke (`Tafelteile.tsx`) zeigen nur darauf. Versteckt über die Größe, nicht über `display: none`. Nur auf dem
 * Server: Die Zeichnungen gehören nicht ins Skript der Seite.
 */
export function Speisenvorrat({ speisen }: { speisen: Iterable<Speise> }) {
  const da = new Set(speisen);
  return (
    <svg width="0" height="0" aria-hidden="true" className="pointer-events-none absolute">
      <clipPath id="tafel-laib">
        <ellipse rx="71" ry="41" />
      </clipPath>
      <clipPath id="tafel-blech">
        <rect x="-80" y="-56" width="160" height="112" rx="8" />
      </clipPath>
      {SPEISEN.filter((s) => da.has(s)).map((s) => (
        <g key={s}>
          {SPEISEBILD[s].teil ? (
            <symbol id={`tafel-${s}-teil`} overflow="visible">
              {SPEISEBILD[s].teil}
            </symbol>
          ) : null}
          <symbol id={`tafel-${s}`} overflow="visible">
            {SPEISEBILD[s].bild}
          </symbol>
          <symbol id={`tafel-${s}-leer`} overflow="visible">
            <Leer {...SPEISEBILD[s]} />
          </symbol>
          <symbol id={`tafel-${s}-form`} overflow="visible">
            {SPEISEBILD[s].form}
          </symbol>
        </g>
      ))}
    </svg>
  );
}
