import '@/app/gestaltung/verwaltung.css';
import NextLink from 'next/link';
import { cn } from '@/lib/utils';
import { Hinweg } from './Hinweg';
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
 * Brieffächer statt Filterleiste (ADR 0055), seit Welle 21 ein flaches Band: Die Liste ist der Inhalt, die Fächer sind nur der Weg
 * hinein. Je Art oder Stand ein Fach im Holz – die Briefe schauen heraus, daneben stehen Zahl und Wort. Leere Fächer fehlen,
 * außer dem ersten (alle) und dem gewählten. Ein Tipp zeigt nur diese Einträge. Am Telefon und Tablet wischt man das Band seitlich.
 */
export function Faecherwand({ titel, faecher, zettel = false }: { titel: string; faecher: Fach[]; zettel?: boolean }) {
  return (
    <nav aria-label={titel} className="relative border-t-6 border-koralle bg-gold p-2 max-lg:overflow-x-auto max-md:-mx-4 md:-mt-2">
      <ul className="flex gap-2">
        {faecher
          .filter((f, i) => i === 0 || f.aktiv || f.anzahl > 0 || f.leise)
          .map((f) => (
            <li key={f.schluessel} className="flex min-w-0 flex-1 max-lg:flex-[1_0_auto]">
              <NextLink
                href={f.href}
                scroll={false}
                aria-current={f.aktiv ? 'page' : undefined}
                className="group flex w-full druck no-underline outline-offset-2 outline-gruen-950"
              >
                <span className="relative block w-16 shrink-0 overflow-clip bg-gruen-950 shadow-[inset_0_0.5rem_0.75rem_var(--color-tinte)] md:w-18">
                  <FachInhalt anzahl={f.anzahl} fuellung={f.fuellung} zettel={zettel} />
                </span>
                <Hinweg
                  className={cn(
                    'flex min-h-17 min-w-0 flex-1 flex-col justify-center gap-0.5 py-1.5 pr-3 pl-3 transition-colors duration-(--dauer-rueckmeldung) lg:pr-1',
                    f.aktiv ? 'bg-gruen-950 text-weiss' : 'bg-weiss text-tinte group-hover:bg-lampe data-hin:bg-lampe',
                  )}
                >
                  <span className="flex flex-wrap items-baseline gap-x-1.5 text-16 leading-tight">
                    <span className="zeit text-30 leading-none">{f.anzahl}</span>
                    <span>
                      {f.zusatz}
                      {f.leise ? ` · ${f.leise}` : null}
                      <span className="sr-only"> – </span>
                    </span>
                  </span>
                  <span className="text-16 leading-tight font-bold break-words hyphens-auto max-lg:whitespace-nowrap">{f.label}</span>
                </Hinweg>
              </NextLink>
            </li>
          ))}
      </ul>
    </nav>
  );
}

/** Schmale Reiter: der Stand der Bearbeitung. */
export function StandReiter({
  titel,
  reiter,
}: {
  titel: string;
  reiter: { schluessel: string; label: string; href: string; aktiv: boolean }[];
}) {
  return (
    <nav aria-label={titel} className="relative max-md:-mx-4 max-md:overflow-x-auto max-md:px-4">
      <ul className="standreiter relative flex gap-x-6 gap-y-1 border-b-2 border-tinte max-md:w-max max-md:min-w-full md:flex-wrap">
        {reiter.map((r) => (
          <li key={r.schluessel}>
            <NextLink
              href={r.href}
              scroll={false}
              aria-current={r.aktiv ? 'page' : undefined}
              className={cn(
                'standreiter-link inline-flex min-h-12 items-center border-b-6 text-18 whitespace-nowrap no-underline md:-mb-0.5',
                r.aktiv ? 'border-koralle font-bold text-tinte' : 'border-transparent text-tinte-2 hover:border-rand hover:text-tinte',
              )}
            >
              <Hinweg>{r.label}</Hinweg>
            </NextLink>
          </li>
        ))}
        <li aria-hidden className="stand-strich" />
      </ul>
    </nav>
  );
}
