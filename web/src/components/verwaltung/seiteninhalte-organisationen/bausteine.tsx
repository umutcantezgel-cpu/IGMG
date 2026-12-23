'use client';

import { useTranslations } from 'next-intl';
import { Meldung } from '@/components/verwaltung/Meldung';
import type { Formulartexte } from '@/components/verwaltung/seiteninhalte/Rahmen';

/**
 * Worte der Formulare Kontakt und Organisationen für den gemeinsamen Rahmen (`seiteninhalte/Rahmen.tsx`). Ein Feldpfad heißt in der
 * Fehlerliste zum Beispiel „Öffnungszeit 1, Tage, Deutsch“.
 */
export function useFormulartexte(): Formulartexte {
  const t = useTranslations('verwaltung.seiteninhalteOrganisationen');
  return {
    speichern: t('speichern'),
    gespeichert: t('gespeichert'),
    fehler: (schluessel) => t(`fehler.${schluessel}`),
    pfad: (pfad) => {
      const teile = pfad.split('.');
      return teile
        .flatMap((teil, i) => {
          // Vor einer Nummer steht ihr eigener Name („Öffnungszeit 1“), nicht der Name der Liste
          if (/^\d+$/.test(teile[i + 1] ?? '')) return [];
          if (/^\d+$/.test(teil)) return `${t(`gruppe.${teile[i - 1]}`)} ${Number(teil) + 1}`;
          if (teil === 'de' || teil === 'tr' || teil === 'en') return t(`sprache.${teil}`);
          return t.has(`feld.${teil}`) ? t(`feld.${teil}`) : teil;
        })
        .join(', ');
    },
  };
}

/** Hinweise über dem Formular: Beispielangaben oder unlesbarer Inhalt. Verbliebene Platzhalter zählt der Rahmen (G-05). */
export function Hinweise({ beispiel, unlesbar }: { beispiel: boolean; unlesbar: boolean }) {
  const t = useTranslations('verwaltung.seiteninhalteOrganisationen');
  if (unlesbar) return <Meldung art="info">{t('unlesbar')}</Meldung>;
  if (!beispiel) return null;
  return (
    <Meldung art="info">
      <span>{t('beispiel.titel')}. </span>
      <span className="font-normal">{t('beispiel.text')}</span>
    </Meldung>
  );
}
