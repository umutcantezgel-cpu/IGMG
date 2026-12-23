import type { CSSProperties, ReactNode } from 'react';
import { stern } from '@/lib/ornament/stern';
import { cn } from '@/lib/utils';
import { Bild } from '../../Bild';
import type { Kuerzel } from '../stil';
import ebru from './ebru.webp';
import hinten from './kaati-hinten.svg';
import mitte from './kaati-mitte.svg';
import vorn from './kaati-vorn.svg';
import kilim from './kilim.svg';
import { FELD, type Holzlage, TUERFELD } from './tuerfeld';

/** Mehr Aktivitäten lässt der Seiteninhalt nicht zu (`validierung/seiteninhalte/organisation.ts`) */
const MEHR_NICHT = 8;

/** Mindesthöhe einer Aktivität in svh: wenige bekommen mehr Weg, viele weniger, die Seite bleibt etwa gleich lang */
const hoehe = (zahl: number) => Math.round(Math.min(48, Math.max(26, 136 / zahl)));

/** Rahmen von Werkstück und Aktivitäten: darin gelten die Rollzeitachsen `--werk-0` bis `--werk-7` (`werkstueck.css`) */
export const werkgang = (zahl: number) => ({ '--schritt-hoehe': `${hoehe(zahl)}svh` }) as CSSProperties;
/** Rollzeitachse einer Aktivität */
export const werkzeit = (i: number) => ({ '--zeit': `--werk-${Math.min(i, MEHR_NICHT - 1)}` }) as CSSProperties;

/**
 * Verteilt die Schritte eines Handwerks auf die Aktivitäten: Jede bringt den nächsten Teil, die letzte den Schluss. `--von` und `--bis`
 * zählen, wie weit die Aktivität über die Unterkante des Fensters gestiegen ist.
 */
function takte(zahl: number, schritte: number): CSSProperties[] {
  const n = Math.min(Math.max(zahl, 1), MEHR_NICHT);
  const wer = Array.from({ length: schritte }, (_, k) =>
    n === 1 ? 0 : k === schritte - 1 ? n - 1 : Math.floor((k * (n - 1)) / (schritte - 1)),
  );
  const von = n === 1 ? 20 : 9;
  const weg = hoehe(n) * (n === 1 ? 1.1 : 0.85);
  return wer.map((i, k) => {
    const gruppe = wer.filter((w) => w === i).length;
    const stelle = k - wer.indexOf(i);
    const laenge = weg / (1 + (gruppe - 1) * 0.55);
    const start = von + stelle * 0.55 * laenge;
    return { ...werkzeit(i), '--von': `${start.toFixed(1)}svh`, '--bis': `${(start + laenge).toFixed(1)}svh` } as CSSProperties;
  });
}

