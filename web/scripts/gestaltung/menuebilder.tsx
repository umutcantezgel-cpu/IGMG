// Bilder in den Klappfeldern des Kopfes (ADR 0055): je Bereich eine gezeichnete Szene als SVG-Datei. Als Datei und nicht im HTML,
// weil der Kopf auf jeder Seite steht – der Browser holt das Bild erst, wenn das Menü aufgeht.
// Aufruf: pnpm exec tsx scripts/gestaltung/menuebilder.tsx
import { readFileSync, writeFileSync } from 'node:fs';
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Buchstaender } from '../../src/components/verwaltung/druckwerkstatt/faltblatt/Innenraum';
import { f, Kacheln, kiel } from '../../src/components/verwaltung/druckwerkstatt/faltblatt/zeichnen';
import { stern } from '../../src/lib/ornament/stern';

const reihe = (n: number) => Array.from({ length: n }, (_, i) => i);

/** Hängelampe aus Glas, `y` ist die Oberkante des Bauches */
const Lampe = ({ x, y, k = 1, von = 0 }: { x: number; y: number; k?: number; von?: number }) => (
  <g>
    <path d={`M${x} ${von}V${y - 34 * k}`} stroke={f('gold')} strokeWidth="3" />
    <circle cx={x} cy={y + 14 * k} r={62 * k} fill={f('lampe')} fillOpacity=".16" />
    <circle cx={x} cy={y + 14 * k} r={42 * k} fill={f('lampe')} fillOpacity=".2" />
    <path
      transform={`translate(${x} ${y}) scale(${k})`}
      d="M-20-34H20L12-12C34-3 37 27 16 40L21 54H-21L-16 40C-37 27-34-3-12-12Z"
      fill={f('lampe')}
      stroke={f('gold')}
      strokeWidth="4"
      strokeLinejoin="round"
    />
    <path transform={`translate(${x} ${y}) scale(${k})`} d={stern(8, 13, 9)} fill={f('koralle')} />
  </g>
);

/** Arkade: drei Bögen aus abwechselnd roten und weißen Steinen, in jedem eine Lampe */
function Moschee() {
  const boegen = [
    { x: 34, b: 156, y: 150, lampe: 292, k: 0.8 },
    { x: 218, b: 204, y: 92, lampe: 262, k: 1.1 },
    { x: 450, b: 156, y: 150, lampe: 292, k: 0.8 },
  ];
  return (
    <>
      <path d="M0 40H640V480H0Z" fill={f('weiss')} />
      <path d="M0 40H640V60H0Z" fill={f('gold')} />
      <Kacheln
        id="fries"
        art="acht"
        breite={40}
        feld={[0, 0, 640, 40]}
        mitte={[20, 20]}
        grund="kobalt"
        farben={['tuerkis-hell', 'koralle']}
        linien={[['weiss', 2]]}
      />
      {boegen.map(({ x, b, y, lampe, k }) => (
        <g key={x}>
          <path d={kiel(x, y, b, 480 - y)} fill="none" stroke={f('koralle')} strokeWidth="40" strokeMiterlimit="1" />
          <path d={kiel(x, y, b, 480 - y)} fill="none" stroke={f('weiss')} strokeWidth="40" strokeMiterlimit="1" strokeDasharray="19 19" />
          <path d={kiel(x, y, b, 480 - y)} fill={f('kobalt')} stroke={f('gold')} strokeWidth="5" />
          <clipPath id={`b${x}`}>
            <path d={kiel(x, y, b, 480 - y)} />
          </clipPath>
          <g clipPath={`url(#b${x})`}>
            <Kacheln
              id={`s${x}`}
              art="acht"
              breite={52}
              feld={[x, 402, b, 78]}
              mitte={[x + b / 2, 428]}
              grund="tuerkis"
              farben={['tuerkis-hell', 'gold']}
              linien={[['weiss', 2]]}
            />
            <path d={`M${x} 396h${b}v8h${-b}Z`} fill={f('gold')} />
            <Lampe x={x + b / 2} y={lampe} k={k} von={y} />
          </g>
        </g>
      ))}
      {[0, 190, 422, 606].map((x, i) => (
        <g key={x}>
          <path d={`M${x} 300h${i % 3 ? 28 : 34}V480h${i % 3 ? -28 : -34}Z`} fill={f('gruen-700')} />
          <path
            d={`M${x - 6} 286h${i % 3 ? 40 : 46}v16h${i % 3 ? -40 : -46}ZM${x - 6} 464h${i % 3 ? 40 : 46}v16h${i % 3 ? -40 : -46}Z`}
            fill={f('gold')}
          />
        </g>
      ))}
    </>
  );
}

