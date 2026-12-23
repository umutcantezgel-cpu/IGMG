import { kachel } from '@/lib/ornament/geometrie';
import { stern } from '@/lib/ornament/stern';
import { Gegenstand } from './Gegenstand';
import type { Tuerziel } from './ziele';

/** Deckel und Klappe in denselben Einheiten: Der Deckel ist 300 × 400, die Klappe reicht bis kurz vor seine Außenkante */
const B = 300;
const H = 400;
const KLAPPE = 264;
/** Bis hier läuft die Klappe gerade, dann spitz zu */
const SCHULTER = 150;

const z = (x: number) => String(Math.round(x * 10) / 10);
const punkt = (x: number, y: number) => `${z(x)} ${z(y)}`;

/** Umriss der Klappe, um `d` nach innen gerückt; der Falz liegt links, die Spitze rechts. Schultern und Spitze sind gebrochen. */
function klappe(d: number): string {
  const lang = Math.hypot(KLAPPE - SCHULTER, H / 2);
  const steil = (KLAPPE - SCHULTER) / (H / 2);
  const x = (y: number) => SCHULTER + y * steil - (d * lang) / (H / 2);
  const s = x(d);
  const spitze = x(H / 2);
  const r = Math.max(4, 16 - d / 3);
  return (
    `M${punkt(d, d)}H${z(s - r)}Q${punkt(s, d)} ${punkt(x(d + r), d + r)}L${punkt(x(H / 2 - r), H / 2 - r)}` +
    `Q${punkt(spitze, H / 2)} ${punkt(x(H / 2 - r), H / 2 + r)}L${punkt(x(d + r), H - d - r)}Q${punkt(s, H - d)} ${punkt(s - r, H - d)}H${z(d)}Z`
  );
}

/** Medaillon (Şemse): ovaler Kranz aus Bogenzacken, oben und unten spitzer */
function semse(cx: number, cy: number, a: number, b: number, n = 20): string {
  const ort = (i: number) => {
    const w = (i / n) * 2 * Math.PI - Math.PI / 2;
    return [cx + a * Math.cos(w), cy + b * Math.sin(w)] as const;
  };
  let d = `M${punkt(...ort(0))}`;
  for (let i = 1; i <= n; i++) {
    const [x, y] = ort(i);
    const [u, v] = ort(i - 1);
    const r = z(Math.hypot(x - u, y - v) * 0.56);
    d += `A${r} ${r} 0 0 1 ${punkt(x, y)}`;
  }
  return `${d}Z`;
}

/** Eckstück (Köşebent): Viertelkranz um die linke obere Ecke `e` */
function ecke(e: number, a: number, b: number, n = 5): string {
  let d = `M${e} ${e}H${z(e + a)}`;
  let [u, v] = [e + a, e];
  for (let i = 1; i <= n; i++) {
    const w = ((i / n) * Math.PI) / 2;
    const [x, y] = [e + a * Math.cos(w), e + b * Math.sin(w)];
    const r = z(Math.hypot(x - u, y - v) * 0.56);
    d += `A${r} ${r} 0 0 1 ${punkt(x, y)}`;
    [u, v] = [x, y];
  }
  return `${d}Z`;
}
/** Anhänger über und unter dem Medaillon (Salbek), Spitze nach außen */
const anhaenger = (x: number, y: number, s: number) =>
  `M${punkt(x, y)}C${punkt(x - 11, y + s * 9)} ${punkt(x - 9, y + s * 17)} ${punkt(x, y + s * 27)}C${punkt(x + 9, y + s * 17)} ${punkt(x + 11, y + s * 9)} ${punkt(x, y)}Z`;

/** Perlen auf dem Rand der Klappe: ganze Zahl, damit die Reihe ohne Lücke schließt */
const PERLEN = 119;
const rahmen = (d: number) => `M${d} ${d}H${B - d}V${H - d}H${d}Z`;
const NETZ = kachel('acht', 46, 67.5);
const VIER = [
  [1, 1],
  [-1, 1],
  [1, -1],
  [-1, -1],
] as const;

