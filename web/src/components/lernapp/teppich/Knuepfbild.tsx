'use client';

import { type CSSProperties, useEffect, useRef } from 'react';
import { BAND, type Band, BORDUERE, borduere, geknuepft, KELIM, knoten, MITTELFELDER, RAPPORT, vonDerMitte, WOLLE } from './muster';

type Auftrag = {
  baender: readonly Band[];
  /** Motive übereinander */
  rapporte: number;
  /** Bordüre oben und unten, Kelim am Anfang und – wenn fertig – am Ende */
  rand: boolean;
  /** nur die Vorlage auf den Kettfäden (`laengs`: Fäden von oben nach unten) statt der geknüpften Wolle */
  vorlage: boolean | 'laengs';
  /** nur diese eine Reihe (Stelle vom Anfang des Teppichs) */
  spalte?: number;
  /** Bildpunkte je Knoten */
  fein: number;
};

let farben: number[][] | null = null;
/** Wolle als RGB aus den Farbtoken (einmal je Seite) */
function wolle(): number[][] {
  if (farben) return farben;
  const stil = getComputedStyle(document.documentElement);
  farben = WOLLE.map((name) => {
    const hex = stil.getPropertyValue(`--color-${name}`).trim().replace('#', '');
    return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) || 0);
  });
  return farben;
}

export const breiteVon = (n: number, rand: boolean) => (rand ? 2 * KELIM.length : 0) + n * (BAND + 1) - 1;
export const hoeheVon = (rapporte: number, rand: boolean) => rapporte * RAPPORT + (rand ? 2 * BORDUERE : 0);

/** Streut kleine Unterschiede zwischen Knoten, immer gleich (kein Zufall) */
const streu = (x: number, y: number) => (((x * 73856093) ^ (y * 19349663)) >>> 0) % 97;

/** So viele Reihen des ganzen Teppichs sind geknüpft (Band für Band, samt Kelim am Anfang und am Ende) */
export function arbeitskante(baender: readonly Band[], rand: boolean): number {
  const i = baender.findIndex((x) => x.fertig < x.gesamt);
  return i < 0 ? breiteVon(baender.length, rand) : (rand ? KELIM.length : 0) + i * (BAND + 1) + geknuepft(baender[i]!);
}

function zeichne(leinwand: HTMLCanvasElement, { baender, rapporte, rand, vorlage, spalte, fein }: Auftrag) {
  const stift = leinwand.getContext('2d');
  if (!stift) return;
  const b = breiteVon(baender.length, rand);
  const h = hoeheVon(rapporte, rand);
  const anfang = rand ? KELIM.length : 0;
  const oben = rand ? BORDUERE : 0;
  const farbe = wolle();
  const breite = spalte === undefined ? b : 1;
  const bild = stift.createImageData(breite * fein, h * fein);
  const d = bild.data;
  // ein Knoten: zwei Wollschlingen, die sich nach innen neigen – unten und in der Mitte dunkler
  const relief = Array.from({ length: fein * fein }, (_, i) => {
    const u = ((i % fein) + 0.5) / fein;
    const v = (Math.floor(i / fein) + 0.5) / fein + Math.abs(u - 0.5) * 0.7;
    return 1.1 - 0.34 * (v % 1) ** 3 - (Math.abs(u - 0.5) < 0.6 / fein ? 0.12 : 0) - (u < 0.8 / fein ? 0.14 : 0);
  });
  // Vorlage: je Knoten ein getönter Punkt, durch die Mitte läuft der helle Kettfaden
  const faden = Array.from(
    { length: fein * fein },
    (_, i) => (vorlage === 'laengs' ? i % fein : Math.floor(i / fein)) === Math.floor(fein / 2),
  );
  for (let q = 0; q < breite; q++) {
    const x = spalte ?? q;
    const im = x - anfang;
    const nr = Math.floor(im / (BAND + 1));
    const stelle = im - nr * (BAND + 1);
    const band = baender[nr];
    const fuge = stelle === BAND;
    if (!vorlage && band && stelle >= geknuepft(band) && !(fuge && band.fertig >= band.gesamt)) continue;
    if (!vorlage && im >= 0 && !band && arbeitskante(baender, rand) < b) continue;
    // Abrasch: Wolle aus verschiedenen Färbungen, Reihe um Reihe ein wenig heller oder dunkler
    const abrasch = 1 + 0.07 * Math.sin(x * 0.21) * Math.sin(x * 0.047 + 2);
    for (let y = 0; y < h; y++) {
      const innen = y >= oben && y < h - oben;
      const c =
        im < 0
          ? KELIM[x]!
          : !band
            ? KELIM[Math.max(0, b - 1 - x)]!
            : !innen
              ? borduere(x, y < oben ? y : h - 1 - y)
              : fuge
                ? 1
                : knoten(band.nr, stelle, y - oben);
      const ton = abrasch * (0.95 + streu(x, y) / 970);
      for (let i = 0; i < fein * fein; i++) {
        const o = ((y * fein + Math.floor(i / fein)) * breite * fein + q * fein + (i % fein)) * 4;
        const hell = vorlage && faden[i];
        for (let k = 0; k < 3; k++) {
          const w = farbe[c]![k]!;
          d[o + k] = hell ? farbe[0]![k]! * 0.45 + w * 0.55 : vorlage ? w : w * ton * relief[i]!;
        }
        d[o + 3] = hell ? 120 : vorlage ? 62 : 255;
      }
    }
  }
  stift.putImageData(bild, 0, 0);
}

