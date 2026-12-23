import { X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

/**
 * Vorschau neben einem Formular. Auf dem Rechner klebt sie rechts daneben, auf schmalen Schirmen ist dasselbe Element ein
 * Popover, das der Knopf „Ansehen“ der Speicherleiste öffnet (`SpeicherBalken`, Eigenschaft `vorschau`).
 */
export function Vorschaublatt({ id, children }: { id: string; children: ReactNode }) {
  const t = useTranslations('verwaltung.editor.stand');
  return (
    <aside id={id} popover="auto" aria-labelledby={`${id}-titel`} className="vorschaublatt">
      <div className="flex min-h-12 items-center justify-between gap-3">
        <h2 id={`${id}-titel`} className="font-text text-18 font-bold tracking-normal">
          {t('vorschau')}
        </h2>
        <button
          type="button"
          popoverTarget={id}
          popoverTargetAction="hide"
          className="vorschau-zu inline-flex size-12 cursor-pointer items-center justify-center rounded-pill hover:bg-gruen-50"
        >
          <X aria-hidden className="size-6" />
          <span className="sr-only">{t('schliessen')}</span>
        </button>
      </div>
      {children}
    </aside>
  );
}
