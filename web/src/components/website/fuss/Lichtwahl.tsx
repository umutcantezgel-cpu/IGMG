import { getTranslations } from 'next-intl/server';

const WAHLEN = ['aus', 'an', 'himmel'] as const;

/**
 * Tag, Nacht oder „Nacht ab Isha“ (ADR 0056) im Fuß: drei kleine Bogenfenster mit dem Himmel, den sie einschalten. Ohne
 * Browser-Code: Das Skript aus `LichtDerZeit` hört auf `data-nachtwahl` und schreibt die Wahl an das <html>; Hervorhebung
 * und das vorgelesene „ausgewählt“ hängen im CSS daran (`gestaltung/nacht.css`).
 */
export async function Lichtwahl() {
  const t = await getTranslations('fuss.ansicht');
  return (
    <div role="group" aria-label={t('titel')} className="lichtwahl flex flex-wrap gap-x-1 max-md:-ml-1.5">
      {WAHLEN.map((w) => (
        <button
          key={w}
          type="button"
          data-nachtwahl={w}
          className="inline-flex min-h-12 druck cursor-pointer items-center gap-2 px-1.5 text-16 whitespace-nowrap text-licht-text outline-licht-text md:min-h-10 md:px-2.5"
        >
          <span aria-hidden className="lichtwahl-fenster tor-kiel" />
          <span className="lichtwahl-name">{t(w)}</span>
          <span className="lichtwahl-an sr-only">{t('gewaehlt')}</span>
        </button>
      ))}
    </div>
  );
}
