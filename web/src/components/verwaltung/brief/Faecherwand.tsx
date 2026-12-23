import NextLink from 'next/link';
import { cn } from '@/lib/utils';
import { FachInhalt } from './Umschlag';

export type Fach = {
  schluessel: string;
  label: string;
  /** Wort zur Zahl, z. B. „offen“ */
  zusatz: string;
  anzahl: number;
  /** Zweite, leise Zahl als Wort („1 in Arbeit“) */
  leise?: string;
  href: string;
  aktiv: boolean;
  fuellung: string;
};

/**
 * Brieffächer statt Filterleiste (ADR 0055): je Art oder Stand ein Fach. Was darin steckt, sieht man ohne zu lesen – die
 * Briefe schauen heraus, die Zahl steht darunter. Ein Tipp auf das Fach zeigt nur diese Einträge. Am Telefon wischt man
 * die Wand seitlich.
 */
export function Faecherwand({ titel, faecher, zettel = false }: { titel: string; faecher: Fach[]; zettel?: boolean }) {
  return (
    <nav aria-label={titel} className="relative border-t-8 border-koralle bg-gold p-2 max-md:-mx-4 max-md:overflow-x-auto md:p-3">
      <ul className="flex gap-2 md:gap-3">
        {faecher.map((f) => (
          <li key={f.schluessel} className="flex min-w-0 flex-1 max-md:w-40 max-md:flex-none">
            <NextLink
              href={f.href}
              scroll={false}
              aria-current={f.aktiv ? 'page' : undefined}
              className="group flex w-full druck flex-col no-underline outline-offset-2 outline-gruen-950"
            >
              <span className="relative block h-24 overflow-clip bg-gruen-950 shadow-[inset_0_0.75rem_1rem_var(--color-tinte)] md:h-32">
                <FachInhalt anzahl={f.anzahl} fuellung={f.fuellung} zettel={zettel} />
              </span>
              <span
                className={cn(
                  'flex flex-1 flex-col justify-between gap-2 p-3 transition-colors duration-(--dauer-rueckmeldung)',
                  f.aktiv ? 'bg-gruen-950 text-weiss' : 'bg-weiss text-tinte group-hover:bg-lampe',
                )}
              >
                <span className="flex flex-wrap items-baseline gap-x-2">
                  <span className="zeit text-48 leading-none">{f.anzahl}</span>
                  <span className="text-16">
                    {f.zusatz}
                    <span className="sr-only"> – </span>
                  </span>
                </span>
                <span className="flex flex-col text-16 leading-tight">
                  <span className="font-bold break-words hyphens-auto">{f.label}</span>
                  {f.leise ? <span className={f.aktiv ? undefined : 'text-tinte-2'}>{f.leise}</span> : null}
                </span>
              </span>
            </NextLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Schmale Reiter unter der Wand: der Stand der Bearbeitung. */
export function StandReiter({
  titel,
  reiter,
}: {
  titel: string;
  reiter: { schluessel: string; label: string; href: string; aktiv: boolean }[];
}) {
  return (
    <nav aria-label={titel} className="relative max-md:-mx-4 max-md:overflow-x-auto max-md:px-4">
      <ul className="flex gap-x-6 gap-y-1 border-b-2 border-tinte max-md:w-max max-md:min-w-full md:flex-wrap">
        {reiter.map((r) => (
          <li key={r.schluessel}>
            <NextLink
              href={r.href}
              scroll={false}
              aria-current={r.aktiv ? 'page' : undefined}
              className={cn(
                'inline-flex min-h-12 items-center border-b-6 text-18 whitespace-nowrap no-underline md:-mb-0.5',
                r.aktiv ? 'border-koralle font-bold text-tinte' : 'border-transparent text-tinte-2 hover:border-rand hover:text-tinte',
              )}
            >
              {r.label}
            </NextLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
