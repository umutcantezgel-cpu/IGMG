import '@/app/gestaltung/ramadan.css';
import type { CSSProperties, ReactNode } from 'react';
import { stern, zufall } from '@/lib/ornament/geometrie';

const r1 = (n: number) => Math.round(n * 10) / 10;
const auf = (r: number, grad: number) => [r1(r * Math.cos((grad * Math.PI) / 180)), r1(r * Math.sin((grad * Math.PI) / 180))] as const;

/** Farben der Speisen, aus den Tokens gemischt */
const KRUSTE = 'color-mix(in oklab, var(--color-gold) 62%, var(--color-koralle))';
const TEIG = 'color-mix(in oklab, var(--color-gold) 84%, var(--color-koralle))';
const DATTEL = 'color-mix(in oklab, var(--color-koralle) 48%, var(--color-tinte))';
const SUPPE = 'color-mix(in oklab, var(--color-gold) 55%, var(--color-koralle))';
const KUPFER = 'color-mix(in oklab, var(--color-gold) 80%, var(--color-weiss))';

/** Ein Gegenstand auf der Tafel: steht an seinem Platz, wirft Schatten und kommt beim Hereinscrollen an die Reihe */
function Ding({ x, y, r, nr, children }: { x: number; y: number; r: number; nr: number; children: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="sofra-ding" style={{ '--i': nr } as CSSProperties}>
        <circle r={r} cy={r * 0.05} className="sofra-schatten fill-tinte/30" />
        {children}
      </g>
    </g>
  );
}

/**
 * Iftar-Tafel von oben (ADR 0055): auf dem runden Tuch steht das Kupfertablett (sini) mit Ramadan-Pide, Datteln, Linsensuppe,
 * Oliven und Wasser. Vorbild: die Sofra auf dem Boden, um die alle im Kreis sitzen. Dekorativ.
 */
