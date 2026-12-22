import { Bildplatzhalter } from '@/components/website/Bildplatzhalter';
import { Text, textMitSprache } from '@/components/website/Text';
import { Link } from '@/i18n/link';
import { datumLang } from '@/lib/i18n/format';
import type { Sprache } from '@/lib/i18n/inhalt';
import type { NachrichtDaten } from '@/server/queries/nachrichten';
import { type Kuerzel, STIL } from './stil';

/**
 * Meldungen der Organisation als Zeilen (ADR 0055): Fliese im Ton der Organisation, Datum, Titel als Link zum Artikel,
 * Kurztext. Die ganze Zeile ist klickbar (after:-Fläche); ein eigener „Weiterlesen“-Link entfällt.
 */
export function OrgMeldungen({ meldungen, sprache, org }: { meldungen: NachrichtDaten[]; sprache: Sprache; org: Kuerzel }) {
  return (
    <ul className="flex flex-col border-b-2 border-tinte">
      {meldungen.map((n) => {
        const titel = textMitSprache(n.titel, sprache);
        return (
          <li
            key={n.id}
            className="group relative grid grid-cols-[6rem_minmax(0,1fr)] items-start gap-x-5 border-t-2 border-tinte py-6 transition-colors duration-(--dauer-rueckmeldung) hover:bg-sand md:grid-cols-[12rem_minmax(0,1fr)] md:gap-x-10"
          >
            <Bildplatzhalter
              beschriftung={titel.text}
              kennung={n.slug}
              ton={STIL[org].ton}
              className="aspect-square rounded-md md:aspect-3/2"
            />
            <div className="flex min-w-0 flex-col gap-1.5">
              <p className="text-18 text-tinte-2">{datumLang(new Date(n.veroeffentlichtAm), sprache)}</p>
              <h3 lang={titel.lang} className="text-24 leading-tight font-bold text-balance md:text-30">
                <Link
                  href={{ pathname: '/nachrichten/[slug]', params: { slug: n.slug } }}
                  className="text-tinte no-underline after:absolute after:inset-0 hover:text-tinte"
                >
                  {titel.text}
                </Link>
              </h3>
              <Text
                feld={n.kurztext}
                sprache={sprache}
                als="p"
                platzhalter
                className="max-w-text text-18 leading-normal text-pretty text-tinte-2 max-md:hidden"
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
