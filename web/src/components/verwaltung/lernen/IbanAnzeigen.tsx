'use client';

import { useTranslations } from 'next-intl';
import { Kafes } from '@/components/verwaltung/lernen/Kafes';
import { zeigeGesundheit, zeigeIban } from '@/server/actions/schuelertabelle';

/**
 * Volle IBAN des SEPA-Mandats auf Wunsch (ADR 0054): sonst nur maskiert. Nur sichtbar mit `lernende.bankdaten.lesen`; jeder
 * Abruf steht im Audit-Log (`lernende.bankdaten_gelesen`, ohne die IBAN) – auch der zweite, denn das Gitter (`Kafes.tsx`)
 * wirft den Wert beim Schließen weg.
 */
export function IbanAnzeigen({ id, maskiert }: { id: string; maskiert: string }) {
  const t = useTranslations('verwaltung.schuelertabelle.detail');
  return (
    <div className="flex flex-col gap-2">
      <p className="font-bold break-all tabular-nums">{maskiert}</p>
      <Kafes
        name={t('iban')}
        anzeigen={t('ibanAnzeigen')}
        anzeigenLabel={t('ibanAnzeigenLabel')}
        hinweis={t('ibanHinweis')}
        fehlertext={t('ibanFehler')}
        hole={async () => {
          const r = await zeigeIban({ id });
          return r.ok ? r.iban : null;
        }}
        className="tabular-nums"
      />
    </div>
  );
}

/** Gesundheitsangabe hinter demselben Gitter: Die Seite sagt nur, dass etwas eingetragen ist; jeder Abruf steht im Audit-Log. */
export function GesundheitAnzeigen({ id }: { id: string }) {
  const t = useTranslations('verwaltung.schuelertabelle.detail');
  return (
    <div className="flex flex-col gap-2">
      <p>{t('gesundheitVorhanden')}</p>
      <Kafes
        name={t('gesundheitName')}
        anzeigen={t('gesundheitAnzeigen')}
        anzeigenLabel={t('gesundheitAnzeigenLabel')}
        hinweis={t('gesundheitHinweis')}
        fehlertext={t('gesundheitFehler')}
        hole={async () => {
          const r = await zeigeGesundheit({ id });
          return r.ok ? r.gesundheit : null;
        }}
      />
    </div>
  );
}
