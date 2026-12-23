import type { ReactNode } from 'react';
import { stern } from '@/lib/ornament/stern';
import { f, kiel } from './zeichnen';

/** Ein Schuhpaar von oben */
const Schuhe = ({ x, y, farbe, dreh = 0 }: { x: number; y: number; farbe: string; dreh?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${dreh})`}>
    {[-1, 1].map((s) => (
      <g key={s} transform={`translate(${s * 8} 0) scale(${s} 1)`}>
        <path
          d="M1-21C6-21 8-14 7-6C6.2 0 6 4 6 10C6 17 4 20 0 20S-6 17-6 10C-6 4-6-1-6.4-6C-7-15-4-21 1-21Z"
          fill={f(farbe)}
          stroke={f('gruen-950')}
          strokeWidth="1.2"
        />
        <ellipse cy="9" rx="3.6" ry="7.6" fill={f('gruen-950')} />
        <path d="M-4.5-8Q.5-4 5.5-8" fill="none" stroke={f('gruen-950')} strokeWidth="1.4" />
      </g>
    ))}
  </g>
);

const BILDER: Record<'tuer' | 'nische' | 'kanzel', ReactNode> = {
  tuer: (
    <>
      <path d="M0 0H120V84H0Z" fill={f('koralle')} />
      <path d="M36 84V34H84V84" fill="none" stroke={f('gold')} strokeWidth="3" />
      <path d={stern(8, 12, 8.4)} transform="translate(60 58)" fill={f('gold')} />
      <path d="M0 84H120V94H0Z" fill={f('papier')} />
      <path d="M0 84H120" stroke={f('gold')} strokeWidth="3" />
      <Schuhe x={24} y={121} farbe="gold" dreh={-3} />
      <Schuhe x={60} y={121} farbe="tuerkis-hell" />
      <Schuhe x={96} y={121} farbe="papier" dreh={4} />
    </>
  ),
  nische: (
    <>
      <path d="M20 34H100V150H20Z" fill={f('gold')} />
      <path d="M25 39H95V150H25Z" fill={f('tuerkis')} />
      <path d={kiel(33, 48, 54, 102)} fill={f('gold')} />
      <path d={kiel(38, 56, 44, 94)} fill={f('gruen-950')} />
      <path d="M60 56V92" stroke={f('gold')} strokeWidth="2" />
      <path d="M52 92H68L65 100C74 104 74 116 66 120L68 126H52L54 120C46 116 46 104 55 100Z" fill={f('lampe')} />
      <path d="M0 138H120V150H0Z" fill={f('koralle')} />
    </>
  ),
  kanzel: (
    <>
      <path d="M16 138V124L66 74H92V138Z" fill={f('koralle')} />
      <path d="M12 118 66 62V74L12 130Z" fill={f('gold')} />
      <path d="M66 86V50H70V86ZM88 86V50H92V86Z" fill={f('gold')} />
      <path d="M62 52H96L79 28Z" fill={f('tuerkis-hell')} />
      <path d="M62 50H96V55H62Z" fill={f('gold')} />
      <path d={kiel(71, 94, 17, 44)} fill={f('gruen-950')} />
      <path d={stern(8, 9, 6)} transform="translate(48 118)" fill={f('gold')} />
      <path d="M0 138H120V150H0Z" fill={f('gold')} />
    </>
  ),
};
export const ZEICHEN = ['tuer', 'nische', 'kanzel'] as const;

/** Bild in einem kleinen Bogen: Schuhe vor der Schwelle, Gebetsnische, Kanzel. Vorlage der Reihe auf `/moschee-entdecken` */
export function Zeichen({ id, was, grund, rahmen }: { id: string; was: (typeof ZEICHEN)[number]; grund: string; rahmen: string }) {
  return (
    <svg viewBox="-4 -4 128 158" aria-hidden="true">
      <clipPath id={id}>
        <path d={kiel(0, 0, 120, 150)} />
      </clipPath>
      <path d={kiel(0, 0, 120, 150)} fill={f(grund)} />
      <g clipPath={`url(#${id})`}>{BILDER[was]}</g>
      <path d={kiel(0, 0, 120, 150)} fill="none" stroke={f(rahmen)} strokeWidth="5" strokeLinejoin="round" />
    </svg>
  );
}
