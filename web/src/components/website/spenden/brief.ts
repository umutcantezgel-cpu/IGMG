import { getLocale, getTranslations } from 'next-intl/server';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import type { Brief } from '@/lib/formulare/mitgebracht';

/** Der vorbereitete Brief an die Gemeinde und die Adresse des Formulars, solange keine Bankverbindung hinterlegt ist */
export async function spendenbrief(): Promise<{ brief: Brief; href: string }> {
  const [t, sprache] = await Promise.all([getTranslations('spenden.brief'), getLocale()]);
  return {
    brief: { betreff: t('betreff'), text: t('text'), muenze: true },
    href: pfadFuer({ pathname: '/kontakt', hash: 'nachricht' }, sprache as Locale),
  };
}
