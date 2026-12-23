import '@/app/gestaltung/verbinden.css';
import type { CSSProperties } from 'react';
import { type Buchstabe, formen } from '@/lib/elifbe/alphabet';
import { SCHRIFTLINIE } from './lage';

/**
 * Breiten der verbundenen Formen in em (gemessen am Buchstaben Be der arabischen Schrift). Der Zusammenschluss selbst kommt
 * aus dem Textfluss; die Maße sagen nur, wo die Wege beginnen und die Linien enden.
 */
const BREITE = { anfang: 0.19, mitte: 0.244, ende: 0.883 } as const;
const GANZ = BREITE.anfang + BREITE.mitte + BREITE.ende;
/** Mitte der drei Spalten (einzelne Buchstaben oben, Beschriftung unten), von rechts nach links */
const SPALTE = 0.54;
/** Von der oberen Schriftlinie zur unteren und Größe der einzelnen Buchstaben */
const TIEFE = 0.74;
const KLEIN = 0.45;

const TEILE = (['anfang', 'mitte', 'ende'] as const).map((form, i) => {
  const rechts = (['anfang', 'mitte', 'ende'] as const).slice(0, i).reduce((s, f) => s + BREITE[f], 0);
  return { form, nr: i, spalte: SPALTE * (1 - i), mitte: GANZ / 2 - rechts - BREITE[form] / 2 };
});
const FARBE = ['text-weiss', 'text-gold', 'text-minze'] as const;
const LINIE = ['stroke-weiss', 'stroke-gold', 'stroke-minze'] as const;

/**
 * „Buchstaben geben sich die Hand“: dreimal derselbe Buchstabe, oben einzeln, darunter verbunden. Beim Hereinrollen wandern
 * drei Kopien von oben auf ihren Platz und werden zu Anfang, Mitte und Ende (`gestaltung/verbinden.css`, nur CSS). Die
 * Formen kommen aus `formen()`, nichts ist gezeichnet; ohne Bewegung steht das fertige Bild mit seinen Linien da.
 */
export function Verbinden({
  buchstabe,
  titel,
  satz,
  hinweis,
  namen,
}: {
  buchstabe: Buchstabe;
  titel: string;
  satz: string;
  hinweis: string;
  namen: Record<'anfang' | 'mitte' | 'ende', string>;
}) {
  const f = formen(buchstabe);
  const em = (n: number) => `${n.toFixed(3)}em`;
  return (
    <figure
      data-dunkel=""
      className="verbinden grid items-center gap-x-16 gap-y-10 bg-gruen-950 px-4 py-10 text-weiss md:px-12 md:py-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] print:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]"
    >
      <figcaption className="flex max-w-text flex-col gap-4">
        <h3 className="text-30 leading-tight font-bold text-balance md:text-48">{titel}</h3>
        <p className="text-20 leading-einleitung text-pretty">{satz}</p>
        <p className="text-18 text-gruen-100">{hinweis}</p>
      </figcaption>
      <div className="verbinden-rahmen" aria-hidden>
        <div className="verbinden-buehne" style={{ '--linie': SCHRIFTLINIE, '--tiefe': em(TIEFE), '--klein': KLEIN } as CSSProperties}>
          <svg viewBox="-800 -260 1600 1500" className="verbinden-faeden" fill="none">
            {TEILE.map(({ nr, spalte, mitte }) => (
              <g key={nr} className={LINIE[nr]} style={{ '--nr': nr } as CSSProperties}>
                <path d={`M${spalte * 1000} 175C${spalte * 1000} 310 ${mitte * 1000} 250 ${mitte * 1000} 410`} />
                <path d={`M${mitte * 1000} 1070C${mitte * 1000} 1150 ${spalte * 1000} 1090 ${spalte * 1000} 1180`} />
              </g>
            ))}
          </svg>
          <p lang="ar" dir="rtl" className="verbinden-einzeln">
            {TEILE.map(({ nr, spalte }) => (
              <span key={nr} className={FARBE[nr]} style={{ '--x': em(spalte) } as CSSProperties}>
                {f.isoliert}
              </span>
            ))}
          </p>
          <p lang="ar" dir="rtl" className="verbinden-wort">
            {TEILE.map(({ form, nr, spalte, mitte }) => (
              <span
                key={form}
                className={`verbinden-teil ${FARBE[nr]}`}
                style={{ '--nr': nr, '--weg': em(spalte - mitte) } as CSSProperties}
              >
                <span className="verbinden-form">{f[form]}</span>
                <span className="verbinden-kopie">{f.isoliert}</span>
              </span>
            ))}
          </p>
        </div>
        <p className="verbinden-namen">
          {TEILE.toReversed().map(({ form, nr }) => (
            <span key={form} className={FARBE[nr]} style={{ '--nr': nr } as CSSProperties}>
              {namen[form]}
            </span>
          ))}
        </p>
      </div>
    </figure>
  );
}
