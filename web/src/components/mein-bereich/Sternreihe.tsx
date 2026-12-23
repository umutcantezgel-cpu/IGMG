import { Check, Clock3, type LucideIcon, Minus, X } from 'lucide-react';
import type { CSSProperties } from 'react';
import type { AnwesenheitsStatus } from '@/lib/lernen/termine';
import { cn } from '@/lib/utils';

/** Glasur und Zeichen je Status – nie nur die Farbe */
const STERN: Record<AnwesenheitsStatus, { glasur: string; Icon: LucideIcon }> = {
  anwesend: { glasur: 'bg-gold text-tinte', Icon: Check },
  verspaetet: { glasur: 'bg-salbei text-weiss', Icon: Clock3 },
  entschuldigt: { glasur: 'bg-gruen-100 text-tinte-2', Icon: Minus },
  fehlt: { glasur: 'bg-koralle text-weiss', Icon: X },
};

function Stern({ status, className }: { status: AnwesenheitsStatus; className?: string }) {
  const { glasur, Icon } = STERN[status];
  return (
    <span aria-hidden className={cn('grid aspect-square place-items-center sternform', glasur, className)}>
      <Icon className="size-[46%]" strokeWidth={3} />
    </span>
  );
}

export type Reihenstern = { schluessel: string; datum: string; status: AnwesenheitsStatus; statusText: string };

/**
 * Anwesenheit als Reihe von Sternen an einem Faden, der neueste rechts. Unter der Reihe stehen der erste und der letzte Tag;
 * `legende` nennt die Zeichen, die vorkommen. Ohne Rangliste und ohne Prozente.
 */
export function Sternreihe({ sterne, label, legende = false }: { sterne: Reihenstern[]; label: string; legende?: boolean }) {
  const arten = [...new Map(sterne.map((s) => [s.status, s.statusText]))];
  const erster = sterne[0];
  const letzter = sterne[sterne.length - 1];
  return (
    <div className="flex flex-col gap-2">
      <div className="sternreihe-mass" style={{ '--sterne': sterne.length } as CSSProperties}>
        <ol aria-label={label} className="sternreihe">
          {sterne.map((s) => (
            <li key={s.schluessel}>
              <Stern status={s.status} />
              <span className="sr-only">
                {s.datum}: {s.statusText}
              </span>
            </li>
          ))}
        </ol>
        {legende && erster && letzter ? (
          <p aria-hidden className="mt-2 flex justify-between text-16 text-tinte-2 tabular-nums">
            <span>{erster.datum}</span>
            {letzter !== erster ? <span>{letzter.datum}</span> : null}
          </p>
        ) : null}
      </div>
      {legende ? (
        <ul className="mt-2 flex flex-wrap gap-x-6 gap-y-2">
          {arten.map(([status, wort]) => (
            <li key={status} className="flex items-center gap-2">
              <Stern status={status} className="size-7" />
              <span>{wort}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
