import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { stern } from '@/lib/ornament/geometrie';

const SIEGEL = stern(8, 13, 13 * 0.7654);

export type Weg = 'mail' | 'browser' | 'push';
const PAPIER: Record<Weg, { papier: string; siegel: string }> = {
  mail: { papier: 'fill-gold', siegel: 'fill-gruen-950' },
  browser: { papier: 'fill-lampe', siegel: 'fill-koralle' },
  push: { papier: 'fill-weiss', siegel: 'fill-gruen-700' },
};

/** Umschlag von hinten, mit Lasche und Sternsiegel */
function Umschlag({ papier, siegel, weg }: { papier: string; siegel: string; weg: Weg }) {
  return (
    <svg viewBox="0 0 150 100" data-weg={weg} className="kastenbrief">
      <path d="M0 0h150v100H0z" className={papier} />
      <path d="M0 0l75 58L150 0" className="fill-none stroke-gruen-950/35" strokeWidth="2.5" />
      <path d="M0 0h150l-75 56z" className="fill-tinte/8" />
      <path d={SIEGEL} transform="translate(75 54)" className={siegel} />
    </svg>
  );
}

/**
 * Benachrichtigungen als Briefkasten (ADR 0055): im Schlitz steckt je möglichem Weg ein Brief – er rückt heraus, sobald der Weg eingeschaltet
 * ist (`:has()`, ohne Browser-Programm). Im Kasten liegen die Schalter, auf dem Schild steht der Name des Kontos.
 */
export function Briefkasten({ name, wege, children }: { name: string; wege: readonly Weg[]; children: ReactNode }) {
  return (
    <div className="briefkasten">
      <div aria-hidden className="kastendeckel">
        <span className="kastenpost">
          {wege.map((w) => (
            <Umschlag key={w} weg={w} {...PAPIER[w]} />
          ))}
        </span>
        <span className="kastenschlitz" />
        <span className="kastenschild">{name}</span>
      </div>
      <div className="kastenraum">{children}</div>
    </div>
  );
}

/** Ein Weg im Kasten: Titel, Erklärung und seine Schalter */
export function Kastenfach({
  id,
  Icon,
  titel,
  text,
  children,
}: {
  id: string;
  Icon: LucideIcon;
  titel: string;
  text?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-titel`} className="flex scroll-mt-6 flex-col gap-4 bg-weiss p-5 text-tinte md:p-8">
      <h2 id={`${id}-titel`} className="flex items-center gap-3 text-24 leading-tight font-bold text-balance md:text-30">
        <Icon aria-hidden className="size-6 shrink-0 text-gruen-700 md:size-7" />
        {titel}
      </h2>
      {text ? <p className="max-w-text text-18 text-pretty text-tinte-2">{text}</p> : null}
      {children}
    </section>
  );
}

/** Schalter vor einem Ankreuzfeld: bleibt ein gewöhnliches Feld des Formulars, der Knopf ist ein Stern */
export const SCHALTERZEILE =
  'flex min-h-16 cursor-pointer items-center justify-between gap-4 border-b border-linie py-2 text-start text-18 leading-snug font-bold last:border-b-0';
