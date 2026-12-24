import '@/app/gestaltung/werkstueck.css';
import type { CSSProperties, ReactNode } from 'react';
import { pfad, type Punkt, stern, zufall } from '@/lib/ornament/stern';
import { cn } from '@/lib/utils';
import { Bild } from '../../Bild';
import type { Kuerzel } from '../stil';
import ebru from './ebru.webp';
import hinten from './kaati-hinten.svg';
import mitte from './kaati-mitte.svg';
import vorn from './kaati-vorn.svg';
import kilim from './kilim.svg';
import { EINZELTEILE, FELD, type Holzlage, TUERFELD } from './tuerfeld';

/** Hälften links und rechts eines Falzes oder einer Fuge */
export const SEITEN = ['links', 'rechts'] as const;

/** Mehr Aktivitäten lässt der Seiteninhalt nicht zu (`validierung/seiteninhalte/organisation.ts`) */
const MEHR_NICHT = 8;

/** Jedes Handwerk hat acht Schritte, so bringt am Telefon auch bei acht Aktivitäten jede etwas */
const SCHRITTE = 8;
/** Über, Mission, Vision und die Aktivitäten */
const ACHSEN = 3 + MEHR_NICHT;

/** Mindesthöhe einer Station in svh: wenige Aktivitäten bekommen mehr Weg, viele weniger, die Seite bleibt etwa gleich lang */
const hoehe = (zahl: number) => Math.round(Math.min(48, Math.max(26, 136 / Math.max(zahl, 1))));

/** Rahmen von Werkstück und Stationen: darin gelten die Rollzeitachsen `--werk-0` bis `--werk-10` (`werkstueck.css`) */
export const werkgang = (zahl: number) => ({ '--schritt-hoehe': `${hoehe(zahl)}svh` }) as CSSProperties;
const achse = (i: number) => `--werk-${Math.min(i, ACHSEN - 1)}`;
/** Rollzeitachse einer Station: erst „Über die …“, dann Mission und Vision, dann die Aktivitäten */
export const werkzeit = (i: number) => ({ '--zeit': achse(i) }) as CSSProperties;

/** Wie viele Stationen am Werkstück bauen: am Rechner `davor` und die Aktivitäten (`zahl`), am Telefon nur die Aktivitäten */
type Weg = { davor: number; zahl: number };

/**
 * Verteilt die Schritte eines Handwerks auf die Stationen: Jede bringt den nächsten Teil, die letzte schließt ab. `von` und `bis`
 * zählen, wie weit die Station über die Unterkante des Fensters gestiegen ist. Eine einzige Aktivität hält den Rahmen am Telefon nicht
 * fest; dort ist der Weg dann kürzer, damit das Stück fertig ist, solange es zu sehen ist.
 */
function verteile(stationen: number, ab: number, zahl: number) {
  const wer = Array.from({ length: SCHRITTE }, (_, k) => Math.floor((k * stationen) / SCHRITTE));
  const allein = stationen === 1;
  const kurz = allein ? 0.68 : 1;
  const von = allein ? 20 : 9;
  const weg = hoehe(zahl) * (allein ? 1.1 : 0.85);
  const svh = (wert: number) => `${(wert * kurz).toFixed(1)}svh`;
  return wer.map((i, k) => {
    const gruppe = wer.filter((w) => w === i).length;
    const laenge = weg / (1 + (gruppe - 1) * 0.55);
    const start = von + (k - wer.indexOf(i)) * 0.55 * laenge;
    return { zeit: achse(ab + i), von: svh(start), bis: svh(start + laenge) };
  });
}
/** Je Schritt Achse und Strecke für beide Wege; welcher gilt, entscheidet die Breite (`werkstueck.css`) */
function takte({ davor, zahl }: Weg): CSSProperties[] {
  const tel = verteile(Math.max(zahl, 1), davor, zahl);
  return verteile(davor + zahl, 0, zahl).map(
    (g, k) =>
      ({
        '--zeit': g.zeit,
        '--von': g.von,
        '--bis': g.bis,
        '--tel-zeit': tel[k]!.zeit,
        '--tel-von': tel[k]!.von,
        '--tel-bis': tel[k]!.bis,
      }) as CSSProperties,
  );
}