/** Aufgeschlagenes Buch auf dem Ständer vor einem gefliesten Bogen, darüber eine Lampe. Die Seiten bleiben leer. */
function Islam() {
  return (
    <>
      <path d={kiel(96, 6, 448, 474)} fill={f('gold')} />
      <path d={kiel(108, 22, 424, 458)} fill={f('gruen-950')} />
      <clipPath id="nische">
        <path d={kiel(128, 48, 384, 432)} />
      </clipPath>
      <path d={kiel(128, 48, 384, 432)} fill={f('gold')} stroke={f('gold')} strokeWidth="6" />
      <g clipPath="url(#nische)">
        <Kacheln
          id="wand"
          art="acht"
          breite={96}
          feld={[128, 48, 384, 432]}
          mitte={[320, 210]}
          grund="tuerkis"
          farben={['tuerkis-hell', 'koralle']}
          linien={[['weiss', 3.5]]}
        />
        <path d="M128 424H512V480H128Z" fill={f('koralle')} />
        <path d="M128 416H512V426H128Z" fill={f('gold')} />
      </g>
      <Lampe x={320} y={150} k={1.15} von={48} />
      <g transform="translate(320 462) scale(2.1) translate(-1130 -934)">
        <Buchstaender />
      </g>
    </>
  );
}

/** Vier Fliesen, eine je Organisation: Erst zusammen ergeben sie den Stern. */
function Organisationen() {
  const s = 214;
  const glasuren = [
    ['kobalt', 'tuerkis-hell'],
    ['tuerkis', 'lampe'],
    ['gruen-950', 'gold'],
    ['gold', 'kobalt'],
  ] as const;
  return (
    <g transform="translate(320 226)">
      {glasuren.map(([grund, zeichen], i) => {
        const [x, y] = [i % 2 ? 3 : -s - 3, i > 1 ? 3 : -s - 3];
        const [ex, ey] = [i % 2 ? s : 0, i > 1 ? s : 0];
        return (
          <g key={grund} transform={`translate(${x} ${y})`}>
            <clipPath id={`f${i}`}>
              <path d={`M0 0H${s}V${s}H0Z`} />
            </clipPath>
            <g clipPath={`url(#f${i})`}>
              <path d={`M0 0H${s}V${s}H0Z`} fill={f(grund)} />
              <g transform={`translate(${i % 2 ? 0 : s} ${i > 1 ? 0 : s})`}>
                <path d={stern(8, 196, 150)} fill={f(zeichen)} />
                <path d={stern(8, 140, 107)} fill={f('weiss')} />
                <path d={stern(8, 112, 86)} fill={f('koralle')} />
                <path d={stern(8, 58, 44)} fill={f('weiss')} />
              </g>
              <path d={stern(8, 52, 40)} transform={`translate(${ex} ${ey})`} fill={f('weiss')} />
              <path d={stern(8, 34, 26)} transform={`translate(${ex} ${ey})`} fill={f(zeichen)} />
            </g>
          </g>
        );
      })}
    </g>
  );
}

const FARBEN = ['koralle', 'lampe', 'gold', 'gruen-700', 'weiss', 'tuerkis-hell', 'gruen-950'];
const Buecher = ({ x, boden, n, von }: { x: number; boden: number; n: number; von: number }) => {
  const zufall = (i: number) => ((i + von) * 7) % 11;
  const dicke = (i: number) => 15 + (zufall(i) % 4) * 4;
  return (
    <>
      {reihe(n).map((i) => {
        const s = zufall(i);
        const b = dicke(i);
        const h = 78 + ((s * 5) % 34);
        const hier = reihe(i).reduce((summe, k) => summe + dicke(k) + 2, x);
        return (
          <g key={i}>
            <path d={`M${hier} ${boden}v${-h}h${b}v${h}Z`} fill={f(FARBEN[(s + von) % FARBEN.length]!)} />
            <path d={`M${hier} ${boden - h + 13}h${b}m${-b} 7h${b}M${hier} ${boden - 14}h${b}`} stroke={f('gold-tief')} strokeWidth="3" />
          </g>
        );
      })}
    </>
  );
};

