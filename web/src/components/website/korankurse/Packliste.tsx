import '@/app/gestaltung/formular.css';
import type { ReactNode } from 'react';
import { stern } from '@/lib/ornament/stern';

/** Dinge aus der festen Packliste (`korankurse.mit1` … `mit4`), flach hingelegt; Zeichenfläche 200 × 200, Schatten nach der Sonne */
const DINGE: ReactNode[] = [
  // Koran: grüner Einband mit goldenem Stern und Klappe
  <g key="buch" transform="rotate(-6 100 100)">
    <rect x="38" y="24" width="124" height="156" rx="8" className="packliste-schatten fill-tinte/30" />
    <rect x="44" y="26" width="118" height="150" rx="5" className="fill-(--tag-papier)" />
    <rect x="36" y="20" width="120" height="152" rx="8" className="fill-gruen-700" />
    <rect x="50" y="34" width="92" height="124" rx="4" fill="none" strokeWidth="4" className="stroke-gold" />
    <path d={stern(8, 34, 25)} transform="translate(96 96)" className="fill-gold" />
    <path d={stern(8, 18, 13)} transform="translate(96 96)" className="fill-gruen-700" />
    <path d="M36 28V164" strokeWidth="8" className="stroke-gruen-950" />
  </g>,
  // Notizbuch mit Stift
  <g key="heft" transform="rotate(5 100 100)">
    <rect x="34" y="30" width="112" height="146" rx="8" className="packliste-schatten fill-tinte/30" />
    <rect x="32" y="24" width="112" height="146" rx="8" className="fill-gruen-950" />
    <rect x="54" y="44" width="72" height="38" rx="4" className="fill-(--tag-papier)" />
    <path d="M64 57H116M64 69H100" strokeWidth="4" strokeLinecap="round" className="stroke-gruen-950" />
    {Array.from({ length: 9 }, (_, i) => (
      <path key={i} d={`M24 ${38 + i * 15}H42`} strokeWidth="5" strokeLinecap="round" className="stroke-papier" />
    ))}
    <g transform="translate(164 98) rotate(12)">
      <path d="M-9-72H9V54L0 78L-9 54Z" className="packliste-schatten fill-tinte/30" />
      <path d="M-9-62H9V54H-9Z" className="fill-koralle" />
      <path d="M-9-76H9V-62H-9Z" className="fill-minze" />
      <path d="M-9 54H9L0 78Z" className="fill-(--tag-papier)" />
      <path d="M-3.4 69H3.4L0 78Z" className="fill-tinte" />
    </g>
  </g>,
  // Pullover, zusammengelegt
  <g key="pulli">
    <path d="M62 40L30 62L20 146L48 152L54 104V172H146V104L152 152L180 146L170 62L138 40Z" className="packliste-schatten fill-tinte/30" />
    <path
      d="M62 36L30 58L20 142L48 148L54 100V168H146V100L152 148L180 142L170 58L138 36C130 54 70 54 62 36Z"
      strokeLinejoin="round"
      className="fill-salbei"
    />
    <path d="M62 36C70 54 130 54 138 36L128 30C120 42 80 42 72 30Z" className="fill-minze" />
    <path d="M54 158H146V170H54ZM19 134L49 140L48 150L18 144ZM181 134L151 140L152 150L182 144Z" className="fill-minze" />
    <path d="M58 96L69 85L80 96L91 85L102 96L113 85L124 96L135 85L142 92" fill="none" strokeWidth="5" className="stroke-papier" />
    <path d="M58 112L69 101L80 112L91 101L102 112L113 101L124 112L135 101L142 108" fill="none" strokeWidth="5" className="stroke-gold" />
  </g>,
  // Wasserflasche
  <g key="flasche" transform="rotate(8 100 100)">
    <path
      d="M78 26H122V52C140 60 144 72 144 88V170C144 180 138 186 128 186H72C62 186 56 180 56 170V88C56 72 60 60 78 52Z"
      className="packliste-schatten fill-tinte/30"
    />
    <path
      d="M80 44H120V54C136 62 142 72 142 88V168C142 178 136 184 126 184H74C64 184 58 178 58 168V88C58 72 64 62 80 54Z"
      className="fill-weiss"
    />
    <path
      d="M58 104C76 96 92 112 112 104C124 99 134 100 142 104V168C142 178 136 184 126 184H74C64 184 58 178 58 168Z"
      className="fill-minze"
    />
    <rect x="76" y="18" width="48" height="28" rx="6" className="fill-koralle" />
    <path d="M86 20V44M96 20V44M106 20V44M116 20V44" strokeWidth="2.5" className="stroke-weiss/60" />
    <path d="M70 92V160" strokeWidth="7" strokeLinecap="round" className="stroke-weiss" />
  </g>,
];

/** „Was Sie mitbringen sollten“ als Dinge, die bereitliegen – die Texte stehen darunter. */
export function Packliste({ eintraege }: { eintraege: string[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-5 gap-y-4 md:grid-cols-4 md:gap-x-10 md:gap-y-10">
      {eintraege.map((eintrag, i) => (
        <li key={eintrag} className="packliste-ding group flex flex-col gap-1.5 md:gap-4">
          <svg
            aria-hidden="true"
            data-taglicht=""
            viewBox="0 0 200 200"
            className="h-auto w-24 overflow-visible motion-safe:transition-transform motion-safe:duration-(--dauer-geste) motion-safe:group-hover:-translate-y-2 md:w-full md:max-w-64"
          >
            {DINGE[i]}
          </svg>
          <span className="min-w-0 font-display text-18 leading-tight font-bold text-pretty hyphens-auto md:text-20 lg:text-24 lg:hyphens-manual">
            {eintrag}
          </span>
        </li>
      ))}
    </ul>
  );
}
