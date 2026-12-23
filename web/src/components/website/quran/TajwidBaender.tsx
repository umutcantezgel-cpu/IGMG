import { ArrowDown } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { TAJWID_FAMILIEN, type TajwidFamilie } from '@/lib/quran/tajwid';

const FLAECHE: Record<TajwidFamilie, string> = {
  ghunna: 'bg-tajwid-ghunna',
  ikhfa: 'bg-tajwid-ikhfa',
  iqlab: 'bg-tajwid-iqlab',
  qalqala: 'bg-tajwid-qalqala',
  madd: 'bg-tajwid-madd',
  stumm: 'bg-tajwid-stumm',
};

/** Ein Rapport der Linie je Familie, 48 × 32 Einheiten: dieselben Muster wie unter den Buchstaben im Leser (.tj-…). */
const LINIE: Record<TajwidFamilie, ReactNode> = {
  ghunna: <path d="M0 16q12-20 24 0t24 0" strokeWidth={5} />,
  ikhfa: <path d="M12 16h.01M36 16h.01" strokeWidth={9} strokeLinecap="round" />,
  iqlab: <path d="M0 10h48M0 22h48" strokeWidth={4} />,
  qalqala: <path d="M8 16h32" strokeWidth={6} />,
  madd: <path d="M0 16h48" strokeWidth={12} />,
  stumm: <path d="M17 16h14" strokeWidth={6} />,
};

/**
 * Kopfbild der Tajwid-Seite (ADR 0055): sechs Bänder über die ganze Breite, jedes in der Farbe seiner Familie, die Linie
 * läuft groß hindurch wie auf einem Notenblatt. Legende und Inhaltsverzeichnis in einem: Jedes Band springt zu seinen
 * Regeln. Name und Muster stehen als Wort dabei (WCAG 1.4.1).
 */
export async function TajwidBaender({ anzahl }: { anzahl: Record<string, number> }) {
  const t = await getTranslations('quranSeite');
  return (
    <ul className="flex flex-col">
      {TAJWID_FAMILIEN.map((f) => (
        <li key={f} className={FLAECHE[f]}>
          <a href={`#familie-${f}`} className="group block text-weiss no-underline -outline-offset-6 outline-weiss hover:text-weiss">
            <span className="mx-auto grid max-w-(--container-inhalt) grid-cols-[minmax(0,1fr)_auto] items-center gap-x-8 gap-y-1 px-4 py-4 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)_auto] md:px-8 md:py-6">
              <span className="flex flex-col">
                <span className="font-display text-display-2 font-bold">{t(`familien.${f}`)}</span>
                <span className="text-18">
                  {t(`muster.${f}`)} · {t('tajwidSeite.regeln', { anzahl: anzahl[f] ?? 0 })}
                </span>
              </span>
              <svg aria-hidden="true" className="h-8 w-full max-md:order-last max-md:col-span-2">
                <defs>
                  <pattern id={`tajwid-linie-${f}`} width="48" height="32" patternUnits="userSpaceOnUse">
                    <g fill="none" stroke="currentColor">
                      {LINIE[f]}
                    </g>
                  </pattern>
                </defs>
                <rect width="100%" height="32" fill={`url(#tajwid-linie-${f})`} />
              </svg>
              <span className="grid size-12 place-items-center rounded-pill border-2 border-weiss transition-colors duration-(--dauer-rueckmeldung) group-hover:bg-weiss group-hover:text-tinte md:size-14">
                <ArrowDown aria-hidden className="size-6" />
              </span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
