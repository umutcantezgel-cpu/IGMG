import { BookOpenCheck, Target } from 'lucide-react';

/** Garnspulen am Kettbaum: x, Fadenlänge und Farbe – jede webt an demselben Stück */
const SPULEN = [
  [52, 46, 'fill-gold'],
  [106, 74, 'fill-minze'],
  [160, 38, 'fill-weiss'],
  [214, 66, 'fill-gold'],
  [268, 50, 'fill-minze'],
] as const;

const KETTE = Array.from({ length: 35 }, (_, i) => `M${7 + i * 9} 10V176`).join('');

/**
 * Was auf „Gruppe“ einmal steht, solange noch nichts geladen ist (ADR 0055): die Aufgaben der Lehrkraft als vorgezeichnete
 * Sterne und das gemeinsame Wochenziel als bespannter Webstuhl mit den Spulen aller, die mitweben. Zahlen und Namen stehen
 * hier keine. Vom Server, ohne eigenes Programm.
 */
export function Gruppenbild({ aufgaben, ziel }: { aufgaben: string; ziel: string }) {
  return (
    <ul className="gruppenbild">
      <li>
        <span className="gruppenbild-name">
          <BookOpenCheck aria-hidden className="size-6 shrink-0 text-gold" />
          {aufgaben}
        </span>
        <span aria-hidden className="gruppenbild-sterne">
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i} className="sternform" />
          ))}
        </span>
      </li>
      <li>
        <span className="gruppenbild-name">
          <Target aria-hidden className="size-6 shrink-0 text-gold" />
          {ziel}
        </span>
        <svg aria-hidden viewBox="0 0 320 196" className="w-full overflow-visible">
          <path d={KETTE} className="stroke-weiss/35" strokeWidth={1} />
          {/* der Anfang des Stücks: eine Kelimkante, mehr ist noch nicht gewebt */}
          <path d="M3 150h314v26H3z" className="fill-salbei" />
          <path d={Array.from({ length: 10 }, (_, i) => `M${3 + i * 31.4} 176l15.7-26 15.7 26z`).join('')} className="fill-gold" />
          <path d="M3 144h314v6H3zM3 176h314v6H3z" className="fill-weiss" />
          <path d="M0 4h320v7H0zM0 185h320v7H0z" className="fill-minze" />
          {SPULEN.map(([x, lang, farbe]) => (
            <g key={x}>
              <path d={`M${x} 10V${lang + 4}`} className={farbe.replace('fill', 'stroke')} strokeWidth={2.5} />
              <path d={`M${x - 13} ${lang}h26v6h-26zM${x - 13} ${lang + 42}h26v6h-26z`} className="fill-gruen-100" />
              <path d={`M${x - 9} ${lang + 6}h18c3 12 3 24 0 36h-18c-3-12-3-24 0-36z`} className={farbe} />
              <path
                d={`M${x - 11} ${lang + 15}l22 5M${x - 11} ${lang + 23}l22 5M${x - 11} ${lang + 31}l22 5`}
                className="stroke-gruen-950/35"
                strokeWidth={1.5}
              />
            </g>
          ))}
        </svg>
      </li>
    </ul>
  );
}
