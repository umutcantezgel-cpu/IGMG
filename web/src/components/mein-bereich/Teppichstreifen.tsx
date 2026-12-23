import type { CSSProperties } from 'react';

/**
 * Fortschritt als Teppichstreifen: Für jede Stufe ein Feld. Geschaffte Felder sind gewebt, das laufende ist halb fertig, davor
 * liegen noch die blanken Kettfäden. Schmuck neben dem Satz „Stufe 3 von 8“, deshalb ohne eigenen Namen.
 */
export function Teppichstreifen({ gesamt, fertig }: { gesamt: number; fertig: number }) {
  return (
    <span aria-hidden className="teppichstreifen" style={{ '--felder': gesamt } as CSSProperties}>
      {Array.from({ length: gesamt }, (_, i) => (
        <span key={i} data-feld={i < fertig ? 'gewebt' : i === fertig ? 'laufend' : 'kette'} />
      ))}
    </span>
  );
}
