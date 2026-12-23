import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { SpendenInhalt } from '@/components/website/spenden/SpendenInhalt';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { spendenAnsicht } from '@/lib/spenden/ansicht';
import { ladeEinstellung } from '@/server/queries/einstellungen';

export const ensureStatic = 'navigation';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('seo.spenden');
  return metadatenFuer({ pfad: '/spenden', titel: t('titel'), beschreibung: t('beschreibung') });
}

/**
 * Spenden (AUFTRAG 3.10, MN-13): Bankverbindung aus der Einstellung „spenden“, Spendenzwecke und je Zweck ein statischer
 * GiroCode (EPC-QR, ohne Betrag). Kein Zahlungsdienst – die Banking-App öffnet die Überweisung. Der Kopf ist der
 * Spendenstein (`SpendenKopf`), nicht die Bankverbindung. Ohne gültige IBAN (Prüfziffer) folgt der Weg zur Gemeinde, die sie
 * gern nennt, mit Link zur Kontaktseite – keine Bankdaten, kein QR-Code, keine Platzhalter „[…]“. Statisch; Änderungen in der Verwaltung erneuern den Tag
 * „einstellungen“. Unter beiden Zweigen (auch ohne IBAN) der Kasten „Weltweit helfen mit Hasene“ mit der Erklärung zu Zakat,
 * Fitra und Kurban (Plan Marktstart P7): Spenden an den Dachverband, ausdrücklich nicht an die Gemeinde – ohne GiroCode und
 * ohne Feld in der Einstellung; die Fitra nimmt zusätzlich auch die Gemeinde entgegen (E-046 Nr. 1).
 */
export default async function SpendenSeite() {
  const [t, tk, einstellung] = await Promise.all([getTranslations('spenden'), getTranslations('kopf'), ladeEinstellung('spenden')]);
  return (
    <Seitenrahmen bereich="moschee" seite="spenden" sprachZiel="/spenden" pfad={[{ label: tk('moschee') }, { label: t('titel') }]}>
      <SpendenInhalt ansicht={spendenAnsicht(einstellung, t('allgemeinZweck'))} />
    </Seitenrahmen>
  );
}
