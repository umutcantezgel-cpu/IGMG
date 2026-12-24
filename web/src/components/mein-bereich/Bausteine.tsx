import type { ReactNode } from 'react';
import { LeereFliesen } from '@/components/website/LeereWand';
import { Zustandsgrafik, type Zustand } from '@/components/website/Zustandsgrafik';
import { cn } from '@/lib/utils';

/**
 * Kleine Bausteine der Lernplattform-Seiten in „Mein Bereich“ (Lehrkraft, Eltern, Schüler): Leerzustand mit
 * Achtstern-Zustandsgrafik, Pillen und die Handschrift der Knöpfe und Textlinks (Welle 21): Hauptknopf gefüllt, Nebenknopf als Umriss,
 * beide ≥ 48 px mit Druck-Rückmeldung.
 */
const KNOPF =
  'inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-pill px-5 text-18 leading-tight font-bold no-underline transition-colors duration-(--dauer-rueckmeldung) druck disabled:cursor-wait disabled:opacity-60';
export const KNOPF_PRIMAER = `${KNOPF} bg-gruen-950 text-weiss hover:bg-gruen-800 hover:text-weiss`;
export const KNOPF_SEKUNDAER = `${KNOPF} border-2 border-gruen-950 text-gruen-950 hover:bg-gruen-950 hover:text-weiss`;
export const TEXTLINK =
  'inline-flex min-h-12 items-center gap-2 font-bold text-gruen-800 underline decoration-minze decoration-2 underline-offset-6 hover:text-gruen-950 hover:decoration-current';
export const FELD = 'min-h-12 w-full rounded-md border-2 border-rand bg-weiss px-3 text-18';

/** Ruhiger Leerzustand (K-008): ungebrannte Fliesen (wie `LeereWand` der Website) und Text; ohne Rahmen, wenn er in einem Abschnitt steht. */
export function LeerHinweis({
  titel,
  text,
  art = 'leer',
  rahmen = false,
}: {
  titel?: string;
  text: string;
  art?: Zustand;
  rahmen?: boolean;
}) {
  return (
    <div className={cn('flex items-center gap-4', rahmen && 'border-y-2 border-tinte py-6')}>
      {art === 'leer' ? <LeereFliesen /> : <Zustandsgrafik art={art} groesse={56} />}
      <div className="flex min-w-0 flex-col gap-1">
        {titel ? <p className="text-20 font-bold">{titel}</p> : null}
        <p className="max-w-text text-pretty text-tinte-2">{text}</p>
      </div>
    </div>
  );
}

const TON = {
  gruen: 'bg-gruen-50 text-gruen-800',
  sand: 'bg-sand text-tinte-2',
  warnung: 'bg-warnung-toenung text-warnung',
  fehler: 'bg-fehler-toenung text-fehler',
  info: 'bg-info-toenung text-info',
} as const;

export function Pille({ ton = 'sand', children, className }: { ton?: keyof typeof TON; children: ReactNode; className?: string }) {
  return (
    <span
      className={cn('inline-flex items-center gap-1.5 rounded-pill px-3 py-0.5 text-16 font-bold whitespace-nowrap', TON[ton], className)}
    >
      {children}
    </span>
  );
}

/** Datumsmarke einer Terminzeile als Fliese: Wochentag klein, Tag groß; heute in Gold. */
export function DatumsMarke({ tag, datum, hervor = false }: { tag: string; datum: string; hervor?: boolean }) {
  return (
    <span
      aria-hidden
      className={cn('flex size-18 shrink-0 flex-col items-center justify-center gap-0.5 text-tinte', hervor ? 'bg-gold' : 'bg-minze')}
    >
      <span className="text-16 leading-none font-bold">{tag}</span>
      <span className="zeit text-30 leading-none">{datum}</span>
    </span>
  );
}
