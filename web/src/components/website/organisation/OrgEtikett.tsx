import { ArrowRight } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import { textMitSprache } from '@/components/website/Text';
import { terminDatum, uhrzeitText } from '@/components/website/veranstaltungen/terminText';
import { Link } from '@/i18n/link';
import type { Sprache } from '@/lib/i18n/inhalt';
import type { VeranstaltungsDaten } from '@/server/queries/veranstaltungen';

/**
 * Der nächste Termin schon im Kopf der Organisation, wie ein aufgenähtes Etikett; das ganze Stück führt zur Seite des Termins. Tag oder
 * Rhythmus wörtlich, nie „morgen“: Die Seite ist statisch.
 */
export async function OrgEtikett({ termin }: { termin: VeranstaltungsDaten }) {
  const sprache = (await getLocale()) as Sprache;
  const [t, tk, datum] = await Promise.all([getTranslations('organisation'), getTranslations('karten'), terminDatum(termin, sprache)]);
  const titel = textMitSprache(termin.titel, sprache);
  const zeit = uhrzeitText(termin, sprache, tk('ganztaegig'));
  return (
    <Link
      href={{ pathname: '/veranstaltungen/[slug]', params: { slug: termin.slug } }}
      className="group w-full max-w-text druck rounded-md bg-weiss p-1.5 text-tinte no-underline outline-weiss hover:text-tinte max-md:mt-5"
    >
      <span className="flex items-center gap-4 rounded-sm border-2 border-dashed border-linie px-4 py-3 transition-colors duration-(--dauer-rueckmeldung) group-hover:border-tinte">
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="text-16 leading-snug font-bold text-tinte-2">{t('hof.termine')}</span>
          <strong lang={titel.lang} className="font-display text-24 leading-tight font-bold text-balance md:text-30">
            {titel.text}
          </strong>
          <span className="zeit text-20 leading-snug">
            {datum}
            {zeit ? (
              <>
                , <strong className="whitespace-nowrap">{zeit}</strong>
              </>
            ) : null}
          </span>
        </span>
        <ArrowRight
          aria-hidden
          className="size-7 shrink-0 motion-safe:transition-transform motion-safe:duration-(--dauer-geste) motion-safe:ease-feder motion-safe:group-hover:translate-x-1"
        />
      </span>
    </Link>
  );
}
