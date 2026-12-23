'use client';

import { useTranslations } from 'next-intl';
import type { SeitenStatus } from '@/lib/validierung/seite';
import '@/app/gestaltung/blickfenster.css';

const WERTE = [
  ['entwurf', 'statusEntwurf'],
  ['zur_pruefung', 'statusPruefung'],
  ['veroeffentlicht', 'statusVeroeffentlicht'],
] as const satisfies readonly (readonly [SeitenStatus, string])[];

/**
 * „Als Entwurf speichern | Zur Prüfung geben | Veröffentlichen“ in der Speicherleiste freier Seiten – wie der `StatusSchalter`
 * der Neuigkeiten, mit der Prüfung als dritter Wahl. Wirksam wird sie mit dem Speichern.
 */
export function StandWahl({
  id,
  wert,
  setze,
  darfVeroeffentlichen,
  hinweisId,
  fehler,
}: {
  id: string;
  wert: SeitenStatus;
  setze: (wert: SeitenStatus) => void;
  darfVeroeffentlichen: boolean;
  /** Satz im Formular, der die gewählte Möglichkeit erklärt */
  hinweisId: string;
  fehler?: string;
}) {
  const t = useTranslations('verwaltung.seiten.formular');
  return (
    <fieldset id={id} tabIndex={-1} aria-describedby={fehler ? `${id}-fehler ${hinweisId}` : hinweisId} className="standdrei outline-none">
      <legend className="sr-only">{t('status')}</legend>
      {WERTE.map(([w, text]) => (
        <label key={w} htmlFor={`${id}-${w}`}>
          <input
            id={`${id}-${w}`}
            type="radio"
            name="statusWahl"
            value={w}
            checked={wert === w}
            disabled={w === 'veroeffentlicht' && !darfVeroeffentlichen}
            onChange={() => setze(w)}
          />
          <span>{t(text)}</span>
        </label>
      ))}
      {fehler ? (
        <span id={`${id}-fehler`} className="sr-only">
          {fehler}
        </span>
      ) : null}
    </fieldset>
  );
}
