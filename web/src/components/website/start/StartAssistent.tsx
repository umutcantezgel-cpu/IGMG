import { getLocale, getTranslations } from 'next-intl/server';
import { routing, type Locale } from '@/i18n/routing';
import { ablauf, minuten, PRAESENTATION_SPRACHEN } from '@/lib/praesentation/drehbuch';
import { vorfuehrung } from '@/lib/vorfuehrung/modus';
import { Assistent } from './Assistent';

/**
 * Texte und Ziele des Assistenten vom Server (Client-Code ohne next-intl, K-12). Nur in der Vorführung (ADR 0052): Im
 * echten Betrieb mit Datenbank erscheint auf der Startseite kein Assistent. Die Präsentation behält die Sprache der
 * Seite für ihre Bedienung; gewählt wird nur die Sprache der Stimme.
 */
export async function StartAssistent() {
  if (!vorfuehrung()) return null;
  const locale = (await getLocale()) as Locale;
  const [t, ts, sprachnamen] = await Promise.all([
    getTranslations('praesentation.assistent'),
    getTranslations('praesentation.start'),
    getTranslations('sprachwahl'),
  ]);
  const basis = locale === routing.defaultLocale ? '' : `/${locale}`;
  return (
    <Assistent
      texte={{
        kicker: t('kicker'),
        titel: t('titel'),
        text: t('text'),
        waehlen: t('waehlen'),
        ton: t('ton'),
        schliessen: t('schliessen'),
        sprachen: PRAESENTATION_SPRACHEN.map((s) => ({
          sprache: s,
          name: sprachnamen(s),
          dauer: ts('minuten', { minuten: minuten(ablauf(s, { vorfuehrung: true })) }),
          ziel: `${basis}/praesentation?start=${s}`,
        })),
      }}
    />
  );
}
