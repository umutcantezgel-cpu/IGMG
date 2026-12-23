import { stern } from '@/lib/ornament/stern';

/**
 * Anteil als Fliesenwand (ADR 0055): je Stern eine Zweigstelle, unsere Region in Koralle. Zwei Zuschnitte derselben Zahl, quer für
 * breite, quadratisch für schmale Fenster. Dekorativ; beide Zahlen stehen als Text daneben.
 */
export function Sternfeld({ gesamt, davon }: { gesamt: number; davon: number }) {
  return (
    <>
      <Feld id="sternfeld-breit" gesamt={gesamt} davon={davon} reihen={20} className="hidden md:block" />
      <Feld id="sternfeld-schmal" gesamt={gesamt} davon={davon} reihen={Math.round(Math.sqrt(gesamt))} className="md:hidden" />
    </>
  );
}

function Feld({ id, gesamt, davon, reihen, className }: { id: string; gesamt: number; davon: number; reihen: number; className: string }) {
  const M = 10;
  const spalten = Math.ceil(gesamt / reihen);
  const flaeche = (anzahl: number, farbe: string) => {
    const ganz = Math.floor(anzahl / reihen);
    const rest = anzahl % reihen;
    return (
      <>
        <rect width={ganz * M} height={reihen * M} fill={`url(#${id}-${farbe})`} />
        {rest ? <rect x={ganz * M} width={M} height={rest * M} fill={`url(#${id}-${farbe})`} /> : null}
      </>
    );
  };
  return (
    <svg aria-hidden="true" viewBox={`0 0 ${spalten * M} ${reihen * M}`} className={`h-auto w-full ${className}`}>
      <defs>
        {(['gold', 'koralle'] as const).map((farbe) => (
          <pattern key={farbe} id={`${id}-${farbe}`} width={M} height={M} patternUnits="userSpaceOnUse">
            {farbe === 'koralle' ? <rect width={M} height={M} className="fill-papier" /> : null}
            <path
              d={stern(8, farbe === 'gold' ? 4.3 : 4.9, farbe === 'gold' ? 3.1 : 3.7)}
              transform={`translate(${M / 2} ${M / 2})`}
              className={farbe === 'gold' ? 'fill-gold' : 'fill-koralle'}
            />
          </pattern>
        ))}
      </defs>
      {flaeche(gesamt, 'gold')}
      <g className="fill-gruen-950">
        <rect width={Math.floor(davon / reihen) * M} height={reihen * M} />
        <rect x={Math.floor(davon / reihen) * M} width={M} height={(davon % reihen) * M} />
      </g>
      {flaeche(davon, 'koralle')}
    </svg>
  );
}
