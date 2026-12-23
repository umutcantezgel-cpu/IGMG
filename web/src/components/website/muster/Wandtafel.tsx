import '@/app/gestaltung/werkstatt.css';
import { getTranslations } from 'next-intl/server';
import { WAENDE_ALLE, wandZeichnung } from '@/lib/ornament/wand';

const ZEITEN = ['imsak', 'gunes', 'ogle', 'ikindi', 'aksam', 'yatsi'] as const;
/** Sichtbare Breite eines Felds in Zeichnungseinheiten (Höhe 400) */
const FELD = 420;

/**
 * „Ein Himmel, vier Wände“ (ADR 0055): die Wand jedes Bereichs in den Farben aller sechs Gebetszeiten. Gezeichnet wird jede
 * Wand einmal; die Felder rufen sie nur auf und geben ihre Farben (`data-licht`) dazu. Die Spalte der laufenden Zeit trägt
 * einen Stern.
 */
export async function Wandtafel() {
  const [t, tl] = await Promise.all([getTranslations('muster.waende'), getTranslations('leiste')]);
  const waende = WAENDE_ALLE.map((name) => ({ name, w: wandZeichnung(name) }));
  return (
    <section aria-labelledby="waende-titel" className="pt-abschnitt">
      <svg aria-hidden="true" className="absolute size-0">
        <defs>
          {waende.map(({ name, w }) => (
            <g key={name} id={`wand-${name}`}>
              {w.farben.map(([farbe, d], i) => (
                <path key={i} d={d} style={{ fill: farbe, stroke: farbe }} strokeWidth="0.8" />
              ))}
              <path d={w.linien} fill="none" strokeWidth="1.8" strokeLinejoin="round" style={{ stroke: 'var(--licht-linie)' }} />
            </g>
          ))}
        </defs>
      </svg>
      <div className="mx-auto grid max-w-(--container-inhalt) gap-x-16 gap-y-4 px-4 pb-10 md:px-8 md:pb-14 lg:grid-cols-2 lg:items-end">
        <h2 id="waende-titel" className="text-display-1 font-bold text-balance">
          {t('titel')}
        </h2>
        <p className="max-w-text text-20 leading-einleitung text-pretty">{t('text')}</p>
      </div>
      <ul aria-label={t('zeiten')} className="grid grid-cols-6 border-b-2 border-tinte">
        {ZEITEN.map((z) => (
          <li
            key={z}
            data-spalte={z}
            className="wandtafel-zeit flex flex-col items-center justify-end gap-2 pb-3 text-16 font-bold md:text-20"
          >
            <span className="max-md:[writing-mode:vertical-rl]">{tl(z)}</span>
          </li>
        ))}
      </ul>
      <ul className="flex flex-col gap-1">
        {waende.map(({ name, w }) => (
          <li key={name} className="relative grid grid-cols-6">
            {ZEITEN.map((z) => (
              <div key={z} data-licht={z} aria-hidden="true" className="aspect-[1/1.6] overflow-clip bg-licht-1 md:aspect-[1.05]">
                <svg viewBox={`0 0 ${FELD} 400`} preserveAspectRatio="xMidYMid slice" className="block size-full">
                  {Array.from({ length: Math.ceil(FELD / w.breite) + 1 }, (_, i) => (
                    <use key={i} href={`#wand-${name}`} x={(i * w.breite).toFixed(1)} />
                  ))}
                </svg>
              </div>
            ))}
            <p className="flex items-baseline gap-3 px-4 pt-6 pb-2 text-18 leading-snug max-md:order-first max-md:col-span-6 md:absolute md:bottom-0 md:left-0 md:flex-col md:gap-0 md:bg-papier md:pt-3 md:pr-8 md:pb-0 md:pl-8">
              <strong className="font-display text-24 leading-tight md:text-36">{t(`${name}.bereich`)}</strong>
              {t(`${name}.stern`)}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