/**
 * Geknüpftes Bild: ein Knoten ist ein Knoten, mit Relief und Abrasch (den kleinen Farbunterschieden handgefärbter Wolle).
 * Gezeichnet einmal auf eine Leinwand, Farben aus den Token. Größe über `--k` (Seite eines Knotens) am Vorfahren, in `rtl`
 * gespiegelt. Nur Schmuck: Der Stand steht immer auch als Text daneben.
 */
export function Knuepfbild({
  baender,
  rapporte = 1,
  rand = false,
  vorlage = false,
  spalte,
  fein = vorlage ? 3 : 6,
  className = '',
}: { baender: readonly Band[]; className?: string } & Partial<Omit<Auftrag, 'baender'>>) {
  const leinwand = useRef<HTMLCanvasElement>(null);
  const stand = baender.map((b) => `${b.nr}:${b.fertig}/${b.gesamt}`).join();
  const b = spalte === undefined ? breiteVon(baender.length, rand) : 1;
  const h = hoeheVon(rapporte, rand);
  useEffect(() => {
    if (leinwand.current) zeichne(leinwand.current, { baender, rapporte, rand, vorlage, spalte, fein });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `stand` steht für `baender`
  }, [stand, rapporte, rand, vorlage, spalte, fein]);
  return (
    <canvas
      ref={leinwand}
      aria-hidden
      width={b * fein}
      height={h * fein}
      className={`knuepfbild ${className}`}
      style={{ '--b': b, '--h': h, '--reihen': arbeitskante(baender, rand) } as CSSProperties}
    />
  );
}

const kacheln = new Map<string, string>();
/** Ein Rapport eines Bands als Bild (Adresse für `background-image`), je Motiv nur einmal gezeichnet */
function rapportBild(nr: number, vorlage: boolean): string {
  const name = `${nr}${vorlage ? 'v' : ''}`;
  let bild = kacheln.get(name);
  if (!bild) {
    const leinwand = document.createElement('canvas');
    const fein = vorlage ? 3 : 4;
    leinwand.width = BAND * fein;
    leinwand.height = RAPPORT * fein;
    zeichne(leinwand, { baender: [{ nr, gesamt: 1, fertig: 1 }], rapporte: 1, rand: false, vorlage: vorlage && 'laengs', fein });
    bild = `url("${leinwand.toDataURL()}")`;
    kacheln.set(name, bild);
  }
  return bild;
}

/**
 * Läufer: ein einzelnes Band, das sich nach unten so oft wiederholt, wie Platz ist (Welle 17). Ein kleines Bild je Motiv,
 * vom Browser gekachelt; alle Stationen mit demselben Motiv teilen es. Höhe und Breite gibt der Platz vor (`className`).
 */
export function Laeuferbild({ nr, vorlage = false, className = '' }: { nr: number; vorlage?: boolean; className?: string }) {
  const bahn = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    bahn.current?.style.setProperty('background-image', rapportBild(nr, vorlage));
  }, [nr, vorlage]);
  return <span ref={bahn} aria-hidden className={`laeufer-bild ${className}`} />;
}

/**
 * Teppich auf dem Knüpfstuhl: unten die Vorlage auf den Kettfäden, darüber die geknüpfte Wolle bis zur Arbeitskante. `waechst`:
 * Beim ersten Anblick setzt sie sich Reihe um Reihe (`teppich-waechst`); bei reduzierter Bewegung steht sie gleich da.
 */
export function Teppich({
  waechst = false,
  fein,
  ...bild
}: {
  baender: readonly Band[];
  rapporte?: number;
  rand?: boolean;
  fein?: number;
  waechst?: boolean;
}) {
  return (
    <span aria-hidden className="relative block">
      <Knuepfbild {...bild} vorlage className={waechst ? 'vorlage-kommt' : ''} />
      <Knuepfbild {...bild} fein={fein} className={`absolute start-0 top-0 ${waechst ? 'teppich-waechst' : ''}`} />
    </span>
  );
}

/** Dauer des Knüpfens, wie `--dauer-moment`; vorher steht kurz die Vorlage */
const MOMENT = 1200;
const RUHE_VORHER = 300;

/**
 * Teppich einer kurzen Einheit (Welle 20): lauter Motive dieser Einheit mit Bordüre und Kelim. Er knüpft sich von der Mitte nach
 * außen, vom Anteil `von` bis `bis`; am Rand liegen die eben gesetzten Knoten für ein Bild golden. Gezeichnet wird je Bild nur, was
 * dazukommt. Bei reduzierter Bewegung und ohne neue Lektion steht er gleich da. Nur Schmuck, der Stand steht daneben als Text.
 */
