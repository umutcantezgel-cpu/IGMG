import type { Plattenstand } from './optionsstil';

/**
 * Stern im eigenen Feld einer Antwortplatte: vor dem Prüfen die Ziffer (Tastenkürzel), danach das Zeichen – Haken für die
 * richtige, ein Strich für die eigene falsche Antwort. So trägt nie die Farbe allein (KERN 4.0 §8). Rein dekorativ: Der
 * Text steht im Rückmeldeblatt und in der Live-Region.
 */
export function Plattenstern({ ziffer, stand }: { ziffer: string; stand: Plattenstand }) {
  return (
    <span aria-hidden className="plattenfeld">
      <span className="plattenstern font-display text-18 font-bold sternform">
        {stand === 'richtig' || stand === 'daneben' ? (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round">
            <path d={stand === 'richtig' ? 'M6 12.5l4 4L18 8' : 'M7 12h10'} />
          </svg>
        ) : (
          ziffer
        )}
      </span>
    </span>
  );
}
