import type { CSSProperties } from 'react';
import { Link } from '@/i18n/link';
import { datumText, wochentagKurz } from '@/lib/lernen/ansicht';
import { tagPlus } from '@/lib/lernen/termine';
import { cn } from '@/lib/utils';

export type BandTermin = {
  id: string;
  gruppeId: string;
  gruppe: string;
  datum: string;
  zeit: string;
  ausgefallen: boolean;
  /** Fertiger Satz „Abgemeldet: …“ (Vorname und Initial), ohne Abmeldung leer */
  abgemeldet?: string | null;
};

const GLASUR = ['bg-zypresse text-weiss', 'bg-salbei text-weiss', 'bg-gruen-950 text-weiss'];

/**
 * Die nächsten Tage als Band (ADR 0055): sechs Felder nebeneinander, Tage mit Unterricht sind breit und glasiert, freie Tage
 * schmal. Auf dem Telefon stehen nur die Tage mit Unterricht untereinander.
 */
export function Wochenband({
  heute,
  termine,
  sprache,
  ausfall,
}: {
  heute: string;
  termine: BandTermin[];
  sprache: string;
  ausfall: string;
}) {
  const tage = Array.from({ length: 6 }, (_, i) => tagPlus(heute, i + 1)).map((datum) => ({
    datum,
    termine: termine.filter((x) => x.datum === datum),
  }));
  let glasiert = 0;
  return (
    <ol
      className="grid gap-1.5 md:grid-cols-(--spalten)"
      style={{ '--spalten': tage.map((x) => (x.termine.length ? 'minmax(0,3fr)' : 'minmax(0,1fr)')).join(' ') } as CSSProperties}
    >
      {tage.map((tag) => {
        const voll = tag.termine.length > 0;
        return (
          <li
            key={tag.datum}
            className={cn(
              'flex gap-5 p-4 md:min-h-56 md:flex-col md:justify-between md:gap-6 gross:flex-col gross:gap-2',
              voll ? GLASUR[glasiert++ % GLASUR.length] : 'bg-gruen-50 text-tinte-2 max-md:hidden',
            )}
          >
            <span
              aria-hidden
              className="flex shrink-0 flex-col gap-1 max-md:w-14 gross:w-auto gross:flex-row gross:items-baseline gross:gap-3"
            >
              <span className="text-16 font-bold">{wochentagKurz(tag.datum, sprache)}</span>
              <span className={cn('zeit leading-none', voll ? 'text-48' : 'text-30')}>{Number(tag.datum.slice(8, 10))}</span>
            </span>
            {voll ? (
              <ul className="flex min-w-0 flex-col gap-4">
                {tag.termine.map((x) => (
                  <li key={x.id} className="relative flex min-h-12 flex-col gap-0.5">
                    {x.zeit ? <span className="zeit text-20">{x.zeit}</span> : null}
                    <Link
                      href={{ pathname: '/mein-bereich/unterricht/[gruppe]', params: { gruppe: x.gruppeId } }}
                      prefetch={false}
                      className="inline-block py-1 leading-snug font-bold wrap-break-word text-current underline decoration-current/50 decoration-2 underline-offset-4 outline-current after:absolute after:inset-0 hover:text-current hover:decoration-current"
                    >
                      <span className="sr-only">{datumText(tag.datum, sprache, 'tag')}: </span>
                      {x.gruppe}
                    </Link>
                    {x.abgemeldet ? <p className="text-18 leading-snug wrap-break-word">{x.abgemeldet}</p> : null}
                    {x.ausgefallen ? (
                      <span className="self-start rounded-pill bg-weiss px-3 py-0.5 text-16 font-bold text-warnung">{ausfall}</span>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
