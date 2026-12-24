import { BookMarked } from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { Abschnitt } from '@/components/mein-bereich/Abschnitt';
import { LesezeichenListe } from '@/components/mein-bereich/LesezeichenListe';
import { MeinBereichRahmen } from '@/components/mein-bereich/MeinBereichRahmen';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { verlangeMeinBereich } from '@/lib/konto/zugang';
import { ladeQuranStand } from '@/server/queries/quran';

/** Je Anfrage gerendert, wartet auf die Sitzung (siehe Layout). */
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('meinBereich.meta');
  return { title: t('lesezeichen') };
}

/**
 * Koran-Lesezeichen (AUFTRAG 3.1): Liste aus dem Gerätespeicher. Ein Abgleich mit dem Konto ist nicht gebaut; die Seite sagt nur,
 * dass die Lesezeichen auf diesem Gerät liegen (Welle 21: nichts versprechen, was fehlt).
 */
export default async function LesezeichenSeite() {
  const sprache = (await getLocale()) as Locale;
  const k = await verlangeMeinBereich(sprache);
  const t = await getTranslations('meinBereich.lesezeichen');
  const { suren } = await ladeQuranStand();
  const namen = Object.fromEntries(suren.map((s) => [s.nr, s.nameAr]));
  return (
    <MeinBereichRahmen
      konto={k}
      aktuell="lesezeichen"
      titel={t('titel')}
      untertitel={t('untertitel')}
      sprachZiel="/mein-bereich/lesezeichen"
    >
      <Abschnitt id="liste" Icon={BookMarked} titel={t('listeTitel')} text={t('lokal')}>
        <LesezeichenListe
          sureLink={pfadFuer({ pathname: '/quran/[sure]', params: { sure: '__SURE__' } }, sprache)}
          quranLink={pfadFuer('/quran', sprache)}
          namen={namen}
        />
      </Abschnitt>
    </MeinBereichRahmen>
  );
}
