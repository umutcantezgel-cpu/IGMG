import '@/app/gestaltung/handbuch.css';
import NextLink from 'next/link';
import type { CSSProperties } from 'react';
import { Gitter } from '@/components/website/ornament/Gitter';

export type Buchangabe = { band: string; titel: string; kurz: string; umfang: number; kapitel: string; lang?: string };

/** Lage im Stapel: Einzug links und rechts in rem. Kein Buch liegt genau auf dem anderen. */
const LAGE = [
  [0.75, 2.25],
  [2.25, 0.5],
  [0, 1.5],
  [1.5, 3],
  [0.5, 1],
  [2.5, 2],
] as const;
const LEDER = ['var(--color-gruen-800)', 'var(--color-zypresse)', 'var(--color-gruen-700)', 'var(--color-salbei)'] as const;

/** Dicke nach Umfang: 1000 Wörter sind ein schmales Heft, ab 7000 ist der Band so dick, wie es auf dem Schirm noch schön ist */
const dicke = (worte: number, vorn: boolean) => {
  const anteil = Math.min(1, Math.max(0, (worte - 1000) / 6000));
  return vorn ? 6 + anteil * 3 : 4 + anteil * 1.5;
};

/**
 * Bücher liegen flach übereinander in einer Wandnische, wie in osmanischen Bibliotheken: Der Titel steht auf dem Schnitt, dem Papier
 * zwischen den Deckeln. Ein Band rutscht ein Stück heraus, wenn man auf ihn zeigt. `vorn`: die Bände für die eigenen Aufgaben, groß.
 * `gereiht`: Die Reihenfolge der Bände gilt, das wichtigste Buch liegt oben.
 */
export function Nische({
  baende,
  regal,
  vorn,
  gereiht = false,
  titel,
  id,
}: {
  baende: readonly Buchangabe[];
  regal: string;
  vorn: boolean;
  gereiht?: boolean;
  titel: string;
  id: string;
}) {
  // Der dickste liegt unten, sonst kippte der Stapel
  const stapel = gereiht ? baende : [...baende].sort((a, b) => a.umfang - b.umfang);
  return (
    <section aria-labelledby={id} className="hb-nische" data-vorn={vorn ? '' : undefined}>
      <h2 id={id}>{titel}</h2>
      <div className="hb-wandloch">
        <Gitter art="acht" groesse={vorn ? 220 : 160} strich={1.2} className="hb-nischengitter" />
        <ul>
          {stapel.map((b, i) => {
            const [l, r] = LAGE[i % LAGE.length]!;
            return (
              <li key={b.band}>
                <NextLink
                  href={`${regal}/${b.band}`}
                  className="hb-buch"
                  style={
                    {
                      '--dicke': `${dicke(b.umfang, vorn).toFixed(2)}rem`,
                      '--links': `${l}rem`,
                      '--rechts': `${r}rem`,
                      '--leder': LEDER[(i + (vorn ? 0 : 2)) % LEDER.length],
                    } as CSSProperties
                  }
                >
                  <span className="hb-schnitt">
                    <span lang={b.lang} className="hb-titelfeld">
                      {b.titel}
                    </span>
                    {vorn ? (
                      <span lang={b.lang} className="hb-kurz">
                        {b.kurz}
                      </span>
                    ) : null}
                    <span className="hb-umfang">{b.kapitel}</span>
                  </span>
                  <span aria-hidden className="hb-schliesse" />
                </NextLink>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
