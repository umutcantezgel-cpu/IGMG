import { getTranslations } from 'next-intl/server';
import { QuranWeiter } from '@/components/website/quran/QuranWeiter';
import type { HadithBuchKurz } from '@/server/queries/hadith';
import { BuchStern } from './BuchStern';

/**
 * Blättern zwischen den Büchern am Ende der Buchseite: dieselbe Fläche wie im Koran-Leser (`QuranWeiter`), mit dem Titel
 * der Quelle (Englisch) und der Nummer im goldenen Stern. Fehlt eine Seite (Buch 1, letztes Buch), entfällt sie.
 */
export async function BuchBlaettern({ vorher, naechstes }: { vorher: HadithBuchKurz | null; naechstes: HadithBuchKurz | null }) {
  const t = await getTranslations('hadith');
  const ziel = (b: HadithBuchKurz) => ({ pathname: '/hadith/bukhari/[buch]' as const, params: { buch: String(b.nr) } });
  return (
    <QuranWeiter
      label={t('buch.blaettern')}
      vorher={
        vorher
          ? { ziel: ziel(vorher), text: `${t('buch.vorher')} · ${t('bukhari.buch', { nr: vorher.nr })}`, name: vorher.titelEn, lang: 'en' }
          : null
      }
      naechste={
        naechstes
          ? {
              ziel: ziel(naechstes),
              text: `${t('buch.naechstes')} · ${t('bukhari.buch', { nr: naechstes.nr })}`,
              name: naechstes.titelEn,
              lang: 'en',
              morph: `hb-${naechstes.nr}`,
              zeichen: <BuchStern nr={naechstes.nr} />,
            }
          : null
      }
    />
  );
}