/** Muster und Blattgold; einmal je Seite */
function Vorrat() {
  return (
    <defs>
      {(['gold', 'blind', 'futter'] as const).map((art) => (
        <pattern key={art} id={`mikleb-netz-${art}`} width={NETZ.breite} height={NETZ.hoehe} patternUnits="userSpaceOnUse">
          <path d={NETZ.linien} className="mikleb-netz" data-art={art} />
        </pattern>
      ))}
      {/* Blattgold glänzt nicht überall gleich */}
      <linearGradient id="mikleb-gold" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={B} y2={H}>
        {[0, 0.22, 0.4, 0.62, 0.8, 1].map((o, i) => (
          <stop key={o} offset={o} style={{ stopColor: i % 2 ? 'var(--mikleb-glanz)' : 'var(--color-gold)' }} />
        ))}
      </linearGradient>
    </defs>
  );
}

/** Deckel: Rahmen aus Linien und Perlen, vier Eckstücke, in der Mitte die vertiefte Mulde mit dem Raum des Gegenstands */
function Deckel() {
  return (
    <svg viewBox={`0 0 ${B} ${H}`} className="mikleb-blatt">
      <Vorrat />
      <rect width={B} height={H} rx={5} className="mikleb-leder" />
      <rect x={37} y={37} width={B - 74} height={H - 74} className="mikleb-feld" />
      <rect x={37} y={37} width={B - 74} height={H - 74} fill="url(#mikleb-netz-blind)" />
      <g fill="none" stroke="url(#mikleb-gold)">
        <path d={rahmen(11)} strokeWidth={2.4} />
        <path d={rahmen(15.5)} strokeWidth={0.8} />
        {/* Abstand 100/12: So sitzt an jeder Ecke genau eine Perle */}
        <path d={rahmen(25)} strokeWidth={5.5} strokeLinecap="round" strokeDasharray={`0 ${100 / 12}`} />
        <path d={rahmen(33)} strokeWidth={0.8} />
        <path d={rahmen(37)} strokeWidth={2.4} />
      </g>
      {VIER.map(([x, y]) => (
        <g key={`${x}${y}`} transform={`matrix(${x} 0 0 ${y} ${x < 0 ? B : 0} ${y < 0 ? H : 0})`}>
          <path d={ecke(37, 66, 84)} fill="url(#mikleb-gold)" />
          <path d={ecke(37, 60.5, 78)} className="mikleb-leder-tief" />
          <path d={ecke(37, 60.5, 78)} fill="url(#mikleb-netz-gold)" />
          <path d={stern(8, 11, 8.4)} transform="translate(56 60)" fill="url(#mikleb-gold)" />
        </g>
      ))}
      <path d={anhaenger(150, 74, -1) + anhaenger(150, 326, 1)} fill="url(#mikleb-gold)" />
      <path d={semse(150, 200, 90, 124)} fill="url(#mikleb-gold)" />
      <path d={semse(150, 200, 84, 117.5)} className="mikleb-leder-tief" />
      <clipPath id="mikleb-mulde">
        <path d={semse(150, 200, 81, 114)} />
      </clipPath>
      <g clipPath="url(#mikleb-mulde)">
        <path d="M60 80H240V275H60Z" className="mikleb-raum" />
        <ellipse cx="150" cy="186" rx="78" ry="82" className="mikleb-schein" />
        <path d="M60 275H240V330H60Z" className="mikleb-boden" />
        <path d="M60 273.500H240V276.500H60Z" className="fill-gold" />
        {/* Die Mulde liegt tiefer: Oben und links wirft ihr Rand Schatten */}
        <path d={semse(150, 200, 81, 114)} className="mikleb-tiefe" />
      </g>
    </svg>
  );
}

