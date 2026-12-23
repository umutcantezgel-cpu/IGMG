import '@/app/gestaltung/vorstand.css';
import type { CSSProperties, ReactNode } from 'react';
import { stern } from '@/lib/ornament/stern';
import type { AmtszeitenLinie } from './amtszeiten';
import { AUSSEN, feld, INNEN, LUECKE, rund } from './ring';

/** Name der Rollzeitachse einer Amtszeit; dieselbe trägt ihre Zeile (`vorstand.css`) */
export const achse = (i: number) => ({ '--amt': `--amt-${i}` }) as CSSProperties;

/** Mitte eines Felds in Grad, 0 = oben */
const mitte = (anteil: number) => (LUECKE / 2 + anteil * (1 - LUECKE)) * 360;

function Zahl({ von, anteil, className }: { von: number; anteil: number; className: string }) {
  const grad = mitte(anteil) - 90;
  const links = grad > 90;
  return (
    <text
      x={links ? -AUSSEN + 12 : AUSSEN - 12}
      transform={`translate(250 250) rotate(${rund(links ? grad - 180 : grad)})`}
      textAnchor={links ? 'start' : 'end'}
      dominantBaseline="central"
      className={`zeit text-[1.375rem] font-bold ${className}`}
    >
      {von}
    </text>
  );
}

/**
 * Jahresrad (ADR 0055, „Flüssig“): steht neben der Liste der Vorsitzenden und geht beim Lesen mit. Das Feld der Amtszeit in der
 * Fenstermitte tritt golden hervor, in der Mitte stehen ihre Jahre, und der Stern wandert durch genau diese Jahre: Er dreht je
 * Amtszeit um deren Winkel, deshalb liegen die Drehungen ineinander. Alles hängt an der Rollzeitachse der Zeilen, ohne Skript.
 * Ohne Rollzeitachsen und bei reduzierter Bewegung steht das Rad auf der laufenden Amtszeit. Reines Bild (`aria-hidden`).
 */
export function Jahresrad({ linie, zeitraeume }: { linie: AmtszeitenLinie; zeitraeume: readonly string[] }) {
  const spanne = linie.ende - linie.start;
  const letzte = linie.abschnitte.length - 1;
  const zahlLage = (anfang: number) => anfang + 0.45 / spanne;
  const zeiger = linie.abschnitte.reduceRight<ReactNode>(
    (innen, a, i) => {
      const bis = i === letzte ? a.anfang + a.laenge : linie.abschnitte[i + 1].anfang;
      return (
        <div
          className="amtsrad-zeiger"
          style={{ ...achse(i), '--dreh': `${rund((bis - a.anfang) * (1 - LUECKE) * 360)}deg` } as CSSProperties}
        >
          {innen}
        </div>
      );
    },
    <svg viewBox="0 0 500 500" className="block size-full">
      <g transform={`translate(250 ${250 - INNEN + 20})`}>
        <path d={stern(8, 17, 12.4)} className="fill-gold" />
        <circle r={4.5} className="fill-gruen-950" />
      </g>
    </svg>,
  );
  return (
    <div aria-hidden="true" className="amtsrad" data-amtsrad="">
      <svg viewBox="0 0 500 500" className="block size-full overflow-visible">
        <circle cx={250} cy={250} r={INNEN - 20} className="fill-none stroke-gold" strokeWidth={1.5} />
        {linie.abschnitte.map((a) => (
          <g key={a.von} data-amtsfeld="">
            <path d={feld(a.anfang, a.anfang + a.laenge)} className={a.aktuell ? 'fill-koralle' : 'fill-zypresse'} />
            <Zahl von={a.von} anteil={zahlLage(a.anfang)} className="fill-weiss" />
          </g>
        ))}
      </svg>
      {linie.abschnitte.map((a, i) => (
        <svg
          key={a.von}
          viewBox="0 0 500 500"
          className="amtsrad-feld"
          data-rand={i === 0 ? 'anfang' : i === letzte ? 'ende' : undefined}
          style={achse(i)}
        >
          <path d={feld(a.anfang, a.anfang + a.laenge)} className="fill-gold" />
          <Zahl von={a.von} anteil={zahlLage(a.anfang)} className="fill-gruen-950" />
        </svg>
      ))}
      <div className="absolute inset-0" style={{ rotate: `${(LUECKE / 2) * 360}deg` }}>
        {zeiger}
      </div>
      <div className="amtsrad-mitte">
        {zeitraeume.map((z, i) => (
          <p
            key={z}
            className="amtsrad-jahre zeit text-display-2 leading-none! font-bold text-balance"
            data-rand={i === 0 ? 'anfang' : i === letzte ? 'ende' : undefined}
            style={achse(i)}
          >
            {z.replace(' –', '\u00a0–')}
          </p>
        ))}
      </div>
    </div>
  );
}
