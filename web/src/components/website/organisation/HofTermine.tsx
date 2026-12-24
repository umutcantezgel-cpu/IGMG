import { ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { textMitSprache } from '@/components/website/Text';
import { terminDatum, uhrzeitText } from '@/components/website/veranstaltungen/terminText';
import { Link } from '@/i18n/link';
import type { Sprache } from '@/lib/i18n/inhalt';
import { cn } from '@/lib/utils';
import type { VeranstaltungsDaten } from '@/server/queries/veranstaltungen';
import { Handwerk } from './handwerk/Handwerk';
import { KENNUNG, KUERZEL_ALLE, type Kuerzel, MEHR_LINK, STIL } from './stil';

/** Der nächste Termin jeder Organisation, in der Reihenfolge der Tage; Organisationen ohne Termin fehlen. */
export async function HofTermine({ veranstaltungen, sprache }: { veranstaltungen: VeranstaltungsDaten[]; sprache: Sprache }) {
  const [t, tk] = await Promise.all([getTranslations('organisation'), getTranslations('karten')]);
  const zeilen = await Promise.all(
    KUERZEL_ALLE.map((org) => ({ org, v: veranstaltungen.find((v) => v.organisation === org && !v.vergangen) }))
      .filter((z): z is { org: Kuerzel; v: VeranstaltungsDaten } => z.v !== undefined)
      .sort((a, b) => new Date(a.v.beginn).getTime() - new Date(b.v.beginn).getTime())
      .map(async ({ org, v }) => ({ org, v, datum: await terminDatum(v, sprache), zeit: uhrzeitText(v, sprache, tk('ganztaegig')) })),
  );
  if (!zeilen.length) return null;
  return (
    <section aria-labelledby="hof-termine" className="bg-papier">
      <div className="mx-auto flex w-full max-w-(--container-inhalt) flex-col gap-8 px-4 py-abschnitt md:gap-12 md:px-8">
        <div className="grid items-end gap-x-16 gap-y-4 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <h2 id="hof-termine" className="text-display-1 font-bold text-balance">
            {t('hof.termine')}
          </h2>
          <p className="max-w-text text-20 leading-einleitung text-pretty text-tinte-2">{t('hof.termineText')}</p>
        </div>
        <ul className="flex flex-col gap-3">
          {zeilen.map(({ org, v, datum, zeit }) => {
            const titel = textMitSprache(v.titel, sprache);
            return (
              <li
                key={org}
                className={cn(
                  'group relative isolate grid grid-cols-[6rem_minmax(0,1fr)] overflow-clip rounded-md md:grid-cols-[13rem_minmax(0,1fr)_9rem]',
                  STIL[org].voll,
                )}
              >
                <span aria-hidden className="relative block min-h-32 border-r-4 border-papier md:min-h-36">
                  <Handwerk org={org} id={`termin-${org}`} wand />
                </span>
                <div className="grid content-center gap-x-10 gap-y-1 p-4 md:p-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-center">
                  <p className="zeit text-20 leading-snug font-medium">
                    {datum}
                    {zeit ? <span className="block text-24 font-bold md:text-30">{zeit}</span> : null}
                  </p>
                  <h3 lang={titel.lang} className="text-24 leading-tight font-bold text-balance md:text-36">
                    <Link
                      href={{ pathname: '/veranstaltungen/[slug]', params: { slug: v.slug } }}
                      className="text-current no-underline outline-weiss after:absolute after:inset-0 hover:text-current focus-visible:outline-none focus-visible:after:outline-4 focus-visible:after:-outline-offset-8 focus-visible:after:outline-weiss"
                    >
                      {titel.text}
                    </Link>
                  </h3>
                </div>
                <span className="flex items-center justify-end gap-4 py-6 pr-6 font-display text-30 font-bold max-md:hidden">
                  {KENNUNG[org]}
                  <ArrowRight
                    aria-hidden
                    className="size-9 stroke-[1.5] motion-safe:transition-transform motion-safe:duration-(--dauer-geste) motion-safe:ease-feder motion-safe:group-hover:translate-x-2"
                  />
                </span>
              </li>
            );
          })}
        </ul>
        <div className="flex flex-wrap gap-x-12 gap-y-2">
          <Link href="/veranstaltungen" className={MEHR_LINK}>
            {t('events.all')}
            <ArrowRight aria-hidden className="size-5" />
          </Link>
          <Link href="/igmg" className={MEHR_LINK}>
            {t('dachverband.mehr')}
            <ArrowRight aria-hidden className="size-5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