/** Alle Teile der Holztür in der Reihenfolge des Einbaus, als `id` im Werkstück: Die Bühne (`Werkbuehne`) baut daraus ihre Flügel */
export const TUERTEILE = [
  'riss',
  'gross-0',
  'gross-1',
  'fuenfeck-0',
  'fuenfeck-1',
  'schleife',
  'drachen',
  'randstern-0',
  'randstern-1',
  'stern',
] as const;

export const HOLZ = {
  viewBox: `${FELD.x} ${FELD.y} ${FELD.breite} ${FELD.hoehe}`,
  preserveAspectRatio: 'xMidYMid slice',
  'aria-hidden': true,
} as const;

/** Ein Stoß Hölzer mit Schatten, heller Kante und Maserung; mit `id` nimmt ihn die Bühne noch einmal (`Werkbuehne`) */
function Hoelzer({ lage, holz, maser, id }: { lage: Holzlage; holz: string; maser: string; id?: string }) {
  return (
    <g id={id} className={holz}>
      <path d={lage.umriss} transform="translate(3 5)" className="werk-schatten" />
      <path d={lage.umriss} className="werk-kante" />
      <path d={lage.flaeche} className="werk-flaeche" />
      <path d={lage.flaeche} fill={`url(#${maser})`} />
    </g>
  );
}

/** Perlmutt oder Gold: Dreiecke, die das Licht verschieden fangen */
function Facetten({ lage, art, id }: { lage: Holzlage & { facetten: string[] }; art: string; id?: string }) {
  return (
    <g id={id} className={art}>
      <path d={lage.umriss} transform="translate(3 5)" className="werk-schatten" />
      <path d={lage.umriss} className="werk-kante" />
      {lage.facetten.map((d, i) => (
        <path key={i} d={d} className={`werk-ton-${i}`} />
      ))}
    </g>
  );
}

/** Kern des Goldsterns: zehn Zacken Perlmutt, jede halb im Licht */
const SEDEFSTERN = [0, 1].map((ton) =>
  Array.from({ length: 10 }, (_, i) => {
    const punkt = (j: number, r: number): Punkt => [r * Math.cos((j * Math.PI) / 10), r * Math.sin((j * Math.PI) / 10)];
    return pfad([[0, 0], punkt(2 * i, 70), punkt(2 * i + (ton ? 1 : -1), 46)]);
  }).join(''),
);

function Sedefkern() {
  return (
    <g className="werk-sedef">
      <path d={stern(10, 78, 52, 0)} className="werk-fuge" />
      {SEDEFSTERN.map((d, i) => (
        <path key={i} d={d} className={`werk-ton-${i}`} />
      ))}
      <path d={stern(10, 30, 20, 0)} className="werk-kern" />
    </g>
  );
}

/** AT: Hölzer von beiden Seiten, Perlmutt von oben, rotes Holz von unten, zuletzt die goldenen Sterne */
function Holztuer(weg: Weg) {
  const t = takte(weg);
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
              <path d="M0 2q22 3 45 0t45 0M0 5.500q22-2 45 0t45 0M0 9q22 4 45 0t45 0M0 12q22-1 45 0t45 0" className="werk-maser" />
            </pattern>
          ))}
        </defs>
        <path id="tuer-riss" d={f.riss} className="werk-riss" />
      </svg>
      {[f.gross, f.fuenfeck].flatMap((seiten, art) =>
        seiten.map((lage, i) => (
          <svg {...HOLZ} key={`${art}-${i}`} className="werk-lage werk-kommt" style={{ ...t[art * 2 + i], ...von(i ? '62%' : '-62%') }}>
            <Hoelzer
              id={`tuer-${art ? 'fuenfeck' : 'gross'}-${i}`}
              lage={lage}
              holz={art ? 'werk-ahorn' : 'werk-nuss'}
              maser={art ? 'werk-maser-quer' : 'werk-maser-laengs'}
            />
          </svg>
        )),
      )}
      <svg {...HOLZ} className="werk-lage werk-kommt" style={{ ...t[4], ...von('0%', '-101%') }}>
        <Facetten id="tuer-schleife" lage={f.schleife} art="werk-sedef" />
      </svg>
      <svg {...HOLZ} className="werk-lage werk-kommt" style={{ ...t[5], ...von('0%', '101%') }}>
        <Hoelzer id="tuer-drachen" lage={f.drachen} holz="werk-kirsche" maser="werk-maser-quer" />
      </svg>
      {f.randstern.map((lage, i) => (
        <svg {...HOLZ} key={i} className="werk-lage werk-kommt" style={{ ...t[6], ...von(i ? '30%' : '-30%') }}>
          <Facetten id={`tuer-randstern-${i}`} lage={lage} art="werk-gold" />
        </svg>
      ))}
      <svg {...HOLZ} className="werk-lage werk-setzt" style={t[7]}>
        <g id="tuer-stern">
          <Facetten lage={f.stern} art="werk-gold" />
          <Sedefkern />
        </g>
      </svg>
    </>
  );
}

