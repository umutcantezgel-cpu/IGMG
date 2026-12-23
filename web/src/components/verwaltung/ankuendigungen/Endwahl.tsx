'use client';

import { useTranslations } from 'next-intl';
import type { RefObject } from 'react';

const TAGE = [3, 7, 14, 30] as const;

/** JJJJ-MM-TT, `tage` nach dem Beginn im Formular; steht dort nichts, ab heute (Kalendertag der Gemeinde). */
function endeNach(beginn: string, tage: number): string {
  const heute = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(new Date());
  const ab = /^\d{4}-\d{2}-\d{2}$/.test(beginn) && beginn > heute ? beginn : heute;
  const d = new Date(`${ab}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + tage);
  return d.toISOString().slice(0, 10);
}

/** Ein Tipp statt zwei Felder: setzt das Ende der Laufzeit. Die Felder darüber bleiben und zeigen das Ergebnis. */
export function Endwahl({ formRef }: { formRef: RefObject<HTMLFormElement | null> }) {
  const t = useTranslations('verwaltung.ankuendigungen.endwahl');
  const setze = (tage: number | null) => {
    const feld = (name: string) => formRef.current?.elements.namedItem(name) as HTMLInputElement | null | undefined;
    const datum = feld('laeuftAbDatum');
    const zeit = feld('laeuftAbZeit');
    if (!datum || !zeit) return;
    datum.value = tage === null ? '' : endeNach(feld('sichtbarAbDatum')?.value ?? '', tage);
    zeit.value = '';
    datum.dispatchEvent(new Event('input', { bubbles: true }));
  };
  const knopf =
    'druck inline-flex min-h-12 cursor-pointer items-center rounded-pill border border-rand bg-weiss px-4 text-16 font-bold hover:border-tinte';
  return (
    <div role="group" aria-label={t('titel')} className="flex flex-wrap items-center gap-2 md:col-span-2">
      <span aria-hidden className="basis-full text-16 text-tinte-2">
        {t('titel')}
      </span>
      {TAGE.map((n) => (
        <button key={n} type="button" onClick={() => setze(n)} className={knopf}>
          {t(`nach.${n}`)}
        </button>
      ))}
      <button type="button" onClick={() => setze(null)} className={knopf}>
        {t('ohne')}
      </button>
    </div>
  );
}
