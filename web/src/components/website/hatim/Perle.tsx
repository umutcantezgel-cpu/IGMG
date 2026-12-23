import { klassen } from '@/lib/klassen';
import { pfad, stern, type Punkt } from '@/lib/ornament/stern';

/** Achtstern aus zwei Quadraten: innen das 0,765-Fache des Außenradius */
const AUSSEN = 46;
const INNEN = 35.2;
const PUNKTE = Array.from({ length: 16 }, (_, i): Punkt => {
  const w = ((-90 + i * 22.5) * Math.PI) / 180;
  const r = i % 2 ? INNEN : AUSSEN;
  return [r * Math.cos(w), r * Math.sin(w)];
});
export const ACHTSTERN = stern(8, AUSSEN, INNEN);
/** Ton je Facette (0 weiß, 1 Hauch Grün, 2 Minze, 3 Lampenlicht): unregelmäßig wie gewachsenes Perlmutt, Nachbarn nie gleich */
const TON = [0, 2, 1, 3, 0, 1, 2, 0, 3, 1, 0, 2, 1, 0, 3, 2];
const facetten = (welche: (i: number) => boolean) =>
  PUNKTE.map((p, i) => (welche(i) ? pfad([[0, 0], p, PUNKTE[(i + 1) % 16]!]) : '')).join('');
const JE_TON = [0, 1, 2, 3].map((t) => facetten((i) => TON[i] === t));
/** Drei Gruppen, die nacheinander aufschimmern (Ablauf auf /hatim) */
export const SCHIMMER = [0, 1, 2].map((g) => facetten((i) => (i * 5) % 3 === g));

/** Stern aus Perlmutt in 16 Facetten; Farben `--perle-0` … `--perle-3` aus `hatim.css` (nachts eine Stufe gedämpft) */
export function Facetten() {
  return (
    <>
      <path d={ACHTSTERN} className="cuz-fassung" />
      {JE_TON.map((d, i) => (
        <path key={i} d={d} style={{ fill: `var(--perle-${i})` }} className="cuz-facette" />
      ))}
    </>
  );
}

/** Einmal je Seite oder Kasten: die beiden Zeichnungen, auf die jedes Bett verweist */
export function Vorrat({ kennung }: { kennung: string }) {
  return (
    <svg aria-hidden="true" width="0" height="0" className="absolute">
      <defs>
        <g id={`${kennung}-perle`}>
          <Facetten />
        </g>
        <g id={`${kennung}-bett`}>
          <path d={ACHTSTERN} className="cuz-mulde" />
          <path d={stern(8, 40, 30.6)} className="cuz-tiefe" />
        </g>
      </defs>
    </svg>
  );
}

/** Ein Stern für sich, z. B. vor einer vollendeten Hatim */
export function Perle({ className }: { className?: string }) {
  return (
    <svg viewBox="-50 -50 100 100" aria-hidden="true" className={klassen('cuz-perlmutt', className)}>
      <Facetten />
    </svg>
  );
}
