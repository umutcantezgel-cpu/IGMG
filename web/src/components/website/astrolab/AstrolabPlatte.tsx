import { getTranslations } from 'next-intl/server';
import type { CSSProperties } from 'react';
import { qiblaRichtung } from '@/lib/gebetszeiten/berechnung';
import { ladeEinstellung } from '@/server/queries/einstellungen';
import { BILD, Lineal, Platte, Umm } from './Zeichnung';

/** Stehende Scheibe ohne Netz, als Bild für Verweise auf das Astrolabium. Dekorativ. */
export async function AstrolabPlatte({ className }: { className?: string }) {
  const [t, e] = await Promise.all([getTranslations('astrolabium.platte'), ladeEinstellung('gebetszeiten')]);
  return (
    <svg data-licht="yatsi" viewBox={BILD} aria-hidden className={className} style={{ '--as-stunden': '-187deg' } as CSSProperties}>
      <Umm />
      <Platte
        id="as-klein"
        breite={e.breite}
        qibla={qiblaRichtung(e.breite, e.laenge)}
        beschriftung={{ ort: t('ort'), qibla: t('qibla'), nachmittag: t('nachmittag') }}
      />
      <g transform="rotate(38)">
        <Lineal />
      </g>
    </svg>
  );
}