export function Sofra({ className }: { className?: string }) {
  const z = zufall('ramadan-pide');
  // Schwarzkümmel und Sesam auf der Pide, außerhalb des Randes nichts
  const koerner = Array.from({ length: 90 }, () => {
    const [x, y] = auf(Math.sqrt(z()) * 128, z() * 360);
    return { x, y, w: Math.round(z() * 180), dunkel: z() < 0.45 };
  });
  const datteln = [
    [0, 0, 20],
    [34, -8, 80],
    [-32, 10, -70],
    [10, 34, -15],
    [-14, -34, 10],
    [30, 28, 40],
    [-30, -22, -40],
  ] as const;
  return (
    <svg aria-hidden="true" viewBox="-560 -560 1120 1120" className={className}>
      <defs>
        <pattern id="sofra-tuch" width="56" height="56" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="56" height="56" className="fill-papier" />
          <rect width="28" height="56" className="fill-salbei/55" />
          <rect width="56" height="28" className="fill-salbei/55" />
          <path d="M42 0V56M0 42H56" className="stroke-koralle" strokeWidth="2.5" />
        </pattern>
        <pattern id="sofra-pide" width="38" height="38" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <path d="M0 0H38M0 0V38" strokeWidth="13" style={{ stroke: KRUSTE }} />
        </pattern>
        <clipPath id="sofra-laib">
          <circle r="136" />
        </clipPath>
      </defs>
      {/* Tuch mit Fransen */}
      <circle r="540" className="fill-none stroke-papier" strokeWidth="26" strokeDasharray="3 7" />
      <circle r="530" fill="url(#sofra-tuch)" />
      <circle r="521" className="fill-none stroke-papier" strokeWidth="18" />
      <circle r="521" className="fill-none stroke-koralle" strokeWidth="4" />
      {/* Kupfertablett: gewellter Rand, getriebener Stern */}
      <circle r="424" className="sofra-schatten-tief fill-tinte/35" />
      <path d={stern(48, 424, 408)} strokeLinejoin="round" strokeWidth="10" className="fill-gold stroke-gold" />
      <circle r="392" style={{ fill: KUPFER }} />
      <g className="fill-none stroke-gold" strokeWidth="4" strokeLinejoin="round">
        <circle r="380" />
        <circle r="350" />
        <path d={stern(24, 346, 300)} />
        <path d={stern(24, 346, 300, 7.5)} />
        <path d={stern(12, 296, 214)} />
        <path d={stern(12, 296, 214, 15)} />
      </g>
      {Array.from({ length: 48 }, (_, i) => {
        const [x, y] = auf(365, i * 7.5);
        return <circle key={i} cx={x} cy={y} r="4.5" className="fill-gold" />;
      })}
      {/* Pide: Rand, Rautenmuster, Körner */}
      <Ding x={-20} y={-8} r={172} nr={0}>
        <ellipse rx="172" ry="168" style={{ fill: KRUSTE }} />
        <circle r="150" style={{ fill: TEIG }} />
        <circle r="136" fill="url(#sofra-pide)" />
        <circle r="137" fill="none" strokeWidth="8" style={{ stroke: KRUSTE }} />
        <g clipPath="url(#sofra-laib)">
          {koerner.map((k, i) => (
            <ellipse
              key={i}
              rx="4"
              ry="2"
              transform={`translate(${k.x} ${k.y})rotate(${k.w})`}
              className={k.dunkel ? 'fill-tinte' : 'fill-papier'}
            />
          ))}
        </g>
      </Ding>
      {/* Datteln */}
      <Ding x={228} y={-196} r={92} nr={1}>
        <circle r="92" className="fill-zypresse" />
        <circle r="80" className="fill-papier" />
        <circle r="73" className="fill-none stroke-gruen-700" strokeWidth="3" strokeDasharray="1 12" strokeLinecap="round" />
        {datteln.map(([x, y, w], i) => (
          <g key={i} transform={`translate(${x} ${y})rotate(${w})`}>
            <ellipse rx="22" ry="12.5" style={{ fill: DATTEL }} />
            <path d="M-13-4Q0-9 13-4" fill="none" strokeWidth="3" strokeLinecap="round" className="stroke-gold/70" />
          </g>
        ))}
      </Ding>
      {/* Linsensuppe mit Zitrone und Minze */}
      <Ding x={232} y={112} r={114} nr={2}>
        <circle r="114" className="fill-salbei" />
        <circle r="102" className="fill-papier" />
        <circle r="88" style={{ fill: SUPPE }} />
        <path d="M-52-30Q-16-62 24-50T60-8" fill="none" strokeWidth="9" strokeLinecap="round" className="stroke-koralle" />
        <g transform="translate(22 26)rotate(-24)">
          <path d="M-34 0A34 34 0 0 1 34 0Z" className="fill-papier" />
          <path d="M-28-3A28 28 0 0 1 28-3Z" className="fill-gold" />
          <path d="M0-3V-28M0-3L-20-21M0-3L20-21" className="stroke-papier" strokeWidth="3" />
        </g>
        <path d="M-40 20C-34 2-14 2-8 14C-16 30-32 32-40 20Z" className="fill-gruen-700" />
        <path d="M-40 20L-14 14" className="stroke-gruen-100" strokeWidth="2" />
      </Ding>
      {/* Oliven */}
      <Ding x={-122} y={-276} r={76} nr={3}>
        <circle r="76" className="fill-koralle" />
        <circle r="65" className="fill-papier" />
        {[0, 60, 120, 180, 240, 300].map((w) => {
          const [x, y] = auf(34, w + 12);
          return (
            <g key={w} transform={`translate(${x} ${y})rotate(${w * 1.7})`}>
              <ellipse rx="17" ry="13" className="fill-gruen-800" />
              <circle cx="7" cy="-3" r="3.5" className="fill-gruen-100/70" />
            </g>
          );
        })}
        <ellipse rx="17" ry="13" className="fill-gruen-950" />
      </Ding>
      {/* Weißkäse */}
      <Ding x={-150} y={258} r={86} nr={4}>
        <circle r="86" className="fill-gruen-700" />
        <circle r="75" className="fill-gruen-100" />
        <g strokeLinejoin="round" strokeWidth="3" className="fill-weiss stroke-gruen-700/40">
          <path d="M-46-22L-6-34L4 0L-36 12Z" />
          <path d="M8-32L46-16L32 16L-2 2Z" />
          <path d="M-26 18L16 8L24 42L-16 48Z" />
        </g>
      </Ding>
      {/* Wasser in Gläsern */}
      {(
        [
          [-316, -120],
          [-312, 96],
          [62, -318],
          [60, 316],
        ] as const
      ).map(([x, y], i) => (
        <Ding key={`${x}/${y}`} x={x} y={y} r={46} nr={5 + i}>
          <circle r="46" className="fill-weiss/75" />
          <circle r="38" className="fill-minze" />
          <circle r="38" className="fill-none stroke-weiss" strokeWidth="4" />
          <path d="M-22-10A24 24 0 0 1 0-24" fill="none" strokeWidth="6" strokeLinecap="round" className="stroke-weiss" />
        </Ding>
      ))}
    </svg>
  );
}
