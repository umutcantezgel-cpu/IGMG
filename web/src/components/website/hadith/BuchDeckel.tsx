import type { CSSProperties, ReactNode } from 'react';
import { mitStrich } from '@/components/website/umbruch';
import { klassen } from '@/lib/klassen';
import { kachel, stern, type Punkt } from '@/lib/ornament/geometrie';
import { einbandStil, type Einband } from './einband';
import './regal.css';

/** Ab dieser Länge steht der Titel eine Stufe kleiner: Stern und Titel bleiben auch am Telefon im Rahmen */
const LANG = 18;

const f = (n: number) => n.toFixed(1);

/** Bogenkante (dilim): kleine Bögen, die sich von Punkt zu Punkt nach außen wölben. */
const bogenkante = (p: readonly Punkt[], voll = 0.58) =>
  p
    .slice(1)
    .map(([x, y], i) => {
      const r = Math.hypot(x - p[i][0], y - p[i][1]) * voll;
      return `A${f(r)} ${f(r)} 0 0 1 ${f(x)} ${f(y)}`;
    })
    .join('');

/** Mandel (şemse): zwei Kreisbögen treffen sich oben und unten in einer Spitze, der Rand ist in Bögen gegliedert. */
export function mandel(b: number, h: number, n: number, y0 = 0): string {
  const r = (h * h + b * b) / (2 * b);
  const w = Math.asin(h / r);
  const seite = (s: 1 | -1) =>
    Array.from({ length: n + 1 }, (_, i): Punkt => {
      const a = -w + (2 * w * i) / n;
      return [s * (Math.cos(a) * r - (r - b)), y0 + s * Math.sin(a) * r];
    });
  const rechts = seite(1);
  const links = seite(-1);
  return `M${f(rechts[0][0])} ${f(rechts[0][1])}${bogenkante(rechts)}${bogenkante(links)}Z`;
}

/** Arabische Ziffern der Buchnummer, wie auf dem Rücken der arabischen Ausgabe. */
const arabisch = (nr: number) => String(nr).replace(/\d/g, (z) => '٠١٢٣٤٥٦٧٨٩'[Number(z)]);

/** Mittelstück des Einbands mit den beiden Anhängern (salbek), darin Sternmuster und die Buchnummer in arabischen Ziffern. */
function Schemse({ nr, className }: { nr: number; className?: string }) {
  const k = kachel('acht', 62, 56);
  return (
    <svg aria-hidden="true" viewBox="-160 -290 320 580" className={className}>
      <defs>
        <pattern id="deckel-muster" width={k.breite} height={k.hoehe} patternUnits="userSpaceOnUse" x={-k.breite / 2} y={-k.hoehe / 2}>
          <path d={k.linien} fill="none" stroke="var(--bund)" strokeWidth={1.8} strokeLinejoin="round" />
        </pattern>
      </defs>
      <g fill="var(--bund)">
        <path d={mandel(150, 220, 12)} />
        <path d={mandel(17, 27, 3, -257)} />
        <path d={mandel(17, 27, 3, 257)} />
      </g>
      <path d={mandel(140, 206, 12)} fill="var(--glasur)" />
      <path d={mandel(132, 195, 12)} fill="url(#deckel-muster)" stroke="var(--bund)" strokeWidth={1.8} />
      <path d={stern(16, 74, 60)} fill="var(--glasur)" stroke="var(--bund)" strokeWidth={1.8} />
      <path d={stern(16, 66, 53)} fill="var(--bund)" />
      <text
        y={4}
        textAnchor="middle"
        dominantBaseline="central"
        lang="ar"
        fontSize={nr > 9 ? 56 : 72}
        className="font-kufi font-semibold"
        style={{ fill: 'var(--auf-bund)' }}
      >
        {arabisch(nr)}
      </text>
    </svg>
  );
}

/** Eckstück (köşebent): ein Viertel der Mandel, in jede Ecke des Rahmens gespiegelt. */
function Eckstuecke() {
  const rand: Punkt[] = Array.from({ length: 6 }, (_, i): Punkt => {
    const a = (i / 5) * (Math.PI / 2);
    // Ohr in der Mitte: die Kante springt zur Diagonale hin vor
    const r = 78 + 20 * Math.sin(2 * a) ** 2;
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
  const klein = rand.map(([x, y]): Punkt => [x * 0.82, y * 0.82]);
  const d = (p: Punkt[]) => `M0 0H${f(p[0][0])}${bogenkante(p)}V0Z`;
  return ['', '-scale-x-100', '-scale-y-100', '-scale-100'].map((spiegel, i) => (
    <svg
      key={spiegel}
      aria-hidden="true"
      viewBox="0 0 110 110"
      className={`deckel-ecke ${spiegel}`}
      style={{ insetInline: i % 2 ? 'auto 0' : '0 auto', insetBlock: i > 1 ? 'auto 0' : '0 auto' }}
    >
      <path d={d(rand)} fill="var(--bund)" />
      <path d={d(klein)} fill="var(--glasur)" />
      <path d={stern(8, 25, 19)} transform="translate(33 33)" fill="var(--bund)" />
    </svg>
  ));
}

/**
 * Kopf der Buchseite als Buchdeckel (ADR 0055, Welle 6; Vorbild: osmanischer Ledereinband mit Mandel, Eckstücken und
 * doppelter Goldlinie) in der Farbe, die das Buch im Regal hat. Rückweg, Kennung, Hinweis auf die Sprache des Titels und der
 * Titel in einer Zeile mit der Nummer im Achtstern (Sichtabnahme H-3, H-4). Am Telefon entfällt die Mandel.
 */
export function BuchDeckel({
  einband,
  nr,
  oben,
  kennung,
  titelHinweis,
  titel,
  titelStil,
  untertitel,
  zeichenStil,
}: {
  einband: Einband;
  nr: number;
  oben: ReactNode;
  kennung: string;
  titelHinweis: string;
  titel: string;
  titelStil?: CSSProperties;
  untertitel: string;
  zeichenStil?: CSSProperties;
}) {
  return (
    <section className="deckel" data-taglicht style={einbandStil(einband)}>
      <div className="deckel-rahmen">
        <Eckstuecke />
        <div className="flex min-w-0 flex-col gap-3 md:gap-4">
          {oben}
          <p className="text-18 font-bold">{kennung}</p>
          <p className="-mb-1 text-16 md:-mb-2">{titelHinweis}</p>
          <div className="flex min-w-0 items-center gap-4 md:gap-6">
            <span aria-hidden style={zeichenStil} className="deckel-stern size-16 text-20 sternform md:size-24 md:text-36">
              {nr}
            </span>
            <h1
              id="buch-titel"
              lang="en"
              style={titelStil}
              className={klassen('min-w-0 font-bold text-balance', titel.length > LANG ? 'text-display-2' : 'text-display-1')}
            >
              {mitStrich(titel)}
            </h1>
          </div>
          <p className="max-w-text text-20 leading-einleitung text-pretty md:text-24 md:leading-snug">{untertitel}</p>
        </div>
        <Schemse nr={nr} className="deckel-schemse" />
      </div>
    </section>
  );
}
