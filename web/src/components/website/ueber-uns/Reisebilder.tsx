import '@/app/gestaltung/reise.css';
import type { ReactNode } from 'react';
import { kiel, Linie, reihe, Schein, Stern } from '@/components/website/ornament/dinge/form';
import { kessel, tee, zelt } from '@/components/website/ornament/dinge/gemeinschaft';
import { laterne } from '@/components/website/ornament/dinge/gebet';
import type { Symbolschluessel } from '@/lib/validierung/seiteninhalte/ueber-uns';

/**
 * Bilder zum „Weg der Gemeinde“ (ADR 0055, Welle 13): je Station eine gezeichnete Szene auf derselben Bodenlinie. Sie zeigen
 * ein Haus, eine Halle, einen Umzug – nicht die wirklichen Gebäude in Wetzlar; sobald die Gemeinde Fotos hinterlegt, stehen
 * die Fotos dort. Zeichenfläche 480 breit, Boden bei 480; der Keller liegt darunter (bis 660). Rein dekorativ.
 */

/**
 * Jede Szene gibt es dunkel und, als eigene Lage genau darüber, mit Licht (`licht`): Kommt der Läufer der Fahrt an der Station
 * vorbei, blendet die obere Lage ein (`reise-an` in `reise.css`). Ohne Rollsteuerung brennt überall Licht.
 */

/** Rechteckfenster mit Kreuz; `an`: Lampenlicht dahinter, mit einem Hof um den Rahmen */
function Fenster({ x, y, b = 40, h = 54, an = false }: { x: number; y: number; b?: number; h?: number; an?: boolean }) {
  return (
    <>
      {an ? <rect x={x - 16} y={y - 16} width={b + 32} height={h + 32} rx="8" className="fill-lampe opacity-25" /> : null}
      <rect x={x - 5} y={y - 5} width={b + 10} height={h + 10} className="fill-minze" />
      <rect x={x} y={y} width={b} height={h} className={an ? 'fill-lampe' : 'fill-gruen-950'} />
      <Linie d={`M${x + b / 2} ${y}V${y + h}M${x} ${y + h * 0.4}H${x + b}`} f="stroke-minze" b={3} />
    </>
  );
}

type Bogenmass = { x: number; y: number; b: number; h: number };

/** Sterne im Gitter eines Bogenfensters, von unten gezählt; `ab` lässt die unteren weg, wenn etwas davor steht */
function Fenstersterne({ x, y, b, h, f, ab = 0 }: Bogenmass & { f: string; ab?: number }) {
  const n = Math.round((h - b * 0.5) / (b * 0.62));
  return Array.from({ length: n - ab }, (_, i) => (
    <Stern key={i} x={x + b / 2} y={y + h - b * 0.36 - (i + ab) * b * 0.62} r={b * 0.27} f={f} />
  ));
}

/** Bogenfenster mit Sternengitter */
function Bogenfenster({ x, y, b, h, glas }: Bogenmass & { glas: string }) {
  return (
    <>
      <path d={kiel(x - 7, y - 10, b + 14, h + 10)} className="fill-gold" />
      <path d={kiel(x, y, b, h)} className={glas} />
      <Fenstersterne x={x} y={y} b={b} h={h} f="fill-gruen-950/45" />
      <path d={`M${x - 12} ${y + h}H${x + b + 12}v8H${x - 12}z`} className="fill-minze" />
    </>
  );
}

/** Satteldach mit Ziegelreihen: First bei (m, y), Traufe bei y + h */
function Dach({ m, y, b, h, f, reihen = 4 }: { m: number; y: number; b: number; h: number; f: string; reihen?: number }) {
  return (
    <>
      <path d={`M${m} ${y}L${m + b / 2} ${y + h}v12H${m - b / 2}v-12z`} className={f} />
      <path d={`M${m} ${y}L${m + b / 2} ${y + h}v12H${m}z`} className="dinge-schatten" />
      <Linie
        d={reihe(reihen, (i) => {
          const t = (i + 1) / (reihen + 1);
          return `M${m - (b / 2) * t} ${y + h * t}H${m + (b / 2) * t}`;
        })}
        f="stroke-gruen-950/35"
        b={2.5}
      />
    </>
  );
}

