import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { AnzeigeLive } from '@/components/website/anzeige/AnzeigeLive';
import { anzeigeTexte } from '@/components/website/anzeige/texte';
import { Bild } from '@/components/website/Bild';
import { LichtDerZeit } from '@/components/website/LichtDerZeit';
import { Himmel } from '@/components/website/ornament/Himmel';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { ladeAnzeige } from '@/server/queries/anzeige';
import { ladeGebetszeitenFenster } from '@/server/queries/gebetszeiten';

export const ensureStatic = 'navigation';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('anzeige');
  // Ohne Beschreibung erbte die Seite die Beschreibung des Layouts; die Überschrift beschreibt den Inhalt. Vollbild für den
  // Bildschirm der Moschee, eine dünne Dublette von /gebetszeiten: nie im Suchindex, Links bleiben verfolgbar (ADR 0049)
  const meta = await metadatenFuer({ pfad: '/gebetszeiten/anzeige', titel: t('titel'), beschreibung: t('ueberschrift') });
  return { ...meta, robots: { index: false, follow: true } };
}

/**
 * Gebetszeiten-Anzeige für den Bildschirm in der Moschee (Blatt S03, K-08, Laufbuch D-12): eigene Vollbild-Ansicht
 * ohne Website-Rahmen. Deutsch und Türkisch wechseln sich wie im Design ab; Englisch bleibt englisch.
 * Folien, Iqama und Freitagsmodus aus der Verwaltung › Anzeige (AUFTRAG 3.10) und das Programm aus Terminen und besonderen
 * Tagen stecken statisch in der Seite (Tag `anzeige`); die Anzeige holt danach alle fünf Minuten `/api/anzeige` und läuft
 * ohne Netz weiter.
 */
export default async function AnzeigeSeite() {
  const sprache = (await getLocale()) as Locale;
  const [fenster, anzeige, de, tr, en] = await Promise.all([
    ladeGebetszeitenFenster(),
    ladeAnzeige(),
    anzeigeTexte('de'),
    anzeigeTexte('tr'),
    anzeigeTexte('en'),
  ]);
  return (
    <>
      <LichtDerZeit />
      <AnzeigeLive
        tage={fenster.tage}
        texte={{ de, tr, en }}
        sprachen={sprache === 'en' ? ['en'] : sprache === 'tr' ? ['tr', 'de'] : ['de', 'tr']}
        berechnet={fenster.quelle === 'berechnet' && !fenster.bestaetigt}
        zurueckHref={pfadFuer('/gebetszeiten', sprache)}
        anzeige={anzeige}
        logo={<Bild src="/bilder/logos/logo-igmg-wetzlar.png" alt="" width={40} height={40} className="size-10" preload />}
        himmel={
          <Himmel
            id="anzeige"
            sonne="breit"
            kante="var(--color-gruen-950)"
            auslauf="himmel-auslauf-horizont"
            className="himmel-wandert -z-10"
          />
        }
      />
    </>
  );
}
