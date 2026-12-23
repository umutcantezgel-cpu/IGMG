import { ExternalLink } from 'lucide-react';
import NextLink from 'next/link';
import { getLocale, getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { sprachHinweis } from '@/components/website/dachverband/DachverbandKarte';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { netzwerkZiel, type NetzwerkSchluessel } from '@/lib/dachverband/netzwerk';
import { Klappe } from './Klappe';

/** Externe Ziele des Blocks „IGMG-Netzwerk“ im Fuß, in dieser Reihenfolge (Plan Marktstart P7). */
export const FUSS_NETZWERK = ['igmg', 'reisen', 'hasene', 'gebetskalender', 'kinderclub'] as const satisfies readonly NetzwerkSchluessel[];

/**
 * Block „IGMG-Netzwerk“ im Fuß (Plan Marktstart P7, K-14): Links zum Dachverband, zu IGMG Reisen, Hasene, dem
 * IGMG-Gebetskalender für Wetzlar und dem Kinderclub, dazu „Mehr über die IGMG“ auf `/igmg`. Nur Links – keine Bilder,
 * keine Anfrage beim Aufruf. Adressen und Zielsprache aus dem Netzwerk-Verzeichnis (`netzwerkZiel`); weicht die Sprache
 * des Ziels von der Seite ab (Rückfall auf Deutsch, Kinderclub nur Türkisch), steht das Sprachkürzel sichtbar am Link,
 * `hrefLang` nennt die Zielsprache und der Linkname den ausgeschriebenen Hinweis (sichtbarer Text vorn, MUSTER §4).
 * Server-Komponente ohne Client-Code (K-12). Überschrift und Linkklasse kommen aus dem Fuß, damit alle Spalten gleich sind.
 * Am Telefon eingeklappt (`Klappe`): Die Überschrift ist dort der Griff, darüber steht sie erst ab 768 px (`fuss-kopf`).
 */
export async function FussNetzwerk({
  ueberschrift,
  linkKlasse,
  vorabladen = true,
}: {
  ueberschrift: (titel: string) => ReactNode;
  linkKlasse: string;
  /** false im Lernbereich (anderes Wurzel-Layout): kein Vorabladen */
  vorabladen?: boolean;
}) {
  const sprache = (await getLocale()) as Locale;
  const t = await getTranslations('dachverband');
  const texte = { aufDeutsch: t('aufDeutsch'), aufTuerkisch: t('aufTuerkisch') };
  const titel = t('netzwerk.titel');
  return (
    <nav aria-label={titel} data-fuss="netzwerk" className="flex flex-col md:flex-row md:items-baseline md:gap-x-7">
      <div className="fuss-kopf">{ueberschrift(titel)}</div>
      <Klappe titel={ueberschrift(titel)}>
        <ul className="flex flex-wrap gap-x-6">
          {FUSS_NETZWERK.map((schluessel) => {
            const ziel = netzwerkZiel(schluessel, sprache);
            const label = t(`netzwerk.links.${schluessel}`);
            const kuerzel = ziel.rueckfall ? t(`netzwerk.kuerzel.${ziel.zielSprache}`) : undefined;
            const hinweis = sprachHinweis(texte, ziel.zielSprache, sprache);
            const name = kuerzel ? `${label} ${kuerzel}${hinweis ? ` ${hinweis}` : ''}` : label;
            return (
              <li key={schluessel}>
                <a
                  href={ziel.href}
                  hrefLang={ziel.zielSprache}
                  rel="noopener noreferrer"
                  aria-label={`${name}: ${t('externeSeite')}`}
                  className={`${linkKlasse} gap-x-1.5`}
                >
                  <span>{label}</span>
                  {kuerzel ? (
                    // Leerzeichen: sichtbarer Text „Kinderclub TR“ statt „KinderclubTR“ (WCAG 2.5.3, axe `label-content-name-mismatch`);
                    // im Flex-Container ohne Wirkung auf das Bild. inline-block: die Unterstreichung läuft nicht durch das Kürzel
                    <>
                      {' '}
                      <span className="inline-block rounded-sm border border-licht-text/50 px-1 text-16 leading-snug font-bold">
                        {kuerzel}
                      </span>
                    </>
                  ) : null}
                  <ExternalLink aria-hidden className="size-4 shrink-0 text-licht-text-2" />
                </a>
              </li>
            );
          })}
          <li>
            <NextLink href={pfadFuer('/igmg', sprache)} prefetch={vorabladen ? undefined : false} className={linkKlasse}>
              {t('netzwerk.mehr')}
            </NextLink>
          </li>
        </ul>
      </Klappe>
    </nav>
  );
}