/** Kleines Ding aus dem Bilderschatz, steht mit der Unterkante auf `y` */
const Ding = ({ x, y, g, children }: { x: number; y: number; g: number; children: ReactNode }) => (
  <svg x={x} y={y - g} width={g} height={g} viewBox="0 0 200 200">
    {children}
  </svg>
);

/** 1 · Ein Haus bei Nacht, alle Fenster dunkel; unter dem Boden liegt ein Kellerraum */
const keller = (
  <>
    <rect x="318" y="60" width="34" height="90" className="fill-salbei" />
    <path d="M90 210H390V480H90z" className="fill-salbei" />
    <path d="M240 210H390V480H240z" className="dinge-schatten" />
    <Dach m={240} y={64} b={360} h={146} f="fill-zypresse" />
    <Fenster x={130} y={256} />
    <Fenster x={220} y={256} />
    <Fenster x={310} y={256} />
    <Fenster x={130} y={366} />
    <Fenster x={310} y={366} />
    <path d="M212 364h56v116h-56z" className="fill-gruen-950" />
    <path d="M219 371h42v109h-42z" className="fill-gruen-800" />
    <circle cx="254" cy="428" r="4" className="fill-gold" />
    <path d="M200 472h80v8h-80z" className="fill-minze" />
    {/* Der Keller im Schnitt */}
    <path d="M60 480H420V652a8 8 0 0 1-8 8H68a8 8 0 0 1-8-8z" className="fill-zypresse" />
    <path d="M84 496H396V636H84z" className="fill-gruen-950" />
    <path d="M226 536h28l7 22a21 16 0 0 1-42 0z" className="fill-gold-tief" />
    <Linie d="M108 548h62M108 588h62M240 496v40" f="stroke-gruen-800" b={5} />
    <path d="M84 616H396V636H84z" className="fill-gruen-800" />
  </>
);
/** Im Keller geht die Lampe an: Teppich, Regal, Nische – hier beginnt die Geschichte und mit ihr das Licht der Fahrt */
const kellerlicht = (
  <>
    <path d="M84 496H396V636H84z" className="fill-lampe" />
    <path d="M84 496H396V506H84z" className="fill-gold" />
    <Linie d="M240 506v28" f="stroke-gruen-950" b={3} />
    <Schein x={240} y={548} r={46} />
    <path d="M226 536h28l7 22a21 16 0 0 1-42 0z" className="fill-gold" />
    <Linie d="M108 548h62M108 588h62" f="stroke-gruen-800" b={5} />
    <path
      d="M112 520h9v28h-9zM123 526h8v22h-8zM133 518h10v30h-10zM147 524h8v24h-8zM114 562h10v26h-10zM128 566h8v22h-8zM140 560h9v28h-9z"
      className="fill-koralle"
    />
    <path d="M123 526h8v22h-8zM147 524h8v24h-8zM128 566h8v22h-8z" className="fill-gruen-700" />
    <path d="M84 616H396V636H84z" className="fill-koralle" />
    <path d={reihe(9, (i) => `${kiel(92 + i * 34, 619, 24, 17)}`)} className="fill-gruen-950" />
    <path d={kiel(330, 530, 44, 86)} className="fill-gruen-700" />
    <path d={kiel(338, 542, 28, 74)} className="fill-minze" />
    <Stern x={352} y={582} r={11} f="fill-koralle" />
  </>
);

/** 2 · Ein größeres Haus, über der Tür hängt eine Lampe */
const haus = (
  <>
    <rect x="112" y="46" width="36" height="86" className="fill-minze" />
    <path d="M60 176H420V480H60z" className="fill-weiss" />
    <path d="M240 176H420V480H240z" className="dinge-schatten" />
    <Dach m={240} y={30} b={428} h={146} f="fill-koralle" />
    <path d={kiel(222, 92, 36, 62)} className="fill-gruen-950" />
    <Fenster x={96} y={220} />
    <Fenster x={174} y={220} />
    <Fenster x={266} y={220} />
    <Fenster x={344} y={220} />
    <path d="M60 312H420v12H60z" className="fill-gruen-700" />
    <Fenster x={92} y={356} b={60} h={66} />
    <Fenster x={328} y={356} b={60} h={66} />
    <path d={kiel(190, 330, 100, 150)} className="fill-gruen-700" />
    <path d={kiel(200, 344, 80, 136)} className="fill-gruen-950" />
    <path d="M200 382l24 10V480H200z" className="fill-koralle" />
    <path d="M280 382l-24 10V480h24z" className="fill-koralle" />
    <path d="M176 472h128v8H176z" className="fill-minze" />
  </>
);
const hauslicht = (
  <>
    <path d={kiel(222, 92, 36, 62)} className="fill-lampe" />
    <Fenster x={174} y={220} an />
    <Fenster x={344} y={220} an />
    <Fenster x={92} y={356} b={60} h={66} an />
    <Fenster x={328} y={356} b={60} h={66} an />
    <path d={kiel(200, 344, 80, 128)} className="fill-lampe" />
    <path d="M200 382l24 10V472H200z" className="fill-koralle" />
    <path d="M280 382l-24 10V472h24z" className="fill-koralle" />
    <Schein x={240} y={392} r={26} />
    <path d="M234 380h12l5 14a11 10 0 0 1-22 0z" className="fill-gold" />
  </>
);

