import { ArrowUpRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { terminDatum, uhrzeitText } from '@/components/website/EventCard';
import { Fliese } from '@/components/website/ornament/Fliese';
import { textMitSprache } from '@/components/website/Text';
import { Link } from '@/i18n/link';
import type { Sprache } from '@/lib/i18n/inhalt';
import { cn } from '@/lib/utils';
import type { VeranstaltungsDaten } from '@/server/queries/veranstaltungen';

const ORG = {
  at: 'text-org-at-text',
  kt: 'text-org-kt-text',
  gt: 'text-org-gt-text',
  kgt: 'text-org-kgt-text',
} as const;

/**
 * Termin als breite Zeile (Redesign, ADR 0055): Zeit links, Titel groß, Fliese der Veranstaltung rechts – eine Liste, die
 * man überfliegt wie einen Aushang, statt gleich großer Karten. Die ganze Zeile ist der Link.
 */
export async function TerminZeile({ v, sprache }: { v: VeranstaltungsDaten; sprache: Sprache }) {
  const t = await getTranslations('karten');
  const titel = textMitSprache(v.titel, sprache);
  const kurz = textMitSprache(v.kurztext, sprache, { platzhalter: true });
  const ort = textMitSprache(v.ort, sprache, { platzhalter: true });
  const datum = await terminDatum(v, sprache);
  const zeit = uhrzeitText(v, sprache, t.has('ganztaegig') ? t('ganztaegig') : null);
  return (
    <article
      data-morph-karte={`v-${v.slug}`}
      className="group relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-2 border-t border-tinte/15 py-6 md:grid-cols-[minmax(0,3fr)_minmax(0,7fr)_auto] md:gap-x-10 md:py-8"
    >
      <p className="flex flex-col gap-0.5 max-md:col-start-1 md:self-start">
        <span className="font-display text-24 leading-tight font-semibold">{datum}</span>
        {zeit ? <span className="text-18 text-tinte-2 tabular-nums">{zeit}</span> : null}
      </p>
      <div className="flex min-w-0 flex-col gap-2 max-md:col-start-1">
        <h3 lang={titel.lang} data-morph="titel" className="text-30 leading-tight font-bold text-balance md:text-36">
          <Link
            href={{ pathname: '/veranstaltungen/[slug]', params: { slug: v.slug } }}
            className="text-tinte no-underline group-hover:text-gruen-800 after:absolute after:inset-0 hover:text-gruen-800"
          >
            {titel.text}
          </Link>
        </h3>
        {kurz.text ? (
          <p lang={kurz.lang} className="max-w-text text-18 text-pretty text-tinte-2">
            {kurz.text}
          </p>
        ) : null}
        <p className="flex flex-wrap gap-x-4 text-16">
          {v.organisation ? <span className={cn('font-bold', ORG[v.organisation])}>{t(`org_${v.organisation}`)}</span> : null}
          {ort.text ? <span lang={ort.lang}>{ort.text}</span> : null}
        </p>
      </div>
      <div className="relative row-span-2 size-24 overflow-hidden rounded-lg max-md:col-start-2 max-md:row-start-1 md:row-span-1 md:h-32 md:w-48">
        <div
          data-morph="bild"
          className="absolute inset-0 motion-safe:transition-transform motion-safe:duration-(--dauer-auftritt) motion-safe:ease-eintritt motion-safe:group-hover:scale-115"
        >
          <Fliese kennung={v.slug} ton={v.organisation === 'at' ? 'gruen' : (v.organisation ?? 'bunt')} className="size-full" />
        </div>
        <span
          aria-hidden
          className="absolute right-2 bottom-2 flex size-10 items-center justify-center rounded-pill bg-weiss text-tinte max-md:hidden"
        >
          <ArrowUpRight className="size-5" />
        </span>
      </div>
    </article>
  );
}
