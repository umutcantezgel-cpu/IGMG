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
    <div aria-hidden className={`fliesenwand glasur-feld-2 ${breit ? 'fliesenwand-breit' : ''}`}>
      {Array.from({ length: breit ? 24 : 9 }, (_, i) => (
        <span key={i} className={`fliese ${i !== luecke && lage !== 'offen' ? 'fliese-gesetzt' : ''}`}>
          {i === luecke ? <span className="fliese fliese-gesetzt lose-fliese" /> : null}
        </span>
      ))}
    </div>
  );
}

/** Der eine nächste Schritt eines leeren Zustands */
export const LEERWEG =
  'inline-flex min-h-14 druck items-center rounded-pill bg-gold px-8 text-20 font-bold text-tinte no-underline outline-weiss hover:bg-weiss hover:text-tinte';

/**
 * Leerer Zustand einer Seite: ein großer Satz im dunklen Vorhof (`.vorhof`), darunter genau ein nächster Schritt in Gold und,
 * wo es sie gibt, leise weitere Wege (`neben`); daneben das Bild (`bild`, sonst die Wand). `children`: was schon feststeht.
 */
export function Leerfeld({
  lage,
  text,
  weg,
  knopf,
  neben,
  bild,
  children,
}: {
  lage: Lage;
  text: string;
  weg?: { adresse: string; text: ReactNode };
  /** statt des Wegs: ein Knopf, der hier auf der Seite etwas tut */
  knopf?: ReactNode;
  neben?: readonly { adresse: string; text: ReactNode }[];
  bild?: ReactNode;
  children?: ReactNode;
}): ReactNode {
  return (
    <div className="vorhof leerfeld">
      <div className="leerfeld-satz">
        <p className="font-display text-display-2 leading-tight font-bold text-balance">{text}</p>
        {children}
        <div className="leerfeld-wege">
          {knopf}
          {weg ? (
            <a href={weg.adresse} className={LEERWEG}>
              {weg.text}
            </a>
          ) : null}
          {neben?.map((n) => (
            <a
              key={n.adresse}
              href={n.adresse}
              className="inline-flex min-h-12 items-center text-18 text-weiss underline decoration-gold decoration-2 underline-offset-6 outline-weiss hover:text-gold"
            >
              {n.text}
            </a>
          ))}
        </div>
      </div>
      {bild ?? <Fliesenwand lage={lage} />}
    </div>
  );
}