/** 3 · Halle mit drei hohen Fenstern: Platz für viele */
const HALLENFENSTER: readonly Bogenmass[] = [42, 130, 376].map((x) => ({ x, y: 258, b: 62, h: 158 }));
const halle = (
  <>
    <path d="M8 196H472V480H8z" className="fill-weiss" />
    <path d="M330 196H472V480H330z" className="dinge-schatten" />
    <path d="M46 120H434L480 196v12H0v-12z" className="fill-zypresse" />
    <Linie d="M36 138H444M25 157H455M13 176H467" f="stroke-gruen-950/35" b={2.5} />
    <path d="M8 208H472v16H8z" className="fill-gold" />
    <path d={reihe(19, (i) => `M${20 + i * 24} 211l7 5-7 5-7-5z`)} className="fill-koralle" />
    <Bogenfenster x={42} y={258} b={62} h={158} glas="fill-gruen-700" />
    <Bogenfenster x={130} y={258} b={62} h={158} glas="fill-koralle" />
    <Bogenfenster x={376} y={258} b={62} h={158} glas="fill-gruen-700" />
    <path d={kiel(226, 252, 124, 228)} className="fill-gruen-950" />
    <path d={kiel(236, 268, 104, 212)} className="fill-gold" />
    <path d={kiel(242, 278, 92, 202)} className="fill-koralle" />
    <Linie d="M288 300V480" f="stroke-gold" b={4} />
    <Stern x={265} y={392} r={16} f="fill-gold" />
    <Stern x={311} y={392} r={16} f="fill-gold" />
    <circle cx="278" cy="430" r="4.500" className="fill-lampe" />
    <circle cx="298" cy="430" r="4.500" className="fill-lampe" />
    <path d="M8 456H222v24H8zM354 456H472v24H354z" className="fill-minze" />
  </>
);
/** Die Sterne im Gitter leuchten, und durch den Türspalt fällt Licht */
const hallenlicht = (
  <>
    {HALLENFENSTER.map((m) => (
      <Fenstersterne key={m.x} {...m} f="fill-lampe" />
    ))}
    <path d="M285 296h6V480h-6z" className="fill-lampe" />
  </>
);

/** 4 · Ein Fest im Freien: Lichterkette, Zelt, gedeckter Tisch */
const LATERNEN = [
  [66, 142, 'fill-koralle'],
  [116, 164, 'fill-gold'],
  [168, 168, 'fill-gruen-700'],
  [222, 157, 'fill-koralle'],
  [276, 137, 'fill-gold'],
  [334, 130, 'fill-gruen-700'],
  [394, 127, 'fill-koralle'],
] as const;
const laternen = LATERNEN.map(([x, y, f]) => <path key={x} d={`M${x - 8} ${y}h16v6l8 10v14l-8 10h-16l-8-10v-14l8-10z`} className={f} />);
const laternenkerne = LATERNEN.map(([x, y]) => `M${x - 6} ${y + 14}h12v18h-12z`).join('');
const fest = (
  <>
    <Ding x={4} y={480} g={250}>
      {zelt}
    </Ding>
    <Linie d="M20 480V96M460 480V96" f="stroke-gruen-950" b={8} />
    <Stern x={20} y={88} r={15} f="fill-gold" />
    <Stern x={460} y={88} r={15} f="fill-gold" />
    <Linie d="M20 104Q130 208 240 150T460 104" f="stroke-gruen-950" b={3} />
    {laternen}
    <path d={laternenkerne} className="fill-gruen-950/45" />
    <path d="M214 372H466V480H450V392H230V480H214z" className="fill-gruen-950" />
    <path
      d="M204 360H476V426l-17 14-17-14-17 14-17-14-17 14-17-14-17 14-17-14-17 14-17-14-17 14-17-14-17 14-17-14-17 14-17-14z"
      className="fill-koralle"
    />
    <path d="M204 360H476v12H204z" className="fill-gold" />
    <Ding x={214} y={362} g={96}>
      {kessel}
    </Ding>
    <Ding x={304} y={362} g={76}>
      {tee}
    </Ding>
    <Ding x={384} y={362} g={76}>
      {tee}
    </Ding>
  </>
);

