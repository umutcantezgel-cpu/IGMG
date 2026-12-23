'use client';

import { useTranslations } from 'next-intl';
import { useContext, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import { SPRACHEN, spracheAus, type Sprache, type sprachstand } from './hilfen';
import { FehlerKontext, SprachKontext } from './kontext';

type Stand = NonNullable<ReturnType<typeof sprachstand>>;

/** Sprachen, in denen unter diesem Pfad ein Feld bemängelt wurde. */
function useSprachfehler(pfad: string): ReadonlySet<Sprache | undefined> {
  const fehler = useContext(FehlerKontext);
  return new Set(
    Object.keys(fehler)
      .filter((p) => p.startsWith(`${pfad}.`))
      .map(spracheAus),
  );
}

/** Stand der drei Sprachen an der geschlossenen Zeile: voller, halber oder hohler Stern, dazu das Wort für Hilfstechnik. */
export function Sprachsterne({ stand, pfad }: { stand: Stand; pfad: string }) {
  const t = useTranslations('verwaltung.seiteninhalte');
  const fehler = useSprachfehler(pfad);
  return (
    <span className="sprachsterne">
      {SPRACHEN.map((s) => {
        const zustand = fehler.has(s) ? 'fehler' : stand[s];
        return (
          <span key={s}>
            <span aria-hidden className="statusstern sprachstern" data-stand={zustand} />
            <span aria-hidden>{s.toUpperCase()}</span>
            <span className="sr-only">
              {t(`sprache.${s}`)}: {t(`stand.${zustand}`)}.
            </span>
          </span>
        );
      })}
    </span>
  );
}

/**
 * Sprachwahl am Kopf eines Eintrags oder Abschnitts: Darunter steht jedes mehrsprachige Feld in dieser einen Sprache. Der Stern
 * zeigt den Stand der Übersetzung, die dunkle Fläche gleitet zur gewählten Sprache.
 */
export function Sprachwahl({ stand, pfad, kurz = false }: { stand: Stand; pfad: string; kurz?: boolean }) {
  const t = useTranslations('verwaltung.seiteninhalte');
  const { sprache, setze } = useContext(SprachKontext);
  const fehler = useSprachfehler(pfad);
  return (
    <div
      role="group"
      aria-label={t('sprachwahl')}
      className={cn('sprachwahl', kurz ? 'max-w-56' : 'max-w-112')}
      style={{ '--stelle': SPRACHEN.indexOf(sprache) } as CSSProperties}
    >
      {SPRACHEN.map((s) => {
        const zustand = fehler.has(s) ? 'fehler' : stand[s];
        return (
          <button key={s} type="button" aria-pressed={s === sprache} onClick={() => setze(s)}>
            <span aria-hidden className="statusstern sprachstern" data-stand={zustand} />
            {kurz ? (
              <>
                {s.toUpperCase()}
                <span className="sr-only"> – {t(`sprache.${s}`)}</span>
              </>
            ) : (
              t(`sprache.${s}`)
            )}
            <span className="sr-only">, {t(`stand.${zustand}`)}</span>
          </button>
        );
      })}
    </div>
  );
}
