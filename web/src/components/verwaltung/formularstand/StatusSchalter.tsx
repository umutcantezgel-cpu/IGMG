'use client';

import { useTranslations } from 'next-intl';

const WERTE = ['entwurf', 'veroeffentlicht'] as const;

/**
 * „Entwurf | Auf der Website“ in der Speicherleiste (Feld `status`): zwei Radiofelder, unter denen eine dunkle Fläche gleitet.
 * Wirksam wird die Wahl mit dem Speichern, wie bei jedem anderen Feld.
 */
export function StatusSchalter({
  id,
  wert,
  fehler,
  hinweisId,
}: {
  id: string;
  wert: string;
  fehler?: string;
  /** Kennung eines Hinweises im Formular, der zum Veröffentlichen gehört */
  hinweisId?: string;
}) {
  const t = useTranslations('verwaltung.editor.stand');
  const beschreibung = [hinweisId, fehler ? `${id}-fehler` : null].filter(Boolean).join(' ') || undefined;
  return (
    <fieldset id={id} tabIndex={-1} aria-describedby={beschreibung} className="standwahl outline-none">
      <legend className="sr-only">{t('status')}</legend>
      {WERTE.map((w) => (
        <input
          key={w}
          type="radio"
          name="status"
          value={w}
          defaultChecked={(wert === 'veroeffentlicht') === (w === 'veroeffentlicht')}
          aria-label={t(w)}
        />
      ))}
      <span aria-hidden className="standwahl-flaeche" />
      {WERTE.map((w) => (
        <span key={w} aria-hidden>
          {t(w)}
        </span>
      ))}
      {fehler ? (
        <span id={`${id}-fehler`} className="sr-only">
          {fehler}
        </span>
      ) : null}
    </fieldset>
  );
}