const festlicht = (
  <>
    {LATERNEN.map(([x, y]) => (
      <Schein key={x} x={x} y={y + 24} r={30} />
    ))}
    {laternen}
    <path d={laternenkerne} className="fill-lampe" />
  </>
);

/** 5 · Offene Tür: Der Teppich liegt bis auf den Hof, die Schuhe stehen davor */
const tuerfluegel = (
  <>
    <path d="M134 322L176 350V480H134z" className="fill-koralle" />
    <path d="M346 322L304 350V480h42z" className="fill-koralle" />
    <Stern x={155} y={412} r={13} f="fill-gold" />
    <Stern x={325} y={412} r={13} f="fill-gold" />
    <path d="M196 456H284L330 480H150z" className="fill-gruen-800" />
    <Linie d="M194 464H286M174 474H306" f="stroke-gold" b={2.5} />
  </>
);
const offen = (
  <>
    <path d="M24 130H456V480H24z" className="fill-minze" />
    <path d="M12 104H468v30H12z" className="fill-weiss" />
    <path d={reihe(12, (i) => `M${12 + i * 38} 104l19-26 19 26z`)} className="fill-weiss" />
    <path d="M24 146H456v22H24z" className="fill-gruen-700" />
    {Array.from({ length: 11 }, (_, i) => (
      <Stern key={i} x={44 + i * 39.2} y={157} r={8.5} f="fill-lampe" />
    ))}
    <path d={kiel(112, 186, 256, 294)} className="fill-gruen-950" />
    <path d={kiel(126, 208, 228, 272)} className="fill-gold" />
    <path d={kiel(134, 220, 212, 260)} className="fill-gruen-950" />
    <Linie d="M240 222v74" f="stroke-gold-tief" b={3} />
    <path d="M222 296h36l10 30a28 22 0 0 1-56 0z" className="fill-gold-tief" />
    <path d={kiel(206, 372, 68, 90)} className="fill-gruen-800" />
    {tuerfluegel}
    <Ding x={16} y={480} g={110}>
      {laterne}
    </Ding>
    <path
      d="M372 466q2-14 12-13 8 1 10 13 1 10-1 14h-20q-2-6-1-14zM398 466q2-14 12-13 8 1 10 13 1 10-1 14h-20q-2-6-1-14z"
      className="fill-koralle"
    />
    <path d="M430 470q2-10 9-10t9 10q1 6-1 10h-16q-2-4-1-10z" className="fill-gold" />
  </>
);

const offenlicht = (
  <>
    <path d={kiel(134, 220, 212, 260)} className="fill-lampe" />
    <Schein x={240} y={318} r={64} />
    <Linie d="M240 222v74" f="stroke-gold" b={3} />
    <path d="M222 296h36l10 30a28 22 0 0 1-56 0z" className="fill-gold" />
    <path d={kiel(206, 372, 68, 90)} className="fill-gruen-700" />
    <path d={kiel(216, 388, 48, 74)} className="fill-minze" />
    {tuerfluegel}
  </>
);

