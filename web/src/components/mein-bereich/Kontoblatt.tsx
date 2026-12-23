import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Sternmarke } from './Sternmarke';

export type Registerblatt = { id: string; titel: string; Icon: LucideIcon; glasur: string };

/**
 * Deckblatt der Konto-Einstellungen (ADR 0055) nach dem Griffregister osmanischer Geschäftsbücher (Defter mit Fihrist): das
 * Blatt des Kontos mit Name, Angaben und Schutz, an seiner Kante je Abschnitt eine farbige Griffmarke als Sprung dorthin –
 * dieselbe Marke steht am Abschnitt. Am Telefon liegen die Marken unter dem Blatt.
 */
export function Kontoblatt({
  name,
  angaben,
  schutz,
  registerLabel,
  register,
}: {
  name: string;
  angaben: { titel: string; wert: string; mono?: boolean }[];
  schutz: { id: string; titel: string; stand: string; an: boolean; Icon: LucideIcon }[];
  registerLabel: string;
  register: Registerblatt[];
}) {
  return (
    <div className="grid xl:grid-cols-[minmax(0,1fr)_auto]">
      <div className="relative isolate flex flex-col justify-between gap-8 border-2 border-tinte bg-weiss p-5 md:p-8">
        {/* Doppelte Rahmenlinie (Cetvel) wie auf einer Buchseite */}
        <span aria-hidden className="pointer-events-none absolute inset-1.5 -z-10 border-2 border-gold" />
        <div className="flex items-center gap-5">
          <Sternmarke name={name} className="size-20 text-36 md:size-28 md:text-48" />
          <p className="min-w-0 font-display text-display-2 leading-tight font-bold break-words">{name}</p>
        </div>
        <dl className="grid gap-x-8 gap-y-3 text-18 sm:raster-symbol">
          {angaben.map((a) => (
            <div key={a.titel} className="contents">
              <dt className="font-bold max-sm:-mb-3">{a.titel}</dt>
              <dd className={cn('break-all', a.mono && 'font-mono')}>{a.wert}</dd>
            </div>
          ))}
        </dl>
        {schutz.length ? (
          <ul className="grid gap-x-8 border-t-2 border-tinte pt-5 sm:grid-cols-2">
            {schutz.map(({ id, titel, stand, an, Icon }) => (
              <li key={id} className="flex items-center gap-4 py-1">
                <span
                  aria-hidden
                  className={cn(
                    'grid size-14 shrink-0 place-items-center sternform',
                    an ? 'bg-gruen-700 text-weiss' : 'bg-gruen-100 text-tinte-2',
                  )}
                >
                  <Icon className="size-6" />
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="font-bold">{titel}</span>
                  <span className="text-16 leading-snug text-tinte-2">{stand}</span>
                </span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <nav aria-label={registerLabel} className="max-xl:mt-1.5">
        <ul className="grid gap-1 max-xl:grid-cols-2 xl:gap-1.5 xl:py-5">
          {register.map(({ id, titel, Icon, glasur }) => (
            <li key={id} className="min-w-0">
              <a
                href={`#${id}`}
                className={cn(
                  'flex h-full min-h-13 items-center gap-3 px-4 py-2 leading-tight font-bold text-current no-underline hover:text-current xl:rounded-r-lg xl:pr-6 motion-safe:xl:transition-transform motion-safe:xl:duration-(--dauer-wechsel) motion-safe:xl:hover:translate-x-1.5',
                  glasur,
                )}
              >
                <Icon aria-hidden className="size-5 shrink-0" />
                <span className="min-w-0 hyphens-auto">{titel}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
