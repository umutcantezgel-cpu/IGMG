import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Koffer } from '@/components/website/koffer/Koffer';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { metadatenFuer } from '@/lib/seo/metadaten';

export const ensureStatic = 'navigation';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('koffer');
  return metadatenFuer({ pfad: '/zehn-fragen', titel: t('titel'), beschreibung: t('metaBeschreibung') });
}

/**
 * Zehn Fragen an die Älteren (Welle 24): Enkel und Großeltern öffnen zusammen einen Koffer. Was sie notieren, bleibt auf dem Gerät,
 * bis sie es selbst drucken oder der Gemeinde geben. Der Weg hierher steht am Ende von „Über uns“.
 */
export default async function ZehnFragen() {
  const [t, tk] = await Promise.all([getTranslations('koffer'), getTranslations('kopf')]);
  return (
    <Seitenrahmen
      bereich="moschee"
      seite="zehn-fragen"
      sprachZiel="/zehn-fragen"
      pfad={[{ label: tk('ueberUns'), ziel: '/ueber-uns' }, { label: t('titel') }]}
    >
      <Koffer />
    </Seitenrahmen>
  );
}
