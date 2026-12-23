import '@/app/gestaltung/platz.css';
import { AMPELPFAD, KNOTEN, LICHT, SPALTEN, webpfade, ZEILEN } from '@/lib/ornament/weben';
import { cn } from '@/lib/utils';

const B = SPALTEN * KNOTEN;
const H = ZEILEN * KNOTEN;
/** Kettfäden: alle zwei Knoten einer */
const KETTE = Array.from({ length: SPALTEN / 2 }, (_, i) => `M${(i * 2 + 1) * KNOTEN} -6V${H + 22}`).join('');
const FRANSEN = Array.from({ length: SPALTEN / 2 }, (_, i) => `M${(i * 2 + 1) * KNOTEN} ${H}v22`).join('');

/**
 * „Ihr Platz“ auf dem Webstuhl (ADR 0055): dieselbe Nische wie im Reihenteppich darüber, neben dem Formular. Jede Angabe webt ein Stück
 * weiter, von unten nach oben, das Schiffchen läuft dabei auf die andere Seite. Mit dem Absenden ist der Teppich fertig, der Webstuhl
 * tritt zurück und die Ampel brennt. Reiner Schmuck; den Stand sagt der Schritt-Anzeiger.
 *
 * Ohne eigenes JavaScript: `gestaltung/platz.css` rechnet aus `--schritt` und den Feldmarken in `gestaltung/formular.css`, wie viel gewebt
 * ist. `fertig` webt den ganzen Teppich einmal durch (Rückmeldung am Telefon, wo der Webstuhl nicht steht).
 */
export function Platzteppich({ fertig = false, className }: { fertig?: boolean; className?: string }) {
  const id = fertig ? 'platz-fertig' : 'platz-webt';
  return (
    <svg
      aria-hidden="true"
      viewBox={fertig ? `-4 -4 ${B + 8} ${H + 30}` : `-24 -44 ${B + 48} ${H + 84}`}
      data-mosaik={fertig ? 'fertig' : 'waechst'}
      className={cn('platzteppich block h-auto w-full overflow-visible', className)}
    >
      <defs>
        <g id={`${id}-halb`}>
          {webpfade().map(({ farbe, d }) => (
            <path key={farbe} d={d} style={{ fill: `var(--color-${farbe})` }} />
          ))}
        </g>
        <pattern id={`${id}-schuss`} width={KNOTEN} height={KNOTEN / 2} patternUnits="userSpaceOnUse">
          <path d={`M0 ${KNOTEN / 2 - 0.5}H${KNOTEN}`} className="stroke-tinte" strokeOpacity={0.16} />
        </pattern>
      </defs>
      <g className="platz-webstuhl">
        <path d={KETTE} className="fill-none stroke-gold" strokeWidth={1.75} />
        <path d={`M-24 -30h${B + 48}`} className="stroke-gruen-950" strokeWidth={14} strokeLinecap="round" />
        <path d={`M-14 -14h${B + 28}`} className="stroke-salbei" strokeWidth={5} strokeLinecap="round" />
        <path d={`M-24 ${H + 30}h${B + 48}`} className="stroke-gruen-950" strokeWidth={14} strokeLinecap="round" />
      </g>
      <path d={FRANSEN} className="fill-none stroke-gold" strokeWidth={3} strokeLinecap="round" />
      <g className="platz-gewebe">
        <use href={`#${id}-halb`} />
        <use href={`#${id}-halb`} transform={`translate(${B}) scale(-1 1)`} />
        <rect width={B} height={H} fill={`url(#${id}-schuss)`} />
      </g>
      <g className="platz-schein">
        {[10, 7].map((r) => (
          <circle key={r} cx={B / 2} cy={LICHT.y + LICHT.h / 2} r={r * KNOTEN} className="fill-gold" fillOpacity={0.35} />
        ))}
        <path d={AMPELPFAD} className="fill-koralle" />
        <rect x={LICHT.x} y={LICHT.y} width={LICHT.b} height={LICHT.h} className="fill-lampe" />
      </g>
      <g className="platz-kante">
        <path d={`M0 ${H}h${B}`} className="stroke-koralle" strokeWidth={2.5} />
        <g className="platz-schiffchen">
          <path d={`M4 ${H}q26 -11 52 0q-26 11 -52 0z`} className="fill-gruen-950" />
          <path d={`M18 ${H}h24`} className="stroke-gold" strokeWidth={5} strokeLinecap="round" />
        </g>
      </g>
    </svg>
  );
}
