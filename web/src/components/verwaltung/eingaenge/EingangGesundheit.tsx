'use client';

import { useTranslations } from 'next-intl';
import { Kafes } from '@/components/verwaltung/lernen/Kafes';
import { zeigeEingangGesundheit } from '@/server/actions/eingaenge';

/** Gesundheitsangabe einer Voranmeldung hinter dem Gitter: Die Seite sagt nur, dass etwas eingetragen ist (wie bei den Lernenden). */
export function EingangGesundheit({ id }: { id: string }) {
  const t = useTranslations('verwaltung.schuelertabelle.detail');
  return (
    <div className="flex flex-col gap-2">
      <p>{t('gesundheitVorhanden')}</p>
      <Kafes
        name={t('gesundheitName')}
        anzeigen={t('gesundheitAnzeigen')}
        anzeigenLabel={t('gesundheitAnzeigenLabel')}
        hinweis={t('gesundheitHinweis')}
        fehlertext={t('gesundheitFehler')}
        hole={() => zeigeEingangGesundheit(id)}
      />
    </div>
  );
}
