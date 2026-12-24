import NextLink from 'next/link';
import { getLocale, getTranslations } from 'next-intl/server';
import { EntwurfMarke } from '@/components/website/wissen/EntwurfMarke';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { TITEL_ARTEN, type TitelTreffer } from '@/lib/suche/titelindex';
import { Pfeil, TITEL, TITEL_LINK, TrefferGruppe, ZEILE } from './TrefferGruppe';

/** Lokalisierte Adresse eines Treffers (feste und freie Seiten bringen sie fertig mit). */
export function titelAdresse(z: TitelTreffer, sprache: Locale): string {
  if (z.href) return z.href;
  const s = String(z.slug ?? z.nr ?? '');
  switch (z.art) {
    case 'sure':
      return pfadFuer({ pathname: '/quran/[sure]', params: { sure: s } }, sprache);
    case 'hadithBuch':
      return pfadFuer({ pathname: '/hadith/bukhari/[buch]', params: { buch: s } }, sprache);
    case 'nachricht':
      return pfadFuer({ pathname: '/nachrichten/[slug]', params: { slug: s } }, sprache);
    case 'veranstaltung':
      return pfadFuer({ pathname: '/veranstaltungen/[slug]', params: { slug: s } }, sprache);
    default:
      return pfadFuer({ pathname: '/islamisches-wissen/[thema]', params: { thema: s } }, sprache);
  }
}

/**
 * Treffer der Titel-Suche ohne Datenbank (`sucheFuerSeite`, Modus „titel“), gruppiert wie die Trefferliste der
 * Volltextsuche (`TrefferGruppe`). Ohne Ausschnitt (der Index
 * kennt nur Titel); Suren zeigen ihre Nummer und den arabischen Namen aus den Quelldaten, Hadith-Bücher Sammlung und Nummer.
 * Wissensthemen „zur Prüfung“ (Schalter `website_wissen_vorschau`, ADR 0047) tragen die Marke „Entwurf“ wie in der
 * Trefferliste.
 */
export async function TitelTrefferliste({ treffer }: { treffer: TitelTreffer[] }) {
  const sprache = (await getLocale()) as Locale;
  const [t, tq, th, tw] = await Promise.all([
    getTranslations('suche'),
    getTranslations('quranSeite'),
    getTranslations('hadith'),
    getTranslations('wissen.entwurf'),
  ]);
  const gruppen = TITEL_ARTEN.map((art) => ({ art, eintraege: treffer.filter((z) => z.art === art) })).filter(
    (g) => g.eintraege.length > 0,
  );
  const kennung = (z: TitelTreffer) =>
    z.art === 'sure'
      ? tq('sureNr', { nr: z.nr ?? 0 })
      : z.art === 'hadithBuch'
        ? `${th('bukhari.titel')} · ${th('buch.kennung', { nr: z.nr ?? 0 })}`
        : null;
  return (
    <div className="flex flex-col gap-14 lg:gap-20">
      {gruppen.map(({ art, eintraege }) => (
        <TrefferGruppe
          key={art}
          id={`suche-gruppe-${art}`}
          titel={t(`gruppen.${art}`)}
          anzahlText={t('gruppe', { anzahl: eintraege.length })}
        >
          {eintraege.map((z) => {
            const unter = kennung(z);
            return (
              <li key={`${z.art}-${z.href ?? z.slug ?? z.nr}`}>
                <article className={ZEILE}>
                  <div className="flex min-w-0 flex-col items-start gap-3">
                    <h4 className={TITEL}>
                      <NextLink data-titelwort href={titelAdresse(z, sprache)} lang={z.titelSprache} className={TITEL_LINK}>
                        {z.titel}
                      </NextLink>
                    </h4>
                    {z.entwurf ? <EntwurfMarke text={tw('marke')} /> : null}
                    {unter || z.nebentitel ? (
                      <p className="flex flex-wrap items-baseline gap-x-6 text-18 text-tinte-2">
                        {unter ? <span>{unter}</span> : null}
                        {z.nebentitel ? (
                          <span lang="ar" dir="rtl" className="text-24">
                            {z.nebentitel}
                          </span>
                        ) : null}
                      </p>
                    ) : null}
                  </div>
                  <Pfeil />
                </article>
              </li>
            );
          })}
        </TrefferGruppe>
      ))}
    </div>
  );
}