/** 6 · Umzug: Handkarren mit Kisten, eingerolltem Teppich und Lampe vor dem neuen Haus */
const deichsel = <Linie d="M258 434L330 398" f="stroke-gruen-950" b={8} />;
const umzug = (
  <>
    <path d="M150 150H470V480H150z" className="fill-weiss" />
    <path d="M330 150H470V480H330z" className="dinge-schatten" />
    <path d="M138 126H480v30H138z" className="fill-gruen-700" />
    <path d="M150 156H470v14H150z" className="fill-gold" />
    <Bogenfenster x={184} y={206} b={58} h={120} glas="fill-salbei" />
    <Bogenfenster x={378} y={206} b={58} h={120} glas="fill-salbei" />
    <path d={kiel(266, 196, 88, 284)} className="fill-gruen-950" />
    <path d={kiel(275, 212, 70, 268)} className="fill-gruen-800" />
    <path d="M275 256l22 12V480h-22z" className="fill-salbei" />
    {/* Karren */}
    <path d="M36 280h86v76H36z" className="fill-gold" />
    <path d="M122 280v76H79v-76z" className="dinge-schatten" />
    <path d="M72 280h14v30H72z" className="fill-koralle" />
    <path d="M24 356h104v72H24z" className="fill-minze" />
    <path d="M70 356h14v28H70z" className="fill-gruen-700" />
    <path d="M136 340h88v88h-88z" className="fill-gold" />
    <path d="M180 340h44v88h-44z" className="dinge-schatten" />
    <Stern x={180} y={384} r={20} f="fill-koralle" />
    <Ding x={140} y={342} g={84}>
      {laterne}
    </Ding>
    <path d="M8 318L250 262l8 26L16 346z" className="fill-koralle" />
    <Linie d="M46 310l8 26M206 273l8 26" f="stroke-gold" b={5} />
    <circle cx="254" cy="275" r="14" className="fill-gruen-950" />
    <circle cx="254" cy="275" r="8" className="fill-koralle" />
    <path d="M8 428H258v12H8z" className="fill-gruen-950" />
    {deichsel}
    {[70, 196].map((x) => (
      <g key={x}>
        <circle cx={x} cy="450" r="30" className="fill-gruen-950" />
        <circle cx={x} cy="450" r="21" className="fill-gold" />
        <Stern x={x} y={450} r={19} f="fill-gruen-950" />
        <circle cx={x} cy="450" r="5" className="fill-gold" />
      </g>
    ))}
  </>
);

/** Vor dem linken Fenster steht der Karren: Dort leuchtet nur der oberste Stern */
const umzugslicht = (
  <>
    <Fenstersterne x={184} y={206} b={58} h={120} f="fill-lampe" ab={2} />
    <Fenstersterne x={378} y={206} b={58} h={120} f="fill-lampe" />
    <path d={kiel(275, 212, 70, 268)} className="fill-lampe" />
    <path d="M275 256l22 12V480h-22z" className="fill-salbei" />
    {deichsel}
  </>
);

/** Szene samt dem, was sie am Boden braucht: `licht` = die Lage mit Licht, `tuer` = Mitte und Breite des Wegs vor der Tür, `fuss` = Kanten, die Schatten werfen */
type Szene = { bild: ReactNode; licht: ReactNode; tuer?: readonly [number, number]; fuss: readonly [number, number] };
const HAUS: Szene = { bild: haus, licht: hauslicht, tuer: [240, 128], fuss: [60, 420] };
const HALLE: Szene = { bild: halle, licht: hallenlicht, tuer: [288, 124], fuss: [8, 472] };
const OFFEN: Szene = { bild: offen, licht: offenlicht, tuer: [240, 180], fuss: [24, 456] };
const UMZUG: Szene = { bild: umzug, licht: umzugslicht, tuer: [310, 88], fuss: [150, 470] };
const FEST: Szene = { bild: fest, licht: festlicht, fuss: [6, 466] };

/** Welche Szene zu welchem Zeichen der Verwaltung gehört; kommt ein Zeichen öfter vor, wechselt das Bild */
const SZENEN: Record<Symbolschluessel, readonly Szene[]> = {
  haus: [HAUS],
  gebaeude: [HAUS, HALLE],
  gemeinde: [HALLE, OFFEN],
  standort: [UMZUG],
  aufwaerts: [UMZUG, HALLE],
  herz: [FEST],
};

/** `wievielte`: zum wievielten Mal das Zeichen auf dem Weg vorkommt (ab 0) */
export function Reisebild({ symbol, wievielte, keller: unten }: { symbol: Symbolschluessel; wievielte: number; keller: boolean }) {
  const bilder = SZENEN[symbol];
  const szene = bilder[wievielte % bilder.length];
  const { bild, licht, tuer, fuss } = szene;
  const flaeche = unten ? '0 0 480 660' : '0 0 480 480';
  return (
    <>
      {unten ? null : (
        <>
          {tuer ? <Zuweg mitte={tuer[0] / 4.8} breite={tuer[1] / 4.8} /> : null}
          <span
            aria-hidden
            className="reise-schatten"
            style={{ left: `${(fuss[0] / 4.8).toFixed(2)}%`, width: `${((fuss[1] - fuss[0]) / 4.8).toFixed(2)}%` }}
          />
        </>
      )}
      <svg viewBox={flaeche} aria-hidden="true" className="reise-bild">
        {unten ? keller : bild}
      </svg>
      <svg viewBox={flaeche} aria-hidden="true" className="reise-an">
        {unten ? kellerlicht : licht}
      </svg>
    </>
  );
}

