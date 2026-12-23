import { getLocale, getTranslations } from 'next-intl/server';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { DaumenleisteLive } from './DaumenleisteLive';
import { leisteDaten } from './leiste-daten';

/**
 * Daumenleiste am Telefon (ADR 0055): nächstes Gebet, Termine, Koran, Lernen und Menü in Reichweite des Daumens, sobald
 * der Seitenkopf aus dem Bild ist, auf ihren vier Seiten von Anfang an. Das erste Fach zeigt die Zeit statt eines Wortes.
 */
export async function Daumenleiste({ seite }: { seite: string }) {
  const sprache = (await getLocale()) as Locale;
  const [t, { tage, texte }] = await Promise.all([getTranslations('leiste'), leisteDaten()]);
  return (
    <DaumenleisteLive
      tage={tage}
      namen={texte.namen}
      gebetszeiten={{ href: pfadFuer('/gebetszeiten', sprache), hier: seite === 'gebetszeiten', zusatz: t('naechstes') }}
      faecher={[
        { zeichen: 'termine', label: t('daumen.termine'), href: pfadFuer('/veranstaltungen', sprache), hier: seite === 'veranstaltungen' },
        { zeichen: 'koran', label: t('daumen.koran'), href: pfadFuer('/quran', sprache), hier: seite === 'quran' },
        { zeichen: 'lernen', label: t('daumen.lernen'), href: pfadFuer('/lernen', sprache), hier: seite === 'lernen' },
      ]}
      texte={{ name: t('daumen.name'), menue: t('daumen.menue'), gemerkt: t('daumen.gemerkt') }}
    />
  );
}