/** Wandnischen einer Schule: Bücher, Schreibzeug, Fliesen */
function Bildung() {
  const nischen = [
    { x: 22, y: 118, b: 176 },
    { x: 218, y: 56, b: 204 },
    { x: 442, y: 118, b: 176 },
  ];
  return (
    <>
      {nischen.map(({ x, y, b }, i) => (
        <g key={x}>
          <path d={kiel(x - 12, y - 16, b + 24, 496 - y)} fill={f('gold')} />
          <path d={kiel(x, y, b, 480 - y)} fill={f('gruen-950')} />
          <path d={kiel(x, y, b, 480 - y)} fill={f(i === 1 ? 'koralle' : 'kobalt')} />
          <path d={`M${x} 296h${b}v12h${-b}ZM${x} 452h${b}v28h${-b}Z`} fill={f('gold')} />
        </g>
      ))}
      <Buecher x={32} boden={452} n={6} von={1} />
      <Buecher x={228} boden={296} n={8} von={6} />
      <Buecher x={452} boden={452} n={6} von={9} />
      {/* Rohrfedern im Köcher, daneben das Tintenfass */}
      <path d="M66 206 82 250M88 194 88 250M112 204 98 250" stroke={f('lampe')} strokeWidth="8" strokeLinecap="round" />
      <path d="M66 236H112L106 296H72Z" fill={f('koralle')} stroke={f('gold')} strokeWidth="4" />
      <path d="M130 262H176L184 296H122Z" fill={f('tuerkis-hell')} stroke={f('gold')} strokeWidth="4" />
      <path d="M140 250H166V262H140Z" fill={f('gold')} />
      {/* Drei Sternfliesen lehnen in der Mitte */}
      <g transform="translate(320 380)">
        <path d="M-84-72H-4V8H-84Z" transform="rotate(-6)" fill={f('kobalt')} stroke={f('gold')} strokeWidth="4" />
        <path d={stern(8, 32, 24)} transform="rotate(-6) translate(-44 -32)" fill={f('tuerkis-hell')} />
        <path d="M-14-60H76V72H-14Z" fill={f('weiss')} stroke={f('gold')} strokeWidth="4" />
        <path d={stern(8, 38, 29)} transform="translate(31 6)" fill={f('tuerkis')} />
        <path d={stern(8, 17, 13)} transform="translate(31 6)" fill={f('gold')} />
        <path d="M-86-2H-20V72H-86Z" fill={f('lampe')} stroke={f('gold')} strokeWidth="4" />
        <path d={stern(8, 27, 20.7)} transform="translate(-53 35)" fill={f('koralle')} />
      </g>
      {/* Laterne */}
      <Lampe x={530} y={214} k={0.95} von={118} />
    </>
  );
}

const css = readFileSync('src/app/globals.css', 'utf8');
const wert = (name: string) => {
  const hex = css.match(new RegExp(`--color-${name}: (#[0-9a-f]{3,8});`))?.[1];
  if (!hex) throw new Error(`Token --color-${name} fehlt in globals.css`);
  return hex;
};
const bilder: Record<string, ReactElement> = {
  moschee: <Moschee />,
  islam: <Islam />,
  organisationen: <Organisationen />,
  bildung: <Bildung />,
};
for (const [name, bild] of Object.entries(bilder)) {
  const kern = renderToStaticMarkup(
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480" width="640" height="480">
      {bild}
    </svg>,
  ).replace(/var\(--color-([a-z0-9-]+)\)/g, (_, t: string) => wert(t));
  const datei = `public/gestaltung/menue-${name}.svg`;
  writeFileSync(datei, `${kern}\n`);
  console.log(datei, kern.length);
}