const HOLZ = { viewBox: `${FELD.x} ${FELD.y} ${FELD.breite} ${FELD.hoehe}`, preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': true } as const;

/** Ein Stoß Hölzer mit Schatten, heller Kante und Maserung */
function Hoelzer({ lage, holz, maser }: { lage: Holzlage; holz: string; maser: string }) {
  return (
    <g className={holz}>
      <path d={lage.umriss} transform="translate(3 5)" className="werk-schatten" />
      <path d={lage.umriss} className="werk-kante" />
      <path d={lage.flaeche} className="werk-flaeche" />
      <path d={lage.flaeche} fill={`url(#${maser})`} />
    </g>
  );
}

/** Perlmutt oder Gold: Dreiecke, die das Licht verschieden fangen */
function Facetten({ lage, art }: { lage: Holzlage & { facetten: string[] }; art: string }) {
  return (
    <g className={art}>
      <path d={lage.umriss} transform="translate(3 5)" className="werk-schatten" />
      <path d={lage.umriss} className="werk-kante" />
      {lage.facetten.map((d, i) => (
        <path key={i} d={d} className={`werk-ton-${i}`} />
      ))}
    </g>
  );
}

/** AT: Hölzer von beiden Seiten, Perlmutt von oben, rotes Holz von unten, zuletzt die goldenen Sterne */
function Holztuer({ zahl }: { zahl: number }) {
  const t = takte(zahl, 8);
  const f = TUERFELD;
  const von = (x: string, y = '0%') => ({ '--aus-x': x, '--aus-y': y }) as CSSProperties;
  return (
    <>
      <svg {...HOLZ} className="werk-lage">
        <defs>
          {(['quer', 'laengs'] as const).map((r, i) => (
            <pattern
              key={r}
              id={`werk-maser-${r}`}
              width="90"
              height="14"
              patternUnits="userSpaceOnUse"
              patternTransform={`rotate(${i ? 84 : -9})`}
            >
              <path
                d="M0 2q22 3 45 0t45 0M0 5.500q22-2 45 0t45 0M0 9q22 4 45 0t45 0M0 12q22-1 45 0t45 0"
                className="werk-maser"
              />
            </pattern>
          ))}
        </defs>
        <path d={f.riss} className="werk-riss" />
      </svg>
      {[f.gross, f.fuenfeck].flatMap((seiten, art) =>
        seiten.map((lage, i) => (
          <svg
            {...HOLZ}
            key={`${art}-${i}`}
            className="werk-lage werk-kommt"
            style={{ ...t[art * 2 + i], ...von(i ? '62%' : '-62%') }}
          >
            <Hoelzer lage={lage} holz={art ? 'werk-ahorn' : 'werk-nuss'} maser={art ? 'werk-maser-quer' : 'werk-maser-laengs'} />
          </svg>
        )),
      )}
      <svg {...HOLZ} className="werk-lage werk-kommt" style={{ ...t[4], ...von('0%', '-101%') }}>
        <Facetten lage={f.schleife} art="werk-sedef" />
      </svg>
      <svg {...HOLZ} className="werk-lage werk-kommt" style={{ ...t[5], ...von('0%', '101%') }}>
        <Hoelzer lage={f.drachen} holz="werk-kirsche" maser="werk-maser-quer" />
      </svg>
      {f.randstern.map((lage, i) => (
        <svg {...HOLZ} key={i} className="werk-lage werk-kommt" style={{ ...t[6], ...von(i ? '30%' : '-30%') }}>
          <Facetten lage={lage} art="werk-gold" />
        </svg>
      ))}
      <svg {...HOLZ} className="werk-lage werk-setzt" style={t[7]}>
        <Facetten lage={f.stern} art="werk-gold" />
        <g className="werk-sedef">
          <path d={stern(10, 78, 52, 0)} className="werk-fuge" />
          <path d={stern(10, 70, 46, 0)} className="werk-ton-0" />
          <path d={stern(10, 30, 20, 0)} className="werk-kern" />
        </g>
      </svg>
    </>
  );
}

/** GT: acht Streifen Kilim, von unten nach oben gewebt; das Schiffchen zieht jeden abwechselnd von links und rechts ein */
function Webstuhl({ zahl }: { zahl: number }) {
  return takte(zahl, 8).map((takt, i) => {
    const links = i % 2 === 0;
    return (
      <span
        key={i}
        className="werk-streifen werk-kommt"
        style={{ ...takt, '--platz': 7 - i, '--aus-x': links ? 'calc(-100% - 7rem)' : 'calc(100% + 7rem)' } as CSSProperties}
      >
        <span className="werk-tuch">
          <span style={{ backgroundImage: `url(${kilim.src})` }} />
        </span>
        <svg viewBox="0 0 100 40" className={cn('werk-schiffchen', links ? 'left-full' : 'right-full')}>
          <path d="M0 20Q24 3 50 3t50 17Q76 37 50 37T0 20z" className="fill-gold" />
          <path d="M0 20Q24 37 50 37t50-17q-24 9-50 9T0 20z" className="fill-gold-tief" />
          <path d="M24 20q8-8 26-8t26 8q-8 8-26 8t-26-8z" className="fill-gruen-950" />
          <path d="M32 20h36M34 16.500h32M34 23.500h32" className="stroke-koralle" strokeWidth="3" />
        </svg>
      </span>
    );
  });
}

/** Ein gefaltetes Blatt: Es kommt von links herein und klappt über den Falz nach rechts auf */
function Blatt({ kommt, klappt, children }: { kommt: CSSProperties; klappt: CSSProperties; children: ReactNode }) {
  return (
    <span className="werk-lage werk-kommt" style={{ ...kommt, '--aus-x': '-54%' } as CSSProperties}>
      <span className="werk-haelfte left-0">{children}</span>
      <span className="werk-haelfte werk-klappt left-1/2" style={klappt}>
        {children}
      </span>
    </span>
  );
}

/** KT: drei Bögen Papierschnitt und ein Rahmen aus Papierspitze, jeder gefaltet hereingereicht und aufgeklappt */
function Papierschnitt({ zahl }: { zahl: number }) {
  const t = takte(zahl, 8);
  return (
    <>
      {[hinten, mitte, vorn].map((b, i) => (
        <Blatt key={b.src} kommt={t[i * 2]!} klappt={t[i * 2 + 1]!}>
          <span className="werk-schnitt" style={{ backgroundImage: `url(${b.src})` }} />
        </Blatt>
      ))}
      <Blatt kommt={t[6]!} klappt={t[7]!}>
        <span className="werk-spitze" />
      </Blatt>
    </>
  );
}

/** Tropfen auf dem Wasser: Lage und Größe in Teilen der Wanne, Farben von außen nach innen */
const TROPFEN: readonly { x: number; y: number; r: number; farben: readonly string[] }[] = [
  { x: 30, y: 27, r: 34, farben: ['fill-org-kgt', 'fill-weiss', 'fill-org-kgt', 'fill-gold'] },
  { x: 76, y: 70, r: 36, farben: ['fill-org-kgt', 'fill-gold', 'fill-weiss', 'fill-org-kgt'] },
  { x: 80, y: 22, r: 27, farben: ['fill-koralle', 'fill-weiss', 'fill-org-kgt', 'fill-weiss'] },
  { x: 22, y: 76, r: 30, farben: ['fill-gold', 'fill-org-kgt', 'fill-weiss', 'fill-koralle'] },
  { x: 53, y: 49, r: 25, farben: ['fill-weiss', 'fill-org-kgt', 'fill-gold', 'fill-org-kgt'] },
  { x: 50, y: 93, r: 18, farben: ['fill-org-kgt', 'fill-weiss', 'fill-tuerkis-hell', 'fill-org-kgt'] },
  { x: 54, y: 8, r: 16, farben: ['fill-gold', 'fill-koralle', 'fill-weiss', 'fill-org-kgt'] },
];
/** Tropfen sind nie ganz rund: ein geschlossener Zug aus vier Bögen, jeder Ring ein wenig anders */
const ring = (r: number, k: number) => {
  const a = r * (1 + 0.05 * Math.sin(k * 2.1));
  const b = r * (1 - 0.06 * Math.cos(k * 1.7));
  return `M${-a} 0C${-a} ${-b * 0.6} ${-a * 0.5} ${-b} 0 ${-b}S${a * 1.04} ${-b * 0.5} ${a * 1.04} ${b * 0.06} ${a * 0.5} ${b * 1.05} 0 ${b * 1.05} ${-a} ${b * 0.55} ${-a} 0z`.replace(
    /-?\d+\.\d+/g,
    (z) => String(+(+z).toFixed(1)),
  );
};

/** KGT: Farben tropfen aufs Wasser und breiten sich aus, dann zieht der Kamm darüber und lässt den Marmor zurück */
function Wanne({ zahl }: { zahl: number }) {
  const t = takte(zahl, 8);
  return (
    <>
      {TROPFEN.map(({ x, y, r, farben }, k) => (
        <svg
          key={k}
          aria-hidden="true"
          viewBox="-54 -54 108 108"
          className="werk-tropfen werk-breitet"
          style={{ ...t[k], '--x': `${x}%`, '--y': `${y}%`, '--r': `${r}` } as CSSProperties}
        >
          {farben.map((f, i) => (
            <path key={i} d={ring([50, 38, 25, 11][i]!, k + i)} className={f} transform={`rotate(${k * 47 + i * 23})`} />
          ))}
        </svg>
      ))}
      <span className="werk-lage werk-kommt" style={{ ...t[7], '--aus-x': 'calc(-100% - 3.5rem)' } as CSSProperties}>
        <span className="absolute inset-0 block overflow-clip">
          <span className="werk-lage werk-kommt" style={{ ...t[7], '--aus-x': 'calc(100% + 3.5rem)' } as CSSProperties}>
            <Bild src={ebru} alt="" loading="lazy" sizes="(min-width: 768px) 36rem, 100vw" className="size-full object-cover" />
          </span>
        </span>
        <span className="werk-kamm" />
      </span>
    </>
  );
}

const STUECK = { at: Holztuer, kt: Papierschnitt, gt: Webstuhl, kgt: Wanne } as const;

/**
 * Werkstück (Welle 17, ADR 0055): Neben den Aktivitäten baut die Organisation ihr Handwerk. Der Rahmen steht, jede Aktivität bringt den
 * nächsten Teil, mit der letzten ist das Stück fertig. Ohne Rollzeitachsen, bei reduzierter Bewegung und im Druck ist es von
 * Anfang an fertig. Rein dekorativ; `legende` nennt das Handwerk.
 */
export function Werkstueck({ org, zahl, legende }: { org: Kuerzel; zahl: number; legende: ReactNode }) {
  const Stueck = STUECK[org];
  return (
    <figure className={cn('werkstueck', `werkstueck-${org}`)}>
      <div aria-hidden className="werkstueck-rahmen">
        <div className="werkstueck-fenster">
          <Stueck zahl={zahl} />
        </div>
      </div>
      <figcaption className="werkstueck-legende">{legende}</figcaption>
    </figure>
  );
}