/**
 * Weg von der Tür bis zu den Betrachtenden: gepflastert, nach vorn breiter, die Fugen rücken wie in der Ferne zusammen. So läuft auf
 * jede Tür ein Weg zu, und auf dem letzten liegt das Licht. `mitte` und `breite` in Prozent des Bilds.
 */
export function Zuweg({ mitte, breite }: { mitte: number; breite: number }) {
  const weite = breite * 2.6;
  // Zeichenfläche 100 × 100: oben die Türbreite, unten die ganze Breite
  const a = 50 - 50 / 2.6;
  const kante = (t: number, y: number) => {
    const von = a * (1 - y / 100);
    return (von + (100 - 2 * von) * t).toFixed(1);
  };
  const reihen = [0, 6, 14, 25, 40, 60, 86, 100];
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="reise-zuweg"
      style={{ left: `${(mitte - weite / 2).toFixed(2)}%`, width: `${weite.toFixed(2)}%` }}
    >
      <path d={`M${a.toFixed(1)} 0H${(100 - a).toFixed(1)}L100 100H0z`} className="reise-zuweg-stein" />
      <path
        d={
          reihen
            .slice(1, -1)
            .map((y) => `M${kante(0, y)} ${y}H${kante(1, y)}`)
            .join('') +
          // Stoßfugen im Verband: jede zweite Reihe um einen halben Stein versetzt
          reihen
            .slice(0, -1)
            .flatMap((y, i) =>
              (i % 2 ? [0.2, 0.5, 0.8] : [0.35, 0.65]).map((t) => `M${kante(t, y)} ${y}L${kante(t, reihen[i + 1])} ${reihen[i + 1]}`),
            )
            .join('')
        }
        fill="none"
        vectorEffect="non-scaling-stroke"
        className="reise-zuweg-fuge"
      />
    </svg>
  );
}

/** Dächer in der Ferne, dieselben Häuser immer wieder; in einigen Fenstern ist Licht */
export function Dachlinie() {
  const DAECHER =
    'M0 200V120l34-30 34 30v-18h16V72l40-34 40 34v50h14v-26l30-26 30 26v36h12V84h18V62h12v22h36v-14l44-38 44 38v62h10v-28l32-28 32 28v18h12V90l38-32 38 32v30h14v-20l30-26 30 26v-6h14V66h14v20h30v34h20v80z';
  return (
    <svg aria-hidden="true" className="arkade-fern">
      <defs>
        <pattern id="reise-daecher" width="718" height="200" patternUnits="userSpaceOnUse" patternTransform="scale(0.95)">
          <path d={DAECHER} />
          <path
            d="M28 134h12v16H28zM118 88h12v16h-12zM136 124h12v16h-12zM206 112h10v14h-10zM262 118h12v16h-12zM336 82h12v16h-12zM356 118h12v16h-12zM440 118h10v14h-10zM520 104h12v16h-12zM604 100h10v14h-10zM677 108h12v16h-12z"
            className="reise-licht"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#reise-daecher)" />
    </svg>
  );
}

/** Zypresse: Fuß bei (x, y), schmal und spitz wie auf alten Gartenbildern; `halb` nur die Seite im Schatten */
function zypresse(x: number, y: number, h: number, b: number, halb = false): string {
  const p = (u: number, v: number) => `${(x + u * b).toFixed(1)} ${(y - v * h).toFixed(1)}`;
  const rechts = `C${p(0.2, 0.86)} ${p(0.5, 0.52)} ${p(0.5, 0.2)}C${p(0.5, 0.06)} ${p(0.2, 0.05)} ${p(0, 0.05)}`;
  return halb
    ? `M${p(0, 1)}${rechts}z`
    : `M${p(0, 1)}${rechts}C${p(-0.2, 0.05)} ${p(-0.5, 0.06)} ${p(-0.5, 0.2)}C${p(-0.5, 0.52)} ${p(-0.2, 0.86)} ${p(0, 1)}zM${p(-0.06, 0.08)}H${(x + 0.06 * b).toFixed(1)}V${y}H${(x - 0.06 * b).toFixed(1)}z`;
}
const BAEUME = [
  [58, 132, 34],
  [98, 104, 30],
  [330, 118, 32],
  [612, 140, 36],
  [650, 98, 28],
  [686, 120, 32],
] as const;

