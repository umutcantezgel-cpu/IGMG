import '@/app/gestaltung/brunnen.css';
import type { ReactNode } from 'react';
import { stern } from '@/lib/ornament/geometrie';

/** Rippen der Schale: Schattenseiten zwischen Rand und Fuß, von links nach rechts */
const RIPPEN = Array.from({ length: 9 }, (_, i) => {
  const linie = (k: number) => {
    const w = ((k / 9) * 2 - 1) * (Math.PI / 2);
    const s = Math.sin(w);
    const n = (z: number) => z.toFixed(1);
    return { oben: `${n(56 + 51 * s)} ${n(18 + 9 * Math.cos(w))}`, bauch: `${n(56 + 47 * s)} 46`, fuss: `${n(56 + 9 * s)} 61` };
  };
  const [a, b] = [linie(i + 0.5), linie(i + 1)];
  return `M${a.oben}Q${a.bauch} ${a.fuss}L${b.fuss}Q${b.bauch} ${b.oben}Z`;
});

/** Muster für Relief und Wasser, einmal je Seite; Maße in Pixeln, damit sie in jeder Höhe gleich groß bleiben */
function Muster() {
  return (
    <svg aria-hidden className="absolute size-0">
      <defs>
        <linearGradient id="brunnen-schuppe" x1="0" y1="0" x2="0" y2="1">
          <stop offset=".35" className="brunnen-tief" />
          <stop offset="1" className="brunnen-hoch" />
        </linearGradient>
        {/* Schuppen wie Dachziegel: Die obere Reihe liegt über der unteren, deshalb von unten nach oben gezeichnet */}
        <pattern id="brunnen-relief" width="24" height="24" patternUnits="userSpaceOnUse">
          {[24, 12, 0].map((y) =>
            (y === 12 ? [-12, 12] : [0]).map((x) => (
              <path
                key={`${x} ${y}`}
                d={`M${x} ${y - 12}V${y}A12 12 0 0 0 ${x + 24} ${y}V${y - 12}Z`}
                fill="url(#brunnen-schuppe)"
                className="brunnen-kante"
              />
            )),
          )}
        </pattern>
        <pattern id="brunnen-linien" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M0 0A12 12 0 0 0 24 0M-12 12A12 12 0 0 0 12 12M12 12A12 12 0 0 0 36 12" fill="none" className="brunnen-kante" />
        </pattern>
        {/* Fäden im Wasser: ziehen von Schuppe zu Schuppe */}
        <pattern id="brunnen-faeden" width="48" height="96" patternUnits="userSpaceOnUse">
          <path d="M11 0C11 16 4 32 4 48S11 80 11 96" fill="none" strokeWidth="1.5" className="stroke-weiss" />
          <path d="M20 0C20 18 28 30 28 48S20 78 20 96" fill="none" strokeWidth="3" className="stroke-weiss" />
          <path d="M42 0C42 16 36 32 36 48S42 80 42 96" fill="none" strokeWidth="1.5" className="stroke-weiss" />
          <path
            d="M13 20C12 30 10 36 10 46M33 58C32 66 29 72 28 82M45 8C45 16 42 22 41 30"
            fill="none"
            strokeWidth="2.5"
            strokeLinecap="round"
            className="stroke-weiss"
          />
        </pattern>
      </defs>
    </svg>
  );
}

