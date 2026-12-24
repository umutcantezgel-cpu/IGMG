import { getTranslations } from 'next-intl/server';
import { EntwurfMarke } from '@/components/website/wissen/EntwurfMarke';
import { Link } from '@/i18n/link';
import { ohnePlatzhalter } from '@/lib/inhalt/platzhalter';
import { MARKE_AN, MARKE_AUS, type SuchArt, type SuchTreffer } from '@/server/queries/suche';
import { Pfeil, TITEL, TITEL_LINK, TrefferGruppe, ZEILE } from './TrefferGruppe';

/** Reihenfolge der Bereiche in der Trefferliste (wie die Auswahl in der Suche). */
const BEREICHE: SuchArt[] = ['nachricht', 'veranstaltung', 'wissen'];

/** Ziel eines Treffers; die Seite vergleicht damit auch, ob er schon als Platte oben steht */
export const TREFFER_ZIEL = {
  nachricht: (slug: string) => ({ pathname: '/nachrichten/[slug]' as const, params: { slug } }),
  veranstaltung: (slug: string) => ({ pathname: '/veranstaltungen/[slug]' as const, params: { slug } }),
  wissen: (slug: string) => ({ pathname: '/islamisches-wissen/[thema]' as const, params: { thema: slug } }),
};

/**
 * Der Suchtext beginnt mit dem Titel; steht er auch am Anfang des Ausschnitts, erscheint er dort nicht noch einmal. Marken
 * zählen beim Vergleich nicht mit.
 */
function ohneTitel(ausschnitt: string, titel: string): string {
  if (!ausschnitt.replaceAll(MARKE_AN, '').replaceAll(MARKE_AUS, '').startsWith(titel)) return ausschnitt;
  let rest = titel.length;
  let i = 0;
  for (; i < ausschnitt.length && rest > 0; i++) if (ausschnitt[i] !== MARKE_AN && ausschnitt[i] !== MARKE_AUS) rest--;
  if (ausschnitt[i] === MARKE_AUS) i++;
  return ausschnitt.slice(i).trim();
}

/**
 * Ausschnitt eines Treffers für die Anzeige. Nachrichten und Veranstaltungen: Sätze mit Platzhalter der Gemeinde „[…]“
 * entfallen (`src/lib/inhalt/platzhalter.ts`) – auch wenn der Ausschnitt mitten in einem Platzhalter beginnt oder endet
 * (dann fehlt eine Klammer und wird hier ergänzt). In Wissenstexten können eckige Klammern Einschübe sein: unverändert.
 */
function ausschnittFuer(z: SuchTreffer): string {
  if (z.art === 'wissen') return z.ausschnitt;
  let text = z.ausschnitt;
  if (/\[[^\]]*$/.test(text)) text += ']';
  if (/^[^[]*\]/.test(text)) text = `[${text}`;
  return ohnePlatzhalter(text);
}

/**
 * Ausschnitt mit Trefferwörtern: Marken aus ts_headline → <mark>, sonst reiner Text (kein HTML aus der Datenbank).
 * Ohne Text (nichts gefunden oder nur Sätze mit Platzhalter) entfällt der Absatz.
 */
function Ausschnitt({ text }: { text: string }) {
  if (!text) return null;
  const nackt = text.replaceAll(MARKE_AN, '').replaceAll(MARKE_AUS, '').trim();
  // Mitten im Satz abgeschnitten: Auslassungszeichen vorn (Kleinbuchstabe) und hinten (kein Satzzeichen)
  const vorn = /^\p{Ll}/u.test(nackt) ? '… ' : null;
  const hinten = /[.!?…)“”"]$/.test(nackt) ? null : ' …';
  const teile = text.split(new RegExp(`(${MARKE_AN}[^${MARKE_AUS}]*${MARKE_AUS})`));
  return (
    <p className="max-w-(--container-lesen) text-18 leading-relaxed text-pretty text-tinte-2">
      {vorn}
      {teile.map((teil, i) =>
        teil.startsWith(MARKE_AN) ? (
          <mark key={i} className="rounded-sm bg-gold px-1 text-tinte">
            {teil.slice(1, -1)}
          </mark>
        ) : (
          teil
        ),
      )}
      {hinten}
    </p>
  );
}

/**
 * Treffer der Volltextsuche als Register je Bereich (`TrefferGruppe`). Datum gibt die Abfrage nicht her – entfällt.
 * Wissensthemen „zur Prüfung“ (Schalter `website_wissen_vorschau`, ADR 0047) tragen die Marke „Entwurf“.
 */
export async function Trefferliste({ treffer }: { treffer: SuchTreffer[] }) {
  const [t, tw] = await Promise.all([getTranslations('suche'), getTranslations('wissen.entwurf')]);
  const gruppen = BEREICHE.map((art) => ({ art, eintraege: treffer.filter((z) => z.art === art) })).filter((g) => g.eintraege.length > 0);
  return (
    <div className="flex flex-col gap-14 lg:gap-20">
      {gruppen.map(({ art, eintraege }) => (
        <TrefferGruppe
          key={art}
          id={`suche-gruppe-${art}`}
          titel={t(`gruppen.${art}`)}
          anzahlText={t('gruppe', { anzahl: eintraege.length })}
        >
          {eintraege.map((z) => (
            <li key={`${z.art}-${z.slug}`}>
              <article className={ZEILE}>
                <div className="flex min-w-0 flex-col items-start gap-3">
                  <h4 className={TITEL}>
                    <Link data-titelwort href={TREFFER_ZIEL[z.art](z.slug)} className={TITEL_LINK}>
                      {z.titel}
                    </Link>
                  </h4>
                  {z.entwurf ? <EntwurfMarke text={tw('marke')} /> : null}
                  <Ausschnitt text={ohneTitel(ausschnittFuer(z), z.titel)} />
                </div>
                <Pfeil />
              </article>
            </li>
          ))}
        </TrefferGruppe>
      ))}
    </div>
  );
}
