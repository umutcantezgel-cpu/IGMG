import { stern } from '@/lib/ornament/stern';
import { klassen } from '@/lib/klassen';

const M = 300;
const rund = (n: number) => Math.round(n * 100) / 100;
/** Punkt auf dem Kreis: Winkel wie auf dem Kompass (0° = oben, im Uhrzeigersinn) */
const punkt = (grad: number, r: number) => {
  const b = (grad * Math.PI) / 180;
  return `${rund(M + r * Math.sin(b))} ${rund(M - r * Math.cos(b))}`;
};
/** Kreisausschnitt um eine Richtung, wie die Streifen eines Fächers */
const streifen = (grad: number, halb: number, innen: number, aussen: number) =>
  `M${punkt(grad - halb, innen)}L${punkt(grad - halb, aussen)}A${aussen} ${aussen} 0 0 1 ${punkt(grad + halb, aussen)}L${punkt(grad + halb, innen)}A${innen} ${innen} 0 0 0 ${punkt(grad - halb, innen)}Z`;

export type ScheibenStadt = { id: string; name: string; winkel: number; weit: boolean };

/** Name entlang des Radius, außen bündig; auf der linken Hälfte gedreht, damit er nie auf dem Kopf steht */
function Strahl({ name, winkel, r, klasse }: { name: string; winkel: number; r: number; klasse: string }) {
  const links = winkel > 180;
  return (
    <text
      x={links ? M - r : M + r}
      y={M}
      dy="0.35em"
      textAnchor={links ? 'start' : 'end'}
      transform={`rotate(${rund(links ? winkel + 90 : winkel - 90)} ${M} ${M})`}
      className={klasse}
    >
      {name}
    </text>
  );
}

/**
 * Scheibe der Kıblenümâ (ADR 0055): Auf einem Istanbuler Qibla-Kompass von 1808/09 (Khalili Collections, SCI 275) stehen die
 * Ortsnamen fächerförmig um die Mitte; ruht die Scheibe im Norden, zeigt der Streifen mit dem eigenen Ort nach Mekka. Hier
 * genauso, neu gezeichnet: Messinggehäuse, Gradkranz mit acht Himmelsrichtungen, jede Stadt an ihrer berechneten Richtung,
 * der eigene Ort als farbiger Streifen, an seinem Ende die Kaaba. Am Telefon steht nur jede zweite Stadt, dafür größer.
 * Fertig vom Server; der Kompass im Browser dreht nur die Ebene.
 */
export function QiblaScheibe({
  ort,
  winkel,
  staedte,
  himmel,
}: {
  ort: string;
  winkel: number;
  staedte: ScheibenStadt[];
  /** Acht Himmelsrichtungen ab Norden im Uhrzeigersinn */
  himmel: readonly string[];
}) {
  return (
    <svg viewBox="0 0 600 600" className="absolute inset-0 size-full font-display">
      <circle cx={M} cy={M} r="299" className="fill-gold-tief" />
      <circle cx={M} cy={M} r="295" className="fill-gold" />
      <circle cx={M} cy={M} r="285" className="fill-gruen-950" />
      <circle cx={M} cy={M} r="244" className="fill-gold" />
      <circle cx={M} cy={M} r="239" className="fill-lampe" />
      {/* Gradkranz: alle 5° ein Strich, alle 10° ein langer */}
      <path
        className="stroke-gold"
        strokeWidth="2"
        d={Array.from({ length: 72 }, (_, i) => `M${punkt(i * 5, 284)}L${punkt(i * 5, i % 2 ? 278 : 273)}`).join('')}
      />
      {/* Die Richtung, die unter der Kaaba läge, bleibt weg (Wetzlar: Südost) */}
      {himmel.map((name, i) =>
        Math.abs(i * 45 - winkel) < 12 ? null : (
          <text
            key={name}
            x={M}
            y={M - 252}
            textAnchor="middle"
            transform={`rotate(${i * 45} ${M} ${M})`}
            fontSize={i % 2 ? 17 : 27}
            fontWeight="700"
            className={i % 2 ? 'fill-gold' : 'fill-weiss'}
          >
            {name}
          </text>
        ),
      )}
      {staedte.map((s) => (
        <g key={s.id} className={klassen(!s.weit && 'max-md:hidden')}>
          <path d={streifen(s.winkel, 3.4, 98, 239)} className="fill-weiss" />
          <circle cx={punkt(s.winkel, 231).split(' ')[0]} cy={punkt(s.winkel, 231).split(' ')[1]} r="4" className="fill-koralle" />
          <Strahl name={s.name} winkel={s.winkel} r={221} klasse="fill-tinte text-[27px] font-medium md:text-[18.5px]" />
        </g>
      ))}
      <path d={streifen(winkel, 4.8, 90, 285)} className="fill-kobalt" />
      <Strahl name={ort} winkel={winkel} r={236} klasse="fill-weiss text-[31px] font-bold md:text-[24px]" />
      {/* Kaaba am Ende des Streifens: schwarzer Bau mit goldenem Band, in Ruhelage aufrecht */}
      <g transform={`rotate(${rund(winkel)} ${M} ${M})`}>
        <circle cx={M} cy="32" r="29" className="fill-weiss" />
        <g transform={`rotate(${rund(-winkel)} ${M} 32)`}>
          <path d={`M${M - 17} 15h34v34h-34z`} className="fill-tinte" />
          <path d={`M${M - 17} 22h34v5h-34z`} className="fill-gold" />
        </g>
      </g>
      <circle cx={M} cy={M} r="100" className="fill-gold" />
      <circle cx={M} cy={M} r="95" className="fill-weiss" />
      <path d={stern(8, 92, 92 * 0.7654)} transform={`translate(${M} ${M})`} className="fill-gruen-950" />
    </svg>
  );
}
