import '@/app/gestaltung/klassentafel.css';
import { MapPin } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { klassen } from '@/lib/klassen';

export type Tafeltermin = {
  id: string;
  /** „Heute“, „Morgen“ oder der Wochentag */
  tag: string;
  /** „26. Dezember“ */
  datum: string;
  /** „26“ für den Stern */
  ziffer: string;
  iso: string;
  zeit: string;
  ausgefallen: boolean;
};

/** Punkte zweier Quadrate im Kreis: achtzackiger Stern mit Zirkel und Lineal */
const quadrat = (start: number, r: number) =>
  [0, 1, 2, 3]
    .map((i) => ((start + i * 90) * Math.PI) / 180)
    .map((w) => `${(120 + r * Math.cos(w)).toFixed(1)} ${(120 + r * Math.sin(w)).toFixed(1)}`)
    .join('L');

/** Der Stern um den Tag: Kreis, Achsen und Zirkelbögen als dünne Hilfslinien, die beiden Quadrate golden */
function Kreidestern({ className }: { className?: string }) {
  const zug = (nr: number) => ({ pathLength: 1, style: { '--nr': nr } as CSSProperties });
  return (
    <svg viewBox="0 0 240 240" aria-hidden className={klassen('kreidestern', className)}>
      <circle className="kreidestern-hilfe" cx="120" cy="120" r="100" {...zug(0)} />
      <path className="kreidestern-hilfe" d="M4 120H236" {...zug(1)} />
      <path className="kreidestern-hilfe" d="M120 4V236" {...zug(1)} />
      <path className="kreidestern-hilfe" d="M38 38L202 202" {...zug(2)} />
      <path className="kreidestern-hilfe" d="M202 38L38 202" {...zug(2)} />
      <circle className="kreidestern-hilfe" cx="120" cy="120" r="70.700" {...zug(3)} />
      <path className="kreidestern-form" d={`M${quadrat(0, 100)}Z`} {...zug(5)} />
      <path className="kreidestern-form" d={`M${quadrat(45, 100)}Z`} {...zug(7)} />
    </svg>
  );
}

/**
 * Die Tafel einer Gruppe: Was als Nächstes dran ist, steht groß da; fällt davor eine Stunde aus, steht sie durchgestrichen
 * darüber. `sonst` nennt die üblichen Zeiten nur, wenn der nächste Unterricht davon abweicht.
 */
export function Klassentafel({
  titel,
  danachTitel,
  ausgefallen,
  wo,
  leer,
  sonst,
  ort,
  termine,
  children,
}: {
  titel: string;
  danachTitel: string;
  ausgefallen: string;
  wo: string;
  leer: string;
  sonst?: string;
  ort: string | null;
  termine: Tafeltermin[];
  children?: ReactNode;
}) {
  const nr = termine.findIndex((x) => !x.ausgefallen);
  const naechster = nr < 0 ? null : termine[nr];
  const davor = nr < 0 ? termine : termine.slice(0, nr);
  const danach = nr < 0 ? [] : termine.slice(nr + 1);
  return (
    <div className="klassentafel">
      <div className={klassen('klassentafel-flaechen', !danach.length && 'lg:grid-cols-1!')}>
        <section aria-labelledby="tafel-titel" id="termine" className="klassentafel-mitte flex scroll-mt-6 flex-col gap-5 p-5 md:p-8">
          <h2 id="tafel-titel" className="font-text text-18 font-bold text-minze">
            {titel}
          </h2>
          {davor.map((x) => (
            <p key={x.id} className="flex flex-wrap items-baseline gap-x-3 text-20">
              <span className="font-bold line-through decoration-2">
                {x.tag}, <time dateTime={x.iso}>{x.datum}</time>
              </span>
              <span className="font-bold text-gold">{ausgefallen}</span>
            </p>
          ))}
          {naechster ? (
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 md:gap-x-6 md:gap-y-1 gross:grid-cols-1">
              <p className="contents">
                <span className="col-span-full font-display text-48 leading-none font-bold hyphens-auto md:col-span-1 md:self-end md:text-display-1">
                  {naechster.tag}
                </span>
                <span className="flex flex-col gap-1 md:self-start">
                  <time dateTime={naechster.iso} className="text-24 font-bold md:text-30">
                    {naechster.datum}
                  </time>
                  <span className="text-24 font-bold whitespace-nowrap text-gold tabular-nums md:text-36">{naechster.zeit}</span>
                </span>
              </p>
              <div
                aria-hidden
                className="relative grid size-32 shrink-0 place-items-center md:col-start-2 md:row-span-2 md:row-start-1 md:size-60"
              >
                <Kreidestern className="absolute inset-0 size-full" />
                <span className="font-display text-36 leading-none font-bold tabular-nums md:text-display-1">{naechster.ziffer}</span>
              </div>
            </div>
          ) : davor.length ? null : (
            <p className="max-w-text text-24 font-bold">{leer}</p>
          )}
          {ort || sonst ? (
            <div className="flex flex-col gap-1 text-18 md:text-20">
              {ort ? (
                <p className="flex items-start gap-2">
                  <MapPin aria-hidden className="mt-1 size-5 shrink-0 text-minze" />
                  <span>
                    <span className="sr-only">{wo}: </span>
                    {ort}
                  </span>
                </p>
              ) : null}
              {sonst ? <p className="text-minze">{sonst}</p> : null}
            </div>
          ) : null}
          {children}
        </section>
        {danach.length ? (
          <section aria-labelledby="tafel-danach" className="klassentafel-fluegel p-5 md:p-8">
            <h2 id="tafel-danach" className="font-text text-18 font-bold text-minze">
              {danachTitel}
            </h2>
            <ul className="mt-2 md:max-lg:grid md:max-lg:grid-cols-2 md:max-lg:gap-x-10">
              {danach.map((x) => (
                <li key={x.id} className="kreidezeile py-3">
                  <span className={klassen('block text-20 font-bold', x.ausgefallen && 'line-through decoration-2')}>
                    {x.tag}, <time dateTime={x.iso}>{x.datum}</time>
                  </span>
                  {x.ausgefallen ? (
                    <span className="block text-18 font-bold text-gold">{ausgefallen}</span>
                  ) : (
                    <span className="block text-18 text-minze tabular-nums">{x.zeit}</span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
      <div aria-hidden className="klassentafel-ablage">
        <span style={{ '--stift': 'var(--tag-weiss)', inlineSize: '2.5rem' } as CSSProperties} className="border border-linie" />
        <span style={{ '--stift': 'var(--color-gold)', inlineSize: '1.75rem' } as CSSProperties} />
        <span style={{ '--stift': 'var(--color-salbei)', inlineSize: '2rem' } as CSSProperties} />
      </div>
    </div>
  );
}
