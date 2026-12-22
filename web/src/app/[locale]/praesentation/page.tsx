import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Praesentation, type SpielerTexte, type StartTexte } from '@/components/praesentation/Praesentation';
import { LichtDerZeit } from '@/components/website/LichtDerZeit';
import { Himmel } from '@/components/website/ornament/Himmel';
import { ablauf, minuten, PRAESENTATION_SPRACHEN, type PraesentationsSprache } from '@/lib/praesentation/drehbuch';
import { vorfuehrung } from '@/lib/vorfuehrung/modus';

export const ensureStatic = 'navigation';

/** Nicht für Suchmaschinen: Die Vorstellung ist ein Werkzeug für Videocalls, keine Inhaltsseite. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('praesentation');
  return { title: t('metaTitel'), robots: { index: false, follow: false } };
}

/**
 * Selbstpräsentation (ADR 0053): Die Website stellt sich in einem Videocall selbst vor – auf Deutsch oder Türkisch, mit
 * künstlicher Stimme aus dem eigenen Sprachdienst. Statisch: Ablauf, Tonspur und Texte stehen beim Bau fest. In der
 * Vorführung (Testzugang, ADR 0052) zeigt sie auch Verwaltung und „Mein Bereich“, sonst nur öffentliche Seiten.
 */
export default async function PraesentationSeite() {
  const t = await getTranslations('praesentation.start');
  // Sprachnamen in der Sprache selbst („Deutsch“, „Türkçe“) – dieselben Schlüssel wie die Sprachwahl der Website
  const sprachnamen = await getTranslations('sprachwahl');
  const mitTestzugang = vorfuehrung();
  const ablaeufe = {
    de: ablauf('de', { vorfuehrung: mitTestzugang }),
    tr: ablauf('tr', { vorfuehrung: mitTestzugang }),
  };

  const start: StartTexte = {
    kicker: t('kicker'),
    titel: t('titel'),
    einleitung: t('einleitung'),
    waehlen: t('waehlen'),
    starten: t('starten'),
    vorbereitungTitel: t('vorbereitungTitel'),
    vorbereitung: [t('vorbereitung1'), t('vorbereitung2'), t('vorbereitung3')],
    kiHinweis: t('kiHinweis'),
    // Nur die Vorführung zeigt die Testversion mit Beispieldaten; mit echter Datenbank stimmte der Satz nicht
    testHinweis: mitTestzugang ? t('testHinweis') : '',
    ohneTon: t('ohneTon'),
    klick: t('klick'),
    sprachen: Object.fromEntries(
      PRAESENTATION_SPRACHEN.map((s) => [
        s,
        {
          name: sprachnamen(s),
          dauer: t('minuten', { minuten: minuten(ablaeufe[s]) }),
          ohneTon: !ablaeufe[s].some((schritt) => schritt.ton),
        },
      ]),
    ) as StartTexte['sprachen'],
  };

  const spieler = Object.fromEntries(
    await Promise.all(PRAESENTATION_SPRACHEN.map(async (s) => [s, await spielerTexte(s, ablaeufe[s])] as const)),
  ) as Record<PraesentationsSprache, SpielerTexte>;

  return (
    <>
      <LichtDerZeit />
      <Praesentation
        ablaeufe={ablaeufe}
        start={start}
        spieler={spieler}
        himmel={<Himmel id="praesentation" reihen={[1, 2, 3, 4, 5, 6, 7]} auslauf="himmel-auslauf" />}
      />
    </>
  );
}

async function spielerTexte(sprache: PraesentationsSprache, schritte: ReturnType<typeof ablauf>): Promise<SpielerTexte> {
  const t = await getTranslations({ locale: sprache, namespace: 'praesentation' });
  const titel: string[] = [];
  for (const s of schritte) titel[s.kapitel] = s.kapitelTitel;
  return {
    rahmenTitel: t('spieler.rahmenTitel'),
    kapitel: titel.map((name, i) => `${t('spieler.kapitel', { nummer: i + 1, gesamt: titel.length })} · ${name}`),
    anhalten: t('spieler.anhalten'),
    fortsetzen: t('spieler.fortsetzen'),
    weiter: t('spieler.weiter'),
    zurueck: t('spieler.zurueck'),
    beenden: t('spieler.beenden'),
    untertitel: t('spieler.untertitel'),
    vollbild: t('spieler.vollbild'),
    laedt: t('spieler.laedt'),
    kiMarke: t('spieler.kiMarke'),
    angehalten: t('spieler.angehalten'),
    steuerung: t('spieler.steuerung'),
    ende: {
      titel: t('ende.titel'),
      text: t('ende.text'),
      nochmal: t('ende.nochmal'),
      andereSprache: t('ende.andereSprache'),
      zurWebsite: t('ende.zurWebsite'),
      websiteZiel: sprache === 'tr' ? '/tr' : '/',
    },
  };
}