export function Mittelteppich({ nr, von, bis }: { nr: number; von: number; bis: number }) {
  const leinwand = useRef<HTMLCanvasElement>(null);
  const [b, h, fein] = [breiteVon(MITTELFELDER, true), hoeheVon(1, true), 9];
  useEffect(() => {
    const ziel = leinwand.current;
    const stift = ziel?.getContext('2d');
    if (!ziel || !stift) return;
    const voll = document.createElement('canvas');
    [voll.width, voll.height] = [ziel.width, ziel.height];
    zeichne(voll, {
      baender: Array.from({ length: MITTELFELDER }, () => ({ nr, gesamt: 1, fertig: 1 })),
      rapporte: 1,
      rand: true,
      vorlage: false,
      fein,
    });
    const knotenfolge = vonDerMitte(b, h);
    // Maß ist, was man sieht: Am Telefon ragt der Teppich über den Rand
    const sichtbar = Math.min(b, ((ziel.closest('figure')?.clientWidth ?? 0) / Math.max(1, ziel.clientWidth)) * b) / 2;
    const weite = (anteil: number) => (anteil >= 1 ? Infinity : anteil * sichtbar);
    const ort = (stelle: number) => [(stelle % b) * fein, Math.floor(stelle / b) * fein] as const;
    let naechster = 0;
    let frisch: number[] = [];
    const knuepfe = (bisAbstand: number, golden: boolean) => {
      for (const stelle of frisch) {
        const [x, y] = ort(stelle);
        stift.drawImage(voll, x, y, fein, fein, x, y, fein, fein);
      }
      frisch = [];
      const [r, g, blau] = wolle()[WOLLE.indexOf('gold')]!;
      stift.fillStyle = `rgb(${r} ${g} ${blau})`;
      for (; naechster < knotenfolge.length && knotenfolge[naechster]!.abstand <= bisAbstand; naechster++) {
        const { stelle } = knotenfolge[naechster]!;
        const [x, y] = ort(stelle);
        if (golden) {
          stift.fillRect(x, y, fein, fein);
          frisch.push(stelle);
        } else stift.drawImage(voll, x, y, fein, fein, x, y, fein, fein);
      }
    };
    stift.clearRect(0, 0, ziel.width, ziel.height);
    if (von >= bis || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return knuepfe(weite(bis), false);
    if (von > 0) knuepfe(weite(von), false);
    // bis über die Ecken des sichtbaren Stücks hinaus, danach der Rest auf einmal
    const [ab, ende] = [weite(von), bis >= 1 ? sichtbar + h / 2 : weite(bis)];
    let beginn = 0;
    let bild = requestAnimationFrame(function schritt(jetzt) {
      beginn ||= jetzt + RUHE_VORHER;
      const t = Math.min(1, Math.max(0, (jetzt - beginn) / MOMENT));
      if (t < 1) {
        knuepfe(ab + (ende - ab) * (1 - (1 - t) ** 2), true);
        bild = requestAnimationFrame(schritt);
      } else knuepfe(weite(bis), false);
    });
    return () => cancelAnimationFrame(bild);
  }, [nr, von, bis, b, h, fein]);
  return (
    <span className="mittelteppich">
      <Knuepfbild baender={Array.from({ length: MITTELFELDER }, () => ({ nr, gesamt: 1, fertig: 1 }))} rand vorlage fein={5} />
      <canvas
        ref={leinwand}
        aria-hidden
        width={b * fein}
        height={h * fein}
        className="knuepfbild absolute start-0 top-0"
        style={{ '--b': b, '--h': h } as CSSProperties}
      />
    </span>
  );
}

/**
 * Bespannter Webstuhl ohne Leinwand (Welle 14): Kelim am Anfang, Kettfäden und je Einheit ein blasses Feld in ihrer Glasur,
 * auf den Knoten genau so groß wie der Teppich darüber. Er steht schon in der Seite vom Server; der Teppich knüpft sich dann
 * hinein (`geknuepft`).
 */
export function Webrahmen({
  felder,
  ab = 1,
  rapporte = 1,
  rand = true,
  geknuepft = false,
}: {
  felder: number;
  /** Nummer der ersten Einheit im Kurs (bestimmt die Glasur) */
  ab?: number;
  rapporte?: number;
  rand?: boolean;
  geknuepft?: boolean;
}) {
  const groesse = { '--b': breiteVon(felder, rand), '--h': hoeheVon(rapporte, rand) } as CSSProperties;
  return (
    <span aria-hidden className={`webrahmen ${rand ? 'webrahmen-rand' : ''}`} data-geknuepft={geknuepft || undefined} style={groesse}>
      {Array.from({ length: felder }, (_, i) => (
        <span key={i} className={`webrahmen-feld glasur-feld-${(ab - 1 + i) % 5}`} />
      ))}
    </span>
  );
}