/** Hecke und Zypressen zwischen den fernen Dächern und der Straße: die mittlere Ebene, zieht langsamer als die Häuser */
export function Hecke() {
  return (
    <svg aria-hidden="true" className="arkade-hecke">
      <defs>
        <pattern id="reise-hecke" width="860" height="150" patternUnits="userSpaceOnUse">
          <path d={BAEUME.map(([x, h, b]) => zypresse(x, 150, h, b)).join('')} />
          <path
            d="M0 150v-20q0-9 9-9h20q9 0 9 9v20zM124 150v-28q0-10 10-10h148q10 0 10 10v28zM368 150v-20q0-9 9-9h96q9 0 9 9v20zM492 150v-30q0-10 10-10h70q10 0 10 10v30zM716 150v-24q0-9 9-9h135v33z"
            className="reise-hecke-vorn"
          />
          <path d={BAEUME.map(([x, h, b]) => zypresse(x, 150, h, b, true)).join('')} className="reise-hecke-schatten" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#reise-hecke)" />
    </svg>
  );
}

/** Ein Blatt von (x, 110) zur Spitze: `h` hoch, um `n` geneigt, `b` dick */
const blatt = (x: number, h: number, n: number, b: number) =>
  `M${x - b / 2} 110Q${x - b * 0.4 + n * 0.25} ${110 - h * 0.6} ${x + n} ${110 - h}Q${x + b * 0.9 + n * 0.35} ${110 - h * 0.5} ${x + b / 2} 110z`;
/** Stauden am Wegrand: Mitte und Größe; jede ist ein Fächer aus Blättern mit Sternblüten an den Stielen */
const STAUDEN = [
  [70, 0.8],
  [150, 1],
  [226, 0.7],
  [520, 0.9],
  [596, 0.62],
  [850, 0.74],
  [932, 1.05],
  [1016, 0.86],
  [1092, 0.6],
] as const;
const FAECHER = [-44, -29, -14, 2, 17, 31, 46] as const;
const BLUETEN = [
  [-20, 78, 8],
  [9, 92, 9.5],
  [33, 70, 7],
] as const;

/** Vorderste Ebene: Stauden mit Sternblüten am Wegrand, ziehen schneller vorbei als die Häuser */
export function Wegrand() {
  return (
    <svg aria-hidden="true" className="arkade-vorn">
      <defs>
        <pattern id="reise-wegrand" width="1240" height="110" patternUnits="userSpaceOnUse">
          <Linie
            d={STAUDEN.map(([x, g]) =>
              BLUETEN.map(([n, h]) => `M${x} 110Q${x + n * 0.2 * g} ${110 - h * 0.6 * g} ${x + n * g} ${110 - h * g}`).join(''),
            ).join('')}
            f="stroke-salbei"
            b={2.5}
          />
          {[0, 1].map((lage) => (
            <path
              key={lage}
              d={STAUDEN.map(([x, g]) =>
                FAECHER.filter((_, i) => i % 2 === lage)
                  .map((n) => blatt(x + n * 0.28 * g, (74 - Math.abs(n) * 0.62) * g, n * g, 11 * g))
                  .join(''),
              ).join('')}
              className={lage ? 'reise-blatt-vorn' : 'reise-blatt'}
            />
          ))}
          {STAUDEN.map(([x, g], s) =>
            BLUETEN.map(([n, h, r], i) => (
              <Stern key={`${s}-${i}`} x={x + n * g} y={110 - h * g} r={r * g} f={(s + i) % 3 ? 'fill-lampe' : 'fill-gold'} />
            )),
          )}
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#reise-wegrand)" />
    </svg>
  );
}

/**
 * Sterne über der Nacht (Lage von Hand gesetzt, Zeichenfläche 100 × 60). Der Himmel steht still: Die tiefen Sterne gehen in der
 * Nachtfassung aus, bevor der hohe Titel der letzten Station kommt (`reise.css`).
 */
