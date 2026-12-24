import { intlSprache } from '@/lib/lernapp/format';
import type { Oberflaeche } from '@/lib/lernapp/kurse';
import { AMPEL, FLAMME, HAENGT, KETTEN, kurzerTag } from './ampel';

/** Montag bis Sonntag (der 5.1.1970 war ein Montag) */
const WOCHE = Array.from({ length: 7 }, (_, i) => new Date(Date.UTC(1970, 0, 5 + i)));

/**
 * Leerer Fortschritt (ADR 0055): die sieben Ampeln der Woche, noch ohne Licht – dieselben, die das Wochenband (`Serie`) nach
 * der ersten Lektion anzündet. Schmuck vom Server; die Aussage steht als Text darunter (`FortschrittInsel`).
 */
export function LeereWoche({ ui }: { ui: Oberflaeche }) {
  const tagName = new Intl.DateTimeFormat(intlSprache(ui, 'westlich'), { weekday: 'short', timeZone: 'UTC' });
  return (
    <div aria-hidden className="grid grid-cols-7 border-t-4 border-gold px-2 md:px-8">
      {WOCHE.map((tag, i) => (
        <div key={i} className="flex flex-col items-center gap-2 text-16 text-gruen-100 md:gap-4 md:text-20">
          <span className="leere-woche-schnur" style={{ '--haengt': HAENGT[i] } as React.CSSProperties} />
          <svg viewBox="3 0 34 62" strokeWidth={1} strokeLinejoin="round" className="-mt-2 w-full max-w-28 overflow-visible md:-mt-4">
            <path d={KETTEN} fill="none" className="stroke-gold" strokeWidth={0.7} />
            <path d={AMPEL} className="fill-weiss/6 stroke-gruen-100" />
            <path d={FLAMME} fill="none" className="stroke-gold" strokeWidth={0.7} />
          </svg>
          {kurzerTag(tagName.format(tag))}
        </div>
      ))}
    </div>
  );
}
