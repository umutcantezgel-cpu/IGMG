'use client';

import { Eye, Save } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { uhrzeitNackt } from '@/lib/i18n/format';
import { useUngespeichert, type Formstand } from './formularstand/useFormstand';
import { useLeistenAbstand } from './speicherleiste';

export type SpeicherStand = {
  formstand: Formstand;
  /** Den Eintrag gibt es noch nicht: Bis zum Anlegen ist nichts gespeichert */
  neu?: boolean;
  laeuft: boolean;
  /** Zeitpunkt der letzten Speicherung auf dieser Seite (Antwort der Server Action) */
  gespeichert?: number;
  /** Letzte Änderung laut Datenbank (ISO), solange hier noch nicht gespeichert wurde */
  zuletzt?: string;
  /** Satz für die Ansage nach dem Speichern */
  ansage: string;
};

const TAG = new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', day: 'numeric', month: 'short' });

/** Achtstern mit Wort: gold „Noch nicht gespeichert“, grün „Gespeichert, 11:40“. Die Ansage kommt nur nach dem Speichern. */
function Standzeichen({ formstand, neu = false, laeuft, gespeichert, zuletzt, ansage }: SpeicherStand) {
  const t = useTranslations('verwaltung.editor.stand');
  const geaendert = useUngespeichert(formstand);
  const offen = laeuft || geaendert || (neu && !gespeichert);
  const am = zuletzt ? new Date(zuletzt) : null;
  const wort = laeuft
    ? t('laeuft')
    : offen
      ? t('offen')
      : gespeichert
        ? t('gespeichert', { zeit: uhrzeitNackt(new Date(gespeichert), 'de') })
        : am
          ? t('gespeichertAm', { tag: TAG.format(am), zeit: uhrzeitNackt(am, 'de') })
          : t('unveraendert');
  return (
    <>
      <p className="speicherstand" data-offen={offen || undefined}>
        <span key={offen ? 'offen' : `fest-${gespeichert ?? 0}`} aria-hidden className="statusstern speicherstern" />
        <span>{wort}</span>
      </p>
      <span role="status" className="sr-only">
        {gespeichert && !laeuft ? <span key={gespeichert}>{ansage}</span> : null}
      </span>
    </>
  );
}

/**
 * Knopf zum Speichern. Während des Speicherns bleibt er fokussierbar (`aria-disabled` statt `disabled`): Ein gesperrter Knopf
 * verliert den Fokus, und wer mit der Tastatur schreibt, stünde danach am Seitenanfang.
 */
export function Speicherknopf({ laeuft, children }: { laeuft: boolean; children: ReactNode }) {
  return (
    <Button
      type="submit"
      aria-disabled={laeuft || undefined}
      onClick={(e) => {
        if (laeuft) e.preventDefault();
      }}
      className="aria-disabled:cursor-progress"
    >
      <Save aria-hidden />
      {children}
    </Button>
  );
}

/**
 * Speicherleiste der langen Editoren: bleibt unten im Blick, der Fokus wird nie von ihr verdeckt (`useLeistenAbstand`). Mit
 * `stand` sagt sie links, ob gespeichert ist; daneben steht der `schalter` (Entwurf | Auf der Website). `vorschau` ist die Kennung
 * eines `Vorschaublatt`: Wo es nicht neben dem Formular Platz hat, öffnet es der Knopf „Ansehen“.
 */
export function SpeicherBalken({
  children,
  stand,
  schalter,
  vorschau,
}: {
  children: ReactNode;
  stand?: SpeicherStand;
  schalter?: ReactNode;
  vorschau?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const t = useTranslations('verwaltung.editor.stand');
  useLeistenAbstand(ref);
  if (!stand)
    return (
      <div
        ref={ref}
        className="sticky bottom-0 z-(--ebene-kopf) -mx-4 flex flex-wrap items-center gap-3 border-t-2 border-tinte bg-papier px-4 py-3 md:mx-0 md:px-0 max-md:[&>button[type=submit]]:grow"
      >
        {children}
      </div>
    );
  return (
    <div ref={ref} data-schalter={schalter ? '' : undefined} className="speicherbalken">
      <Standzeichen {...stand} />
      {schalter}
      {vorschau ? (
        <button type="button" popoverTarget={vorschau} className="speicherblick druck">
          <Eye aria-hidden className="size-6" />
          <span>{t('ansehen')}</span>
        </button>
      ) : null}
      <div className="speicherknopf">{children}</div>
    </div>
  );
}
