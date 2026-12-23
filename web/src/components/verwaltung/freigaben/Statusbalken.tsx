'use client';

import { useTranslations } from 'next-intl';
import { type ReactNode, useActionState, useState } from 'react';
import { Button } from '@/components/ui/button';
import type { EingangStatus } from '@/lib/eingaenge/arten';
import { setzeStatus } from '@/server/actions/eingaenge';
import { Klebebalken } from './Klebebalken';

/**
 * Status eines Eingangs im Balken am unteren Rand (Welle 17): Stern und Wort sagen, was gespeichert ist, daneben Auswahl und
 * „Status speichern“. `children` ist der Sprung zur Karte „Aufnehmen“ (nur Voranmeldungen, die noch nicht aufgenommen sind).
 */
export function Statusbalken({
  id,
  status,
  auswahl,
  hinweis,
  children,
}: {
  id: string;
  status: EingangStatus;
  auswahl: readonly EingangStatus[];
  /** Kennung des Absatzes zur Löschfrist */
  hinweis: string;
  children?: ReactNode;
}) {
  const t = useTranslations('verwaltung.eingaenge');
  const [wahl, setWahl] = useState(status);
  const [gespeichert, speichern, laeuft] = useActionState(async (nr: number, fd: FormData) => {
    await setzeStatus(fd);
    return nr + 1;
  }, 0);
  const offen = wahl !== status;
  return (
    <section aria-labelledby="eingang-status" className="contents">
      <Klebebalken className="statusbalken">
        <h2 id="eingang-status" className="sr-only">
          {t('detail.status')}
        </h2>
        <p className="speicherstand" data-offen={offen || laeuft || undefined}>
          <span key={offen ? 'offen' : `fest-${gespeichert}`} aria-hidden className="statusstern speicherstern" />
          <span>
            {laeuft
              ? t('detail.statusLaeuft')
              : offen
                ? t('detail.statusOffen')
                : t('detail.statusStand', { status: t(`status.${status}`) })}
          </span>
        </p>
        <span role="status" className="sr-only">
          {gespeichert && !laeuft && !offen ? t('detail.statusGespeichert', { status: t(`status.${status}`) }) : null}
        </span>
        <form action={speichern} className="statusbalken-form">
          <input type="hidden" name="id" value={id} />
          <select
            name="status"
            value={wahl}
            onChange={(e) => setWahl(e.target.value as EingangStatus)}
            aria-label={t('spalte.status')}
            aria-describedby={hinweis}
            className="min-h-12 min-w-0 rounded-md border border-rand bg-weiss px-3 text-18"
          >
            {auswahl.map((s) => (
              <option key={s} value={s}>
                {t(`status.${s}`)}
              </option>
            ))}
          </select>
          <Button
            type="submit"
            aria-disabled={laeuft || undefined}
            onClick={(e) => {
              if (laeuft) e.preventDefault();
            }}
            className="aria-disabled:cursor-progress max-md:px-5"
          >
            {t('detail.statusSpeichern')}
          </Button>
        </form>
        {children}
      </Klebebalken>
    </section>
  );
}
