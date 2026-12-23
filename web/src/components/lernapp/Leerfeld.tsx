import type { ReactNode } from 'react';

/** Stand der Fliesen: alle liegen, eine liegt noch neben ihrer Lücke, oder erst die Vorzeichnung mit der ersten Fliese daneben */
type Lage = 'fertig' | 'lose' | 'offen';

/**
 * Wand aus Fliesen ohne Aufgabe (ADR 0055): dieselben Fliesen wie in den Stationen des Lernpfads, die lose neben ihrer Lücke
 * ist das Zeichen der Website für „hier fehlt etwas“. Schmuck, der Satz daneben sagt es.
 */
export function Fliesenwand({ lage, breit = false }: { lage: Lage; breit?: boolean }) {
  const luecke = lage === 'fertig' ? -1 : breit ? 13 : 4;
  return (
    <div aria-hidden className={`fliesenwand ${breit ? 'fliesenwand-breit' : ''} ${lage === 'lose' ? 'glasur-feld-2' : 'glasur-feld-0'}`}>
      {Array.from({ length: breit ? 24 : 9 }, (_, i) => (
        <span key={i} className={`fliese ${i !== luecke && lage !== 'offen' ? 'fliese-gesetzt' : ''}`}>
          {i === luecke ? <span className="fliese fliese-gesetzt lose-fliese" /> : null}
        </span>
      ))}
    </div>
  );
}

/** Leerer Zustand einer Übungsseite: ein großer Satz im dunklen Vorhof (`.vorhof`), der Weg zurück in Gold, daneben die Wand. */
export function Leerfeld({ lage, text, weg }: { lage: Lage; text: string; weg: { adresse: string; text: string } }): ReactNode {
  return (
    <div className="vorhof leerfeld">
      <div className="flex flex-col items-start gap-8">
        <p className="font-display text-display-2 leading-tight font-bold text-balance">{text}</p>
        <a
          href={weg.adresse}
          className="inline-flex min-h-14 druck items-center rounded-pill bg-gold px-8 text-20 font-bold text-tinte no-underline outline-weiss hover:bg-weiss hover:text-tinte"
        >
          {weg.text}
        </a>
      </div>
      <Fliesenwand lage={lage} />
    </div>
  );
}