/** GT: acht Streifen Kilim, von unten nach oben gewebt; das Schiffchen zieht jeden abwechselnd von links und rechts ein */
function Webstuhl(weg: Weg) {
  return takte(weg).map((takt, i) => {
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
        <svg viewBox="0 0 120 30" className={cn('werk-schiffchen', links ? 'left-full' : 'right-full')}>
          <path d="M0 15Q18 3 34 3h52q16 0 34 12-18 12-34 12H34Q18 27 0 15z" className="fill-gold" />
          <path d="M0 15q18 12 34 12h52q16 0 34-12-18 7-34 7H34Q18 22 0 15z" className="fill-gold-tief" />
          <path d="M34 8.500h52v11H34z" className="fill-gruen-950" />
          <path d="M42 9.500h36v9H42z" className="fill-koralle" />
          <path d="M46 9.500v9M51 9.500v9M56 9.500v9M61 9.500v9M66 9.500v9M71 9.500v9" className="stroke-gruen-950" opacity="0.35" />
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

/**
 * KT: drei Bögen Papierschnitt und ein Rahmen aus Papierspitze, jeder gefaltet hereingereicht und aufgeklappt. Der dunkle Bogen schiebt
 * sich als zweiter unter den ersten: Allein sähe sein Blattwerk aus wie Tiere.
 */
function Papierschnitt(weg: Weg) {
  const t = takte(weg);
  return (
    <>
      {[hinten, mitte, vorn].map((b, i) => {
        const wann = [1, 0, 2][i]! * 2;
        return (
          <Blatt key={b.src} kommt={t[wann]!} klappt={t[wann + 1]!}>
            <span className="werk-schnitt" style={{ backgroundImage: `url(${b.src})` }} />
          </Blatt>
        );
      })}
      <Blatt kommt={t[6]!} klappt={t[7]!}>
        <span className="werk-spitzenschatten">
          <span className="werk-spitze" />
        </span>
      </Blatt>
    </>
  );
}

/** Umriss eines Farbtropfens: rund, aber nie ganz – das Wasser zieht ihn überall ein wenig anders */
function fleck(x: number, y: number, r: number, wuerfel: () => number): string {
  const n = r > 20 ? 9 : 6;
  const p = Array.from({ length: n }, (_, i): Punkt => {
    const w = (i / n) * 2 * Math.PI;
    const l = r * (0.92 + 0.14 * wuerfel());
    return [x + l * Math.cos(w), y + l * Math.sin(w)];
  });
  const z = (v: number) => String(+v.toFixed(1));
  const paar = (q: Punkt) => `${z(q[0])} ${z(q[1])}`;
  // Weiche Kurve durch alle Punkte (Catmull-Rom als Bézierstücke)
  return p.reduce(
    (d, a, i) => {
      const [vor, b, nach] = [p[(i + n - 1) % n]!, p[(i + 1) % n]!, p[(i + 2) % n]!];
      const c1: Punkt = [a[0] + (b[0] - vor[0]) / 6, a[1] + (b[1] - vor[1]) / 6];
      const c2: Punkt = [b[0] - (nach[0] - a[0]) / 6, b[1] - (nach[1] - a[1]) / 6];
      return `${d}C${paar(c1)} ${paar(c2)} ${paar(b)}`;
    },
    `M${paar(p[0]!)}`,
  );
}

const TINTEN = {
  m: 'fill-org-kgt',
  w: 'fill-weiss',
  g: 'fill-gold',
  k: 'fill-koralle',
  t: 'fill-tuerkis-hell',
} as const;
/** Sieben Güsse: Lage und Größe in Teilen der Wanne, Farben des großen Tropfens von außen nach innen */
const GUESSE = (
  [
    [28, 25, 46, 'mwmgmw'],
    [78, 72, 48, 'gmwmkw'],
    [83, 20, 38, 'kwmwgm'],
    [20, 77, 42, 'mgwmwk'],
    [52, 50, 36, 'wmgwmt'],
    [50, 96, 28, 'kwmgw'],
    [55, 3, 26, 'gmwkw'],
  ] as const
).map(([x, y, r, farben], k) => {
  const w = zufall(`ebru-${k}`);
  const ringe = [...farben].map((f, i) => ({ f, d: fleck(0, 0, 66 * (1 - i / (farben.length + 0.4)) ** 0.9, w) }));
  // Spritzer ringsum, wie sie der Pinsel aus Rosshaar wirft
  const spritzer = Array.from({ length: 9 }, (_, i) => {
    const winkel = ((i + w() * 0.6) / 9) * 2 * Math.PI;
    const weit = 58 + w() * 34;
    const gross = 4 + w() * 9;
    const [a, b] = [weit * Math.cos(winkel), weit * Math.sin(winkel)];
    const [f, g] = ['mw', 'gm', 'wm', 'kw', 'tm'][Math.floor(w() * 5)]!;
    return [
      { f: f!, d: fleck(a, b, gross, w) },
      { f: g!, d: fleck(a, b, gross * 0.5, w) },
    ];
  }).flat();
  return { x, y, r, ringe, spritzer };
});

/** KGT: Farben tropfen aufs Wasser und breiten sich aus, dann zieht der Kamm darüber und lässt den Marmor zurück */
function Wanne(weg: Weg) {
  const t = takte(weg);
  return (
    <>
      {GUESSE.map(({ x, y, r, ringe, spritzer }, k) => (
        <svg
          key={k}
          aria-hidden="true"
          viewBox="-108 -108 216 216"
          className="werk-tropfen werk-breitet"
          style={{ ...t[k], '--x': `${x}%`, '--y': `${y}%`, '--r': `${r}` } as CSSProperties}
        >
          {[...ringe, ...spritzer].map(({ f, d }, i) => (
            <path key={i} d={d} className={TINTEN[f as keyof typeof TINTEN]} />
          ))}
        </svg>
      ))}
      <span className="werk-lage werk-kommt" style={{ ...t[7], '--aus-x': 'calc(-100% - 4rem)' } as CSSProperties}>
        {/* Das Fenster reicht über den Rahmen hinaus, damit der Kamm am Ende draußen liegt */}
        <span className="werk-marmor">
          <span className="werk-kommt" style={{ ...t[7], '--aus-x': 'calc(100% + 4rem)' } as CSSProperties}>
            <Bild src={ebru} alt="" loading="lazy" sizes="(min-width: 768px) 36rem, 100vw" className="size-full object-cover" />
          </span>
        </span>
        <span className="werk-kamm" />
      </span>
    </>
  );
}

/** AT: das Holz- oder Perlmuttstück des Schritts, einzeln in seinem Bett aus dunklem Holz */
function Holzteil({ k }: { k: number }) {
  const [art, holz] = (
    [
      ['gross', 'nuss'],
      ['gross', 'nuss'],
      ['fuenfeck', 'ahorn'],
      ['fuenfeck', 'ahorn'],
      ['schleife', 'sedef'],
      ['drachen', 'kirsche'],
      ['stern', 'gold'],
      ['stern', 'gold'],
    ] as const
  )[k]!;
  const lage = EINZELTEILE[art];
  return (
    <svg
      viewBox={`${-lage.weit} ${-lage.weit} ${2 * lage.weit} ${2 * lage.weit}`}
      className={cn('werkteil-holz', k < 2 && 'werkteil-hell')}
    >
      {lage.facetten.length ? (
        <Facetten lage={lage} art={`werk-${holz}`} />
      ) : (
        <Hoelzer lage={lage} holz={`werk-${holz}`} maser={k < 2 ? 'werk-maser-laengs' : 'werk-maser-quer'} />
      )}
      {k === 7 ? <Sedefkern /> : null}
    </svg>
  );
}

/** KT: ein Ausschnitt der Lage auf Papier (Nelke, Blatt, Blüte), dann die Spitze, erst halb und zuletzt ganz aufgeklappt; keine Tulpe als Zeichen */
function Papierteil({ k }: { k: number }) {
  const schnitt = [
    [mitte, '40 45 150 190'],
    [mitte, '102 165 150 150'],
    [hinten, '60 80 160 190'],
    [hinten, '60 80 160 190'],
    [vorn, '130 480 130 160'],
    [vorn, '165 355 150 150'],
  ][k] as [typeof vorn, string] | undefined;
  return (
    <span className="werkteil-papier">
      {schnitt ? (
        <svg viewBox={schnitt[1]}>
          <image href={schnitt[0].src} width="480" height="640" />
        </svg>
      ) : k === 6 ? (
        SEITEN.map((seite) => (
          <span key={seite} className="werkteil-falz">
            <span className="werk-spitze" />
          </span>
        ))
      ) : (
        <span className="werk-spitze" />
      )}
    </span>
  );
}

/** GT: der Streifen Gewebe des Schritts zwischen seinen Kettfäden */
function Webteil({ k }: { k: number }) {
  return (
    <span className="werkteil-kette">
      <span style={{ backgroundImage: `url(${kilim.src})`, '--platz': 7 - k } as CSSProperties} />
    </span>
  );
}

/** KGT: der Farbring des Schritts, am Ende das gekämmte Papier */
function Farbteil({ k }: { k: number }) {
  if (k === 7) return <Bild src={ebru} alt="" loading="lazy" sizes="5rem" className="werkteil-marmor" />;
  return (
    <svg viewBox="-72 -72 144 144">
      {GUESSE[k]!.ringe.map(({ f, d }, i) => (
        <path key={i} d={d} className={TINTEN[f as keyof typeof TINTEN]} />
      ))}
    </svg>
  );
}

const TEIL = { at: Holzteil, kt: Papierteil, gt: Webteil, kgt: Farbteil } as const;

/** Der letzte Schritt, den die Station `nr` von `stationen` am Werkstück tut (`verteile`) */
const schritt = (nr: number, stationen: number) => Math.min(SCHRITTE, Math.ceil(((nr + 1) * SCHRITTE) / stationen)) - 1;

/**
 * Zeichen einer Aktivität: genau das Teil, das sie nebenan einsetzt. Am Telefon bauen nur die Aktivitäten, darum bringt dieselbe
 * dort oft ein anderes als am Rechner.
 */
export function Teil({ org, nr, davor, zahl }: { org: Kuerzel; nr: number } & Weg) {
  const Zeichen = TEIL[org];
  const [breit, schmal] = [schritt(davor + nr, davor + zahl), schritt(nr, zahl)];
  return (
    <span aria-hidden className={cn('werkteil', `werkstoff-${org}`)}>
      {breit === schmal ? (
        <Zeichen k={breit} />
      ) : (
        <>
          <span className="md:hidden">
            <Zeichen k={schmal} />
          </span>
          <span className="max-md:hidden">
            <Zeichen k={breit} />
          </span>
        </>
      )}
    </span>
  );
}

const STUECK = { at: Holztuer, kt: Papierschnitt, gt: Webstuhl, kgt: Wanne } as const;

/**
 * Werkstück (ADR 0055): Neben „Über die …“, Mission, Vision und Aktivitäten baut die Organisation ihr Handwerk, am Telefon neben den
 * Aktivitäten. Der Rahmen steht, jede Station bringt den nächsten Teil, mit der letzten ist das Stück fertig. Ohne Rollzeitachsen, bei reduzierter Bewegung und im Druck ist es von
 * Anfang an fertig. Rein dekorativ; `legende` nennt das Handwerk.
 */
export function Werkstueck({ org, legende, ...weg }: { org: Kuerzel; legende: ReactNode } & Weg) {
  const Stueck = STUECK[org];
  return (
    <figure className={cn('werkbank', `werkbank-${org} werkstoff-${org}`)}>
      <div aria-hidden className="werkbank-rahmen">
        <div className="werkbank-fenster">
          <Stueck {...weg} />
        </div>
      </div>
      <figcaption className="werkbank-legende">{legende}</figcaption>
    </figure>
  );
}
