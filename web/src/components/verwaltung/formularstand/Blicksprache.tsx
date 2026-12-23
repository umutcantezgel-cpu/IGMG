'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useState, type CSSProperties, type FocusEvent } from 'react';
import { BLICKSPRACHEN, type Blicksprache, type Sprachfuellung } from './blicksprachen';

const SPRACHE_VON = { De: 'de', Tr: 'tr', En: 'en' } as const;

/**
 * Sprache der Vorschau. Sie geht mit: Wer ins türkische Feld tippt, sieht nebenan die türkische Fassung (`beiFokus` am Formular).
 * Erkannt wird das am Feldnamen; ein Bereich ohne solche Felder (Texteditor) trägt `data-blicksprache`.
 */
export function useBlicksprache() {
  const [sprache, setze] = useState<Blicksprache>('de');
  const beiFokus = useCallback((e: FocusEvent<HTMLElement>) => {
    const ziel = e.target;
    const endung = /(De|Tr|En)$/.exec(ziel.getAttribute('name') ?? '')?.[1] as keyof typeof SPRACHE_VON | undefined;
    const bereich = ziel.closest<HTMLElement>('[data-blicksprache]')?.dataset.blicksprache as Blicksprache | undefined;
    const neu = endung ? SPRACHE_VON[endung] : bereich;
    if (neu) setze(neu);
  }, []);
  return { sprache, setze, beiFokus };
}

/** „Deutsch | Türkisch | Englisch“ über der Vorschau, gebaut wie die Sprachwahl der Seiteninhalte: Der Stern zeigt, was schon übersetzt ist. */
export function Sprachblick({
  sprache,
  setze,
  fuellung,
}: {
  sprache: Blicksprache;
  setze: (sprache: Blicksprache) => void;
  fuellung: Sprachfuellung;
}) {
  const t = useTranslations('verwaltung.seiteninhalte');
  const tb = useTranslations('verwaltung.editor.stand');
  return (
    <div
      role="group"
      aria-label={tb('blicksprache')}
      className="sprachwahl"
      style={{ '--stelle': BLICKSPRACHEN.indexOf(sprache) } as CSSProperties}
    >
      {BLICKSPRACHEN.map((s) => (
        <button key={s} type="button" aria-pressed={s === sprache} onClick={() => setze(s)}>
          <span aria-hidden className="statusstern sprachstern" data-stand={fuellung[s]} />
          {t(`sprache.${s}`)}
          <span className="sr-only">, {t(`stand.${fuellung[s]}`)}</span>
        </button>
      ))}
    </div>
  );
}
