import { ArrowUpRight, ExternalLink } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import type { Locale } from '@/i18n/routing';
import { netzwerkZiel, type NetzwerkSchluessel } from '@/lib/dachverband/netzwerk';
import { waehle } from '@/lib/i18n/inhalt';
import { cn } from '@/lib/utils';
import type { Verweis } from '@/lib/validierung/url';

/** Ein Eintrag: Schlüssel aus dem IGMG-Netzwerk (Texte aus `dachverband.ziele`) oder ein gepflegter Verweis (Seiteninhalt). */
export type VerweisEintrag = NetzwerkSchluessel | Verweis;

type Zeile = {
  schluessel: string;
  href: string;
  zielSprache: Locale;
  titel: { text: string; lang?: 'de' };
  beschreibung?: { text: string; lang?: 'de' };
};

const istNetzwerk = (e: VerweisEintrag): e is NetzwerkSchluessel => typeof e === 'string';

/**
 * Liste externer Verweise zum Dachverband (Plan Marktstart, K-14): nur Links, keine Bilder, keine Anfragen beim Aufruf.
 * Server-Komponente ohne Client-JavaScript (K-12). Jeder Link nennt die Sprache des Ziels (`hrefLang`); weicht sie von der
 * Seitensprache ab, steht der Hinweis sichtbar daneben („(auf Deutsch)“, „(auf Türkisch)“). Linkname mit Kontext nach
 * MUSTER §4 (sichtbarer Text vorn), Klickziel 48 px. Gepflegte Verweise fallen je Feld sichtbar auf Deutsch zurück (K-02).
 * Mit Beschreibung ein Register mit kräftigen Linien, die ganze Zeile ist der Link (ADR 0055); ohne Beschreibung ein
 * Textlink je Zeile.
 */
export async function Verweisliste({
  eintraege,
  mitBeschreibung = true,
  ton = 'hell',
  wisch = false,
  className,
}: {
  eintraege: readonly VerweisEintrag[];
  mitBeschreibung?: boolean;
  /** `flaeche`: auf satter Glasur – Schrift, Linien und Pfeile in der Schriftfarbe der Fläche */
  ton?: 'hell' | 'flaeche';
  /** lange Listen: am Telefon ein Register zum Blättern, drei Zeilen je Spalte (`haus-wisch` in `gestaltung/haus.css`) */
  wisch?: boolean;
  className?: string;
}) {
  const sprache = (await getLocale()) as Locale;
  const t = await getTranslations('dachverband');
  const flaeche = ton === 'flaeche';
  const hinweis: Partial<Record<Locale, string>> = { de: t('aufDeutsch'), tr: t('aufTuerkisch'), en: t('aufEnglisch') };

  const zeilen: Zeile[] = eintraege.map((e, i) => {
    if (istNetzwerk(e)) {
      const ziel = netzwerkZiel(e, sprache);
      return {
        schluessel: e,
        href: ziel.href,
        zielSprache: ziel.zielSprache,
        titel: { text: t(`ziele.${e}.titel`) },
        beschreibung: { text: t(`ziele.${e}.beschreibung`) },
      };
    }
    const titel = waehle(e.titel, sprache);
    const beschreibung = e.beschreibung ? waehle(e.beschreibung, sprache) : undefined;
    const eigene = e.url[sprache];
    return {
      schluessel: `verweis-${i}`,
      href: eigene ?? e.url.de,
      // Ohne eigene Adresse gilt die deutsche Seite
      zielSprache: eigene ? sprache : 'de',
      titel: { text: titel.text, ...(titel.rueckfall ? { lang: 'de' as const } : {}) },
      ...(beschreibung?.text
        ? { beschreibung: { text: beschreibung.text, ...(beschreibung.rueckfall ? { lang: 'de' as const } : {}) } }
        : {}),
    };
  });

  return (
    <ul
      data-zeilen={wisch ? 3 : undefined}
      className={cn(
        wisch && 'haus-wisch',
        'flex flex-col',
        mitBeschreibung && 'border-b-2',
        mitBeschreibung && (flaeche ? 'border-current' : 'border-tinte'),
        className,
      )}
    >
      {zeilen.map((z) => {
        const sprachHinweis = z.zielSprache !== sprache ? hinweis[z.zielSprache] : undefined;
        const sichtbar = sprachHinweis ? `${z.titel.text} ${sprachHinweis}` : z.titel.text;
        const Pfeil = mitBeschreibung ? ArrowUpRight : ExternalLink;
        const pfeil = (
          <Pfeil
            aria-hidden
            className={mitBeschreibung ? cn('absolute top-6 right-1 size-6', !flaeche && 'text-koralle') : 'size-4 shrink-0'}
          />
        );
        return (
          <li
            key={z.schluessel}
            className={cn(
              'flex min-w-0 flex-col',
              mitBeschreibung ? 'group relative border-t-2 py-3 pr-12 transition-colors duration-(--dauer-rueckmeldung)' : 'py-1',
              mitBeschreibung && (flaeche ? 'border-current hover:bg-weiss/10' : 'border-tinte hover:bg-sand'),
            )}
          >
            <a
              href={z.href}
              hrefLang={z.zielSprache}
              rel="noopener noreferrer"
              aria-label={`${sichtbar}: ${t('externeSeite')}`}
              className={cn(
                'inline-flex min-h-12 flex-wrap items-center gap-x-2 self-start font-bold transition duration-(--dauer-rueckmeldung)',
                mitBeschreibung
                  ? 'py-1.5 text-20 leading-tight no-underline after:absolute after:inset-0 md:text-24'
                  : 'underline decoration-2 underline-offset-6',
                flaeche
                  ? 'text-current outline-current hover:text-current'
                  : mitBeschreibung
                    ? 'text-tinte hover:text-tinte'
                    : 'text-gruen-700',
              )}
            >
              <span lang={z.titel.lang}>{z.titel.text}</span>
              {/* Hinweis und Pfeil brechen nur zusammen um */}
              {sprachHinweis ? (
                <span className={cn('inline-flex items-center gap-2 text-16 font-normal', !flaeche && 'text-tinte-2')}>
                  {sprachHinweis}
                  {mitBeschreibung ? null : pfeil}
                </span>
              ) : null}
              {sprachHinweis && !mitBeschreibung ? null : pfeil}
            </a>
            {mitBeschreibung && z.beschreibung ? (
              <p lang={z.beschreibung.lang} className={cn('max-w-text text-18 leading-snug text-pretty', !flaeche && 'text-tinte-2')}>
                {z.beschreibung.text}
              </p>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
