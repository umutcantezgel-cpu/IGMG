import '@/app/gestaltung/handbuch.css';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';
import { Blattband } from '@/components/handbuch/Blattband';

/**
 * Stoffband „So geht das“ im Kopf einer Verwaltungsseite: hängt immer an derselben Stelle, oben rechts am Hauptbereich. Auf der
 * Übersicht sind dort Gebetszeiten und Kalenderblatt; da hängt es am Brett der Startbühne (`amBrett`).
 */
export async function HilfeBand({ amBrett = false }: { amBrett?: boolean }) {
  const t = await getTranslations('verwaltung.hilfe.blatt');
  const band = (
    <Suspense>
      <Blattband regal="/verwaltung/hilfe" text={t('band')} />
    </Suspense>
  );
  return amBrett ? <div className="hb-brettband">{band}</div> : band;
}