export function Nachtsterne() {
  const STERNE = [
    [6, 7, 0.7],
    [13, 19, 0.45],
    [21, 5, 0.5],
    [27, 13, 0.8],
    [36, 4, 0.45],
    [41, 20, 0.45],
    [49, 9, 0.6],
    [57, 3, 0.45],
    [63, 16, 0.9],
    [71, 7, 0.5],
    [78, 21, 0.45],
    [84, 11, 0.7],
    [92, 4, 0.5],
    [96, 17, 0.45],
  ] as const;
  return (
    <svg viewBox="0 0 100 60" preserveAspectRatio="xMinYMin slice" aria-hidden="true" className="h-3/5 w-full overflow-visible lg:h-full">
      {[false, true].map((tief) => (
        <g key={String(tief)} className="reise-sterne" data-tief={tief || undefined}>
          {STERNE.filter(([, y]) => y > 10 === tief).map(([x, y, r]) => (
            <Stern key={x} x={x} y={y} r={r} f={r > 0.65 ? 'fill-gold' : 'fill-lampe'} />
          ))}
        </g>
      ))}
    </svg>
  );
}

/** Rahmen des Tors am Ziel: Stein, Fliesenband mit Sternen, dunkle Zwickel. Die Öffnung (340 × 500) liegt bei 90/90. */
export function Torrahmen() {
  const band = [
    ...Array.from({ length: 10 }, (_, i) => [37, 566 - i * 58.8] as const),
    ...Array.from({ length: 10 }, (_, i) => [483, 566 - i * 58.8] as const),
    ...Array.from({ length: 7 }, (_, i) => [92.8 + i * 55.8, 36.8] as const),
  ];
  return (
    <svg viewBox="0 0 520 590" aria-hidden="true" className="reise-torrahmen">
      <path d="M0 590V0H520V590z" className="fill-weiss" />
      <path d="M12 590V12H508V590z" className="fill-gruen-700" />
      {band.map(([x, y]) => (
        <Stern key={`${x}-${y}`} x={x} y={y} r={18} f="fill-lampe" />
      ))}
      {band.map(([x, y]) => (
        <Stern key={`${x}-${y}`} x={x} y={y} r={8} f="fill-koralle" />
      ))}
      <path d="M62 590V62H458V590z" className="fill-gold" />
      <path d="M70 590V70H450V590z" className="fill-gruen-950" />
      <Stern x={112} y={112} r={20} f="fill-gold" />
      <Stern x={408} y={112} r={20} f="fill-gold" />
      <path d={kiel(82, 80, 356, 510)} className="fill-gold" />
    </svg>
  );
}

/**
 * Blick durch das offene Tor: dieselbe Lampe und dieselbe Nische wie am Anfang im Keller, nur groß. `dunkel` ist der Raum, bevor
 * das Licht hereinkommt.
 */
export function Torblick({ dunkel = false }: { dunkel?: boolean }) {
  const f = (hell: string, nacht = 'fill-gruen-800') => (dunkel ? nacht : hell);
  return (
    <svg viewBox="0 0 340 500" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 size-full">
      <Linie d="M170 0V96" f={dunkel ? 'stroke-gold-tief' : 'stroke-gold'} b={4} />
      {dunkel ? null : <Schein x={170} y={140} r={78} />}
      <path d="M146 96h48l14 44a38 30 0 0 1-76 0z" className={f('fill-gold', 'fill-gold-tief')} />
      <path d={kiel(92, 214, 156, 196)} className={f('fill-gold')} />
      <path d={kiel(100, 226, 140, 184)} className={f('fill-gruen-700', 'fill-gruen-950')} />
      <path d={kiel(118, 256, 104, 154)} className={f('fill-minze')} />
      <path d={kiel(132, 280, 76, 130)} className="fill-gruen-950" />
      <Stern x={170} y={330} r={17} f={f('fill-gold', 'fill-gold-tief')} />
      <path d="M0 410H340V500H0z" className={f('fill-koralle')} />
      <path d={reihe(9, (i) => kiel(2 + i * 38, 414, 32, 24))} className="fill-gruen-950" />
      <path d={reihe(7, (i) => kiel(-4 + i * 51, 444, 44, 40))} className={f('fill-gruen-700', 'fill-gruen-950')} />
      <path d="M0 408H340v5H0zM0 440H340v3H0zM0 487H340v13H0z" className={f('fill-gold', 'fill-gold-tief')} />
    </svg>
  );
}
