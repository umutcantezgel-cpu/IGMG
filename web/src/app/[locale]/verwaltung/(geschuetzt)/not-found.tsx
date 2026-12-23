import { getTranslations } from 'next-intl/server';
import NextLink from 'next/link';
import { knopfBuehne } from '@/components/website/fehler/knopf';
import { Zustandsbuehne } from '@/components/website/fehler/Zustandsbuehne';

/** Seite nicht gefunden in der Verwaltung: Hülle und Navigation bleiben stehen (ADR 0055, Bühne wie auf der Website). */
export default async function NichtGefunden() {
  const t = await getTranslations('verwaltung.nichtDa');
  return (
    <div className="overflow-clip rounded-lg">
      <Zustandsbuehne kennung={t('kennung')} titel={t('titel')} text={t('text')} luecke>
        <NextLink href="/verwaltung" className={knopfBuehne}>
          {t('uebersicht')}
        </NextLink>
      </Zustandsbuehne>
    </div>
  );
}