/** Eine Seite der Klappe. Außen Leder mit Blindprägung wie der Deckel, innen das farbige Futter; beide mit dem Falz links gezeichnet. */
function Blatt({ innen }: { innen?: boolean }) {
  return (
    <svg viewBox={`0 0 ${KLAPPE} ${H}`} className="mikleb-blatt" data-seite={innen ? 'innen' : 'aussen'}>
      <g transform={innen ? `matrix(-1 0 0 1 ${KLAPPE} 0)` : undefined}>
        <path d={klappe(0)} className={innen ? 'mikleb-futter' : 'mikleb-leder'} />
        <path d={klappe(35)} className={innen ? 'mikleb-futter-tief' : 'mikleb-feld'} />
        <path d={klappe(35)} fill={`url(#mikleb-netz-${innen ? 'futter' : 'blind'})`} />
        <g fill="none" stroke={innen ? undefined : 'url(#mikleb-gold)'} className={innen ? 'mikleb-futterlinie' : undefined}>
          <path d={klappe(11)} strokeWidth={2.4} />
          <path d={klappe(15.5)} strokeWidth={0.8} />
          <path d={klappe(23)} pathLength={PERLEN} strokeWidth={5.5} strokeLinecap="round" strokeDasharray="0 1" />
          <path d={klappe(30.5)} strokeWidth={0.8} />
          <path d={klappe(35)} strokeWidth={2.4} />
        </g>
        {/* Eine Sonne aus Achtsternen sitzt vor der Spitze */}
        <g transform="translate(130 200)" className={innen ? 'mikleb-futterlinie' : undefined}>
          <path d={semse(0, 0, 56, 74, 16)} fill={innen ? 'currentColor' : 'url(#mikleb-gold)'} stroke="none" />
          <path d={semse(0, 0, 51, 69, 16)} className={innen ? 'mikleb-futter' : 'mikleb-leder-tief'} stroke="none" />
          <path d={stern(8, 43, 33)} fill={innen ? 'currentColor' : 'url(#mikleb-gold)'} stroke="none" />
          <path d={stern(8, 38, 29)} className={innen ? 'mikleb-futter-tief' : 'mikleb-leder'} stroke="none" />
          <path d={stern(8, 25, 19)} fill={innen ? 'currentColor' : 'url(#mikleb-gold)'} stroke="none" />
          <circle r="6.5" className={innen ? 'mikleb-futter' : 'mikleb-kern'} stroke="none" />
          <path d={anhaenger(0, -76, -1) + anhaenger(0, 76, 1)} fill={innen ? 'currentColor' : 'url(#mikleb-gold)'} stroke="none" />
        </g>
      </g>
    </svg>
  );
}

/** Weicher Umriss der Klappe; auf dem Tisch zeigt er nach links wie die offene Klappe */
function Klappenschatten({ auf }: { auf: 'tisch' | 'deckel' }) {
  const weich = `mikleb-weich-${auf}`;
  return (
    <svg viewBox={`-30 -30 ${KLAPPE + 60} ${H + 60}`} className="mikleb-schatten" data-auf={auf}>
      <filter id={weich} filterUnits="userSpaceOnUse" x="-30" y="-30" width={KLAPPE + 60} height={H + 60}>
        <feGaussianBlur stdDeviation={auf === 'tisch' ? 9 : 5} />
      </filter>
      <path d={klappe(0)} filter={`url(#${weich})`} transform={auf === 'tisch' ? `matrix(-1 0 0 1 ${KLAPPE} 0)` : undefined} />
    </svg>
  );
}

/**
 * Ende der Islam-Seiten (ADR 0055, Welle 17): ein Buch im osmanischen Einband. Solche Bände haben eine Klappe (Mikleb), die sich vom
 * hinteren Deckel über den Schnitt nach vorn legt; ihre Spitze zeigt die Stelle an. Beim Heranrollen schlägt sie nach links zum Text
 * auf, in der Mulde des Deckels liegt der Gegenstand der nächsten Seite (`ziele.ts`). Klappe und Steg darunter sind zwei Gelenke wie am
 * echten Band (`klappe.css`). Reines Bild – wohin es geht, sagt der Verweis daneben.
 */
export function Einband({ ziel }: { ziel: Tuerziel }) {
  return (
    <div data-raum={ziel.raum} data-futter={ziel.tuer} className="mikleb-buehne">
      <div className="mikleb-buch">
        <div className="mikleb-deckel">
          <Deckel />
          <Gegenstand name={ziel.ding} className="mikleb-ding" />
        </div>
        <Klappenschatten auf="tisch" />
        <Klappenschatten auf="deckel" />
        <div className="mikleb-steg">
          <svg viewBox={`0 0 16 ${H}`} className="mikleb-blatt">
            <path d={`M-1 1H17V${H - 1}H-1Z`} className="mikleb-futter" />
            <path d={`M4 11V${H - 11}M12 11V${H - 11}`} fill="none" strokeWidth="1" className="mikleb-futterlinie" />
          </svg>
          <div className="mikleb-klappe">
            <Blatt innen />
            <Blatt />
          </div>
        </div>
      </div>
    </div>
  );
}