/** Schlussstein mit Gesims und Sternrosette; aus ihrer Mitte tritt das Wasser */
function Kopfstein() {
  return (
    <svg viewBox="0 0 112 72" className="brunnen-kopf">
      <path d="M12 14H100V72H12Z" className="brunnen-stein" />
      <path d="M92 14H100V72H92Z" className="brunnen-rippe" />
      <path d="M12 14H100V23H12Z" className="brunnen-schatten" />
      {/* Zahnschnitt unter dem Gesims */}
      <path d={Array.from({ length: 8 }, (_, i) => `M${13 + i * 11} 14V20a4.5 4.5 0 0 0 9 0V14Z`).join('')} className="brunnen-licht" />
      <path d="M3 7H109L102 14H10Z" className="brunnen-rand" />
      <path d="M0 0H112V7H0Z" className="brunnen-licht" />
      {/* Rosette: das Licht kommt von links oben */}
      <path d={stern(8, 21, 15)} transform="translate(57.6 49.6)" className="brunnen-schatten" />
      <path d={stern(8, 21, 15)} transform="translate(56 48)" className="brunnen-licht" />
      <path d={stern(8, 15.5, 11)} transform="translate(56 48)" className="brunnen-rand" />
      <circle cx="56" cy="48" r="9" className="fill-gold" />
      <circle cx="56" cy="48" r="5.5" className="fill-gold-tief" />
    </svg>
  );
}

/** Geriefte Schale aus Stein; Spiegel und Ring liegen als eigene Flächen darüber, damit nur sie sich bewegen */
function Schale() {
  return (
    <div className="brunnen-schale">
      <svg viewBox="0 0 112 68" className="block w-full overflow-visible">
        <path d="M8 24C12 52 38 68 58 68C80 68 104 50 110 22Z" className="brunnen-wurf" />
        <path d="M4 14C6 44 34 61 56 61C78 61 106 44 108 14Z" className="brunnen-stein" />
        {RIPPEN.map((d) => (
          <path key={d} d={d} className="brunnen-rippe" />
        ))}
        <path d="M46 60H66L62 66H50Z" className="brunnen-licht" />
        <path d="M1 11V16A55 10 0 0 0 111 16V11Z" className="brunnen-rand" />
        <ellipse cx="56" cy="11" rx="55" ry="10" className="brunnen-licht" />
        <ellipse cx="56" cy="11.5" rx="48" ry="7.2" className="brunnen-innen" />
      </svg>
      <span className="brunnen-spiegel" />
      <span className="brunnen-ring" />
    </div>
  );
}

function Wasser() {
  return (
    <span className="brunnen-wasser">
      <svg className="absolute inset-0 size-full">
        <rect width="100%" height="100%" fill="url(#brunnen-faeden)" />
      </svg>
      <svg viewBox="0 0 48 14" preserveAspectRatio="none" className="brunnen-schaum">
        <path d="M0-1H48V4C46 12 40 12 38 5C36 15 28 16 25 6C22 14 14 15 12 5C9 11 2 11 0 3Z" />
      </svg>
    </span>
  );
}

/**
 * Brunnenwand am Ende der Startseite (Welle 17): Neben jedem Eintrag hängt eine Schale, dazwischen läuft das Wasser über ein
 * Schuppenrelief. Beim Rollen läuft es ein, füllt die Schale und fließt über deren Rand weiter; es endet in der letzten.
 * Reiner Schmuck, nur CSS (`gestaltung/brunnen.css`); ohne Rollzeitleiste und bei reduzierter Bewegung ist alles gefüllt.
 */
export function Brunnen({ titel, eintraege }: { titel: ReactNode; eintraege: { schluessel: string; inhalt: ReactNode }[] }) {
  return (
    <div className="brunnen">
      <Muster />
      {titel}
      <ul className="brunnen-lauf">
        {eintraege.map(({ schluessel, inhalt }, i) => (
          <li key={schluessel} className="brunnen-stueck">
            <div aria-hidden className="brunnen-saeule">
              {i === 0 ? <Kopfstein /> : null}
              <span className="brunnen-ueber">
                <Wasser />
              </span>
              <div className="brunnen-rinne">
                <svg className="absolute inset-0 size-full">
                  <rect width="100%" height="100%" fill="url(#brunnen-relief)" />
                </svg>
                <span className="brunnen-strom">
                  <Wasser />
                </span>
                <svg className="brunnen-glanz">
                  <rect width="100%" height="100%" fill="url(#brunnen-linien)" />
                </svg>
              </div>
              <Schale />
            </div>
            {inhalt}
          </li>
        ))}
      </ul>
    </div>
  );
}
