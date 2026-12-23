import '@/app/gestaltung/igmg.css';
import type { CSSProperties } from 'react';
import { stern } from '@/lib/ornament/stern';

/** Halbmesser einer Spirale; alle Ringe haben denselben Abstand von Mitte zu Mitte (81,7) */
const S = 40.8;
const r1 = (n: number) => Math.round(n * 10) / 10;

/** Verteilt die Spiralen auf drei Ringe (8 : 14 : 22, je Ring gerade: Der Drehsinn wechselt von Spirale zu Spirale) */
function ringe(anzahl: number): number[] {
  const gerade = (x: number) => Math.max(2, Math.round(x / 2) * 2);
  const innen = gerade((anzahl * 8) / 44);
  const mitte = gerade((anzahl * 14) / 44);
  return [innen, mitte, anzahl - innen - mitte];
}

/**
 * Spirale um (0,0), Ringmitte unten: Der Stängel läuft außen (`sinn` 1) oder innen (−1) um den Kreis zum Nachbarn, von dort rollt
 * der Zweig nach innen; `blaetter` kleine Blätter sitzen abwechselnd an beiden Seiten.
 */
function spirale(n: number, sinn: 1 | -1, blaetter: number) {
  // Richtung zum Nachbarn, von der Tangente um den halben Winkelschritt zur Ringmitte geneigt
  const neigung = Math.PI / n;
  const rechts = neigung;
  const links = Math.PI - neigung;
  const [von, bis] = [links, rechts];
  const weg = sinn === 1 ? Math.PI + 2 * neigung : Math.PI - 2 * neigung;
  const drehung = 1.5 * 2 * Math.PI;
  const ort = (s: number) => {
    // s < 0: Stängel, s ≥ 0: Zweig
    if (s < 0) return { w: von + sinn * weg * (1 + s), r: S };
    return { w: bis + sinn * drehung * s, r: S * (1 - 0.86 * s) };
  };
  const punkt = (s: number) => {
    const { w, r } = ort(s);
    return [r1(r * Math.cos(w)), r1(r * Math.sin(w))];
  };
  const zug = [...Array.from({ length: 9 }, (_, i) => -1 + i / 8), ...Array.from({ length: 30 }, (_, i) => (i + 1) / 30)];
  const linie = zug.map((s, i) => `${i ? 'L' : 'M'}${punkt(s).join(' ')}`).join('');
  const blatt = Array.from({ length: blaetter }, (_, i) => {
    const s = -0.85 + (i / (blaetter - 1)) * 1.5;
    const { w, r } = ort(s);
    const [x, y] = punkt(s);
    const tangente = (w + (sinn * Math.PI) / 2) * (180 / Math.PI);
    const seite = i % 2 ? 1 : -1;
    const g = 0.62 + 0.38 * (r / S);
    return `translate(${x} ${y})rotate(${Math.round(tangente + seite * 48)})scale(${r1(g * 10) / 10})`;
  });
  return { linie, blatt };
}

/**
 * Teller des Dachverbands (ADR 0055, Musterkatalog 2 Nr. 28): eine Spirale je Region auf drei Ringen, die Mitte ist die Zentrale,
 * unsere Region steht in Koralle, Regionen im Aufbau sind noch blass. Vorbild: İznik-Schalen im „Tuğrakeş“-Stil um 1540, feine
 * blaue Spiralranken auf Weiß. Alle Zahlen kommen aus dem Seiteninhalt; dekorativ, die Angaben stehen als Text daneben.
 */
export function Teller({
  regionen,
  aufbau = 0,
  blaetter,
  eigene,
  className,
}: {
  regionen: number;
  aufbau?: number;
  /** Blätter je Spirale */
  blaetter: number;
  /** Gibt es eine eigene Region? */
  eigene: boolean;
  className?: string;
}) {
  const verteilung = ringe(regionen);
  let nr = 0;
  // Unsere Region auf dem äußeren Ring, rechts oben; die Regionen im Aufbau am Ende des Zugs
  const wir = eigene ? verteilung[0] + verteilung[1] + 3 : -1;
  return (
    <svg aria-hidden="true" viewBox="-412 -412 824 824" className={className}>
      <defs>
        <path id="teller-blatt" d="M0 0C3-5 9-6 14-1C9 3 4 4 0 0Z" />
        {verteilung.flatMap((n, k) =>
          ([1, -1] as const).map((sinn) => {
            const { linie, blatt } = spirale(n, sinn, blaetter);
            return (
              <g key={`${k}/${sinn}`} id={`teller-${k}-${sinn}`}>
                <path d={linie} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinejoin="round" strokeLinecap="round" />
                {blatt.map((t, i) => (
                  <use key={i} href="#teller-blatt" transform={t} fill="currentColor" />
                ))}
                <path d={stern(8, 7.5, 4.6)} fill="currentColor" />
              </g>
            );
          }),
        )}
      </defs>
      {/* Schatten, Rand mit Passen, Spiegel */}
      <path
        d={passen(400)}
        className="fill-gruen-950/35"
        transform="translate(0 10)"
        style={{ translate: 'calc(var(--sonne-r, -0.5) * -18px) 0' }}
      />
      <path d={passen(404)} className="fill-zypresse" />
      <path d={passen(394)} className="fill-papier" />
      <circle r={378} className="fill-zypresse" />
      {Array.from({ length: 66 }, (_, i) => (
        <use
          key={i}
          href="#teller-blatt"
          transform={`rotate(${r1((i * 360) / 66)}) translate(361 -8) rotate(${i % 2 ? 62 : 118}) scale(1.7)`}
          className={i % 2 ? 'fill-papier' : 'fill-minze'}
        />
      ))}
      <circle r={343} className="fill-papier" />
      <circle r={337} className="fill-none stroke-gruen-700" strokeWidth={1.6} />
      <circle r={234} className="fill-none stroke-gruen-700/50" strokeWidth={1.4} strokeDasharray="0 7" strokeLinecap="round" />
      {verteilung.flatMap((n, k) => {
        const radius = S / Math.sin(Math.PI / n);
        return Array.from({ length: n }, (_, i) => {
          const j = nr++;
          return (
            <g key={j} transform={`rotate(${r1((i * 360) / n)}) translate(0 ${r1(-radius)})`}>
              <g
                className={`teller-spirale ${j === wir ? 'text-koralle' : j >= regionen - aufbau ? 'text-minze' : 'text-gruen-700'}`}
                style={{ '--i': j } as CSSProperties}
              >
                {j === wir ? <circle r={S - 1} className="fill-gold/45" /> : null}
                <use href={`#teller-${k}-${i % 2 ? -1 : 1}`} />
              </g>
            </g>
          );
        });
      })}
      {/* Mitte: die Zentrale */}
      <path d={stern(16, 58, 46)} className="fill-kobalt" />
      <path d={stern(8, 44, 31)} className="fill-papier" />
      <path d={stern(8, 33, 23)} className="fill-salbei" />
      <path d={stern(8, 14, 9)} className="fill-gold" />
    </svg>
  );
}

/** Tellerrand mit 24 flachen Bögen (dilimli kenar) */
function passen(r: number): string {
  const n = 24;
  const p = (radius: number, w: number) => `${r1(radius * Math.cos(w))} ${r1(radius * Math.sin(w))}`;
  const d = (2 * Math.PI) / n;
  return `M${p(r - 8, 0)}${Array.from({ length: n }, (_, i) => `Q${p(r + 14, (i + 0.5) * d)} ${p(r - 8, (i + 1) * d)}`).join('')}Z`;
}
