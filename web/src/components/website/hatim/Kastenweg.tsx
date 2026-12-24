import type { CSSProperties, ReactNode } from 'react';
import { stern } from '@/lib/ornament/stern';
import { ACHTSTERN, Facetten, SCHIMMER } from './Perle';
import './hatim.css';

/** Rauten aus Perlmutt in einer Reihe */
const rauten = (von: number, bis: number, y: number, n: number) =>
  Array.from({ length: n }, (_, i) => `M${(von + ((bis - von) * (i + 0.5)) / n).toFixed(1)} ${y - 5}l5 5-5 5-5-5z`).join('');

/** Füllung eines Deckels: Rahmen, Goldfaden und drei Sterne */
function Deckelbild({ innen = false }: { innen?: boolean }) {
  return (
    <svg viewBox="0 0 442 180" preserveAspectRatio="none" className={innen ? 'cuz-innen' : 'cuz-aussen'}>
      <path d="M0 0H442V180H0Z" className="cuz-holz" />
      <path d="M14 14H428V166H14Z" strokeWidth="3" className={innen ? 'fill-zypresse stroke-gold' : 'cuz-holz-tief stroke-gold'} />
      {[95, 221, 347].map((x, i) => (
        <g key={x} transform={`translate(${x} 90)`} fill="none" strokeWidth="2.5" className="stroke-gold">
          <path d={stern(8, i === 1 ? 62 : 46, i === 1 ? 47.4 : 35.2)} />
          <path d={stern(8, i === 1 ? 34 : 24, i === 1 ? 26 : 18.4)} className={innen ? 'fill-salbei' : 'cuz-holz'} />
        </g>
      ))}
    </svg>
  );
}

/** Rücken der übrigen Bände im Kasten, in der Mitte die Lücke für den einen */
const BAENDE = [
  'fill-zypresse',
  'fill-salbei',
  'fill-zypresse',
  'fill-gruen-700',
  '',
  'fill-salbei',
  'fill-zypresse',
  'fill-gruen-700',
  'fill-zypresse',
];

/**
 * „So machen Sie mit“ als Handgriff (Welle 17, ADR 0055): Ein kleiner Cüz-Kasten haftet neben den drei Schritten. Mit Schritt 1 hebt
 * sich der Deckel, mit Schritt 2 steigt ein Band heraus, mit Schritt 3 kehrt er zurück und sein Stern aus Perlmutt setzt sich. Er
 * zeigt keinen Stand, den echten zeigt nur der große Kasten. Ohne Rollzeitachse und bei reduzierter Bewegung steht er offen.
 */
export function Kastenweg({ schritte }: { schritte: readonly ReactNode[] }) {
  return (
    <div className="cuz-ablauf">
      <div aria-hidden className="cuz-buehne cuz-perlmutt">
        <div className="cuz-szene">
          <div className="cuz-deckel">
            <Deckelbild innen />
            <Deckelbild />
          </div>
          <svg viewBox="0 0 520 200" className="cuz-fach">
            <path d="M39 0H481L520 60V200H0V60Z" className="cuz-schacht" />
            {BAENDE.map((f, i) =>
              f ? (
                <g key={i} transform={`translate(${46 + i * 48} ${22 + (i % 3) * 5})`}>
                  <path d="M0 6Q0 0 6 0H38Q44 0 44 6V120H0Z" className={f} />
                  <path d="M0 14H44M0 20H44" strokeWidth="2" className="stroke-gold" />
                </g>
              ) : null,
            )}
          </svg>
          <div className="cuz-hebt">
            <svg viewBox="0 0 130 190" className="cuz-senkt">
              <path d="M12 8H126V190H12Z" className="fill-(--tag-papier)" />
              <path d="M12 14H126M12 20H126" strokeWidth="1.5" className="stroke-tinte/25" />
              <path d="M0 6Q0 0 6 0H112Q118 0 118 6V190H0Z" className="fill-koralle" />
              <path d="M0 6Q0 0 6 0H14V190H0Z" className="fill-tinte/25" />
              <path d="M24 12H108V178H24Z" fill="none" strokeWidth="3" className="stroke-gold" />
              <path d={stern(8, 32, 24.5)} transform="translate(66 92)" strokeWidth="3" className="fill-gold stroke-gold" />
              <path d={stern(8, 19, 14.5)} transform="translate(66 92)" className="fill-koralle" />
            </svg>
          </div>
          <svg viewBox="0 0 520 250" className="cuz-front">
            <path d="M26 232H92L84 250H34ZM428 232H494L486 250H436Z" className="fill-gold" />
            <path d="M0 0H520V236H0Z" className="cuz-holz" />
            <path d="M0 0H520V10H0Z" className="fill-gold" />
            <path d="M22 32H498V214H22Z" strokeWidth="3" className="cuz-holz-tief stroke-gold" />
            <path d={rauten(34, 486, 47, 30) + rauten(34, 486, 199, 30)} style={{ fill: 'var(--perle-1)' }} />
            <path d="M34 60H486V186H34Z" fill="none" strokeWidth="2" className="stroke-gold" />
            {[96, 424].map((x) => (
              <g key={x} transform={`translate(${x} 123)`} fill="none" strokeWidth="2.5" className="stroke-gold">
                <path d={stern(8, 52, 39.8)} />
                <path d={stern(8, 33, 25.3)} />
                <path d={stern(8, 14, 10.7)} style={{ fill: 'var(--perle-2)' }} />
              </g>
            ))}
            <path d={ACHTSTERN} transform="translate(260 123) scale(1.75)" className="cuz-mulde" />
          </svg>
          <svg viewBox="-50 -50 100 100" className="cuz-stein">
            <Facetten />
            {SCHIMMER.map((d, i) => (
              <path key={i} d={d} className="cuz-schein" style={{ '--nr': i } as CSSProperties} />
            ))}
          </svg>
        </div>
      </div>
      <ol className="cuz-schritte">
        {schritte.map((s, i) => (
          <li key={i} className="cuz-schritt" style={{ viewTimelineName: `--cuz-${i}` } as CSSProperties}>
            <span aria-hidden className="zeit text-buehne leading-none! font-bold text-gruen-700">
              {i + 1}
            </span>
            <span className="max-w-[24ch] font-display text-30 leading-snug font-bold text-balance md:text-36">{s}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
