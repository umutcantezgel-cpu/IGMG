import { kachel } from '@/lib/ornament/geometrie';
import { anhaenger, semse } from '@/lib/ornament/semse';
import { stern } from '@/lib/ornament/stern';

const NETZ = kachel('acht', 40, 67.5);
const STRAHLEN = Array.from({ length: 40 }, (_, i) => ((i + 0.5) / 40) * 2 * Math.PI);

/** Feine Strahlen (Tığ) rings um das Medaillon, abwechselnd lang und kurz, außen ein Punkt */
const TIG = STRAHLEN.map((w, i) => {
  const lang = i % 2 ? 9 : 15;
  const x = (r: number) => (120 + (88 + r) * Math.cos(w)).toFixed(1);
  const y = (r: number) => (150 + (112 + r) * Math.sin(w)).toFixed(1);
  return { d: `M${x(2)} ${y(2)}L${x(lang)} ${y(lang)}`, x: x(lang + 2.5), y: y(lang + 2.5), lang: i % 2 === 0 };
}).filter((_, i) => ![9, 10, 29, 30].includes(i));

/** Vergoldetes Titelmedaillon wie auf der ersten Seite osmanischer Handschriften: Şemse mit Salbek und feinen Strahlen. Nur Schmuck. */
export function Titelmedaillon({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 240 300" className={className}>
      <defs>
        <pattern id="titelmedaillon-netz" width={NETZ.breite} height={NETZ.hoehe} patternUnits="userSpaceOnUse">
          <path d={NETZ.linien} fill="none" stroke="var(--color-gold)" strokeWidth={1} strokeOpacity={0.55} />
        </pattern>
      </defs>
      <g className="text-gold-tief" stroke="currentColor" fill="currentColor">
        <path d={TIG.map((t) => t.d).join('')} fill="none" strokeWidth={0.9} />
        {TIG.map((t) => (t.lang ? <circle key={t.d} cx={t.x} cy={t.y} r={1.5} stroke="none" /> : null))}
      </g>
      <path d={anhaenger(120, 34, -1) + anhaenger(120, 266, 1)} className="fill-gold" />
      <path d={semse(120, 150, 86, 112)} className="fill-gold" />
      <path d={semse(120, 150, 80.5, 106)} className="fill-gruen-950" />
      <path d={semse(120, 150, 77, 102.5)} fill="url(#titelmedaillon-netz)" />
      <path d={semse(120, 150, 48, 64, 16)} className="fill-gold" />
      <path d={semse(120, 150, 43.5, 59, 16)} className="fill-gruen-800" />
      <path d={stern(8, 30, 23)} transform="translate(120 150)" className="fill-gold" />
      <path d={stern(8, 13, 10)} transform="translate(120 150)" className="fill-gruen-800" />
    </svg>
  );
}
