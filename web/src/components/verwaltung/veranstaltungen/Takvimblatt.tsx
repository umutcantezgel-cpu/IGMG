'use client';

import '@/app/gestaltung/zeitzeile.css';
import { useTranslations } from 'next-intl';
import { useState, type ReactNode, type Ref } from 'react';
import { GEBETE, type Gebet } from '@/lib/gebetszeiten/typen';
import type { Gebetstag } from '@/lib/termine/lesen';
import { cn } from '@/lib/utils';

const mittag = (d: string) => new Date(`${d}T12:00:00Z`);
export const tagTeil = (d: string, o: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('de-DE', { timeZone: 'UTC', ...o }).format(mittag(d));

/** Eine Seite des Abreißkalenders: Monat, Zahl, Wochentag, Uhrzeit und unten die Gebetszeiten des Tages */
function Seite({
  datum,
  tag,
  gebet,
  kinder,
  weg = false,
}: {
  /** `null`: Der Satz lässt den Tag offen, auf der Seite steht ein Fragezeichen */
  datum: string | null;
  tag?: Gebetstag;
  gebet?: Gebet | null;
  kinder?: ReactNode;
  weg?: boolean;
}) {
  const tg = useTranslations('verwaltung.gebetszeiten.gebet');
  return (
    <div className={cn('takvim-seite kalenderblatt bg-weiss text-tinte', weg && 'takvim-weg')}>
      <p className="takvim-tag">
        <span className="takvim-monat">{datum ? tagTeil(datum, { month: 'long', year: 'numeric' }) : null}</span>
        <span className="takvim-zahl zeit">{datum ? tagTeil(datum, { day: 'numeric' }) : '?'}</span>
        <span className="takvim-wochentag">{datum ? tagTeil(datum, { weekday: 'long' }) : null}</span>
      </p>
      <p className="takvim-zeit">{kinder}</p>
      {tag ? (
        <dl className="takvim-gebete">
          {GEBETE.map((g) => (
            <div key={g} data-gewaehlt={g === gebet ? '' : undefined}>
              <dt>{tg(g)}</dt>
              <dd className="tabular-nums">{tag[g]}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </div>
  );
}

/**
 * Takvim, der Abreißkalender aus der Küche: Ändert sich der Tag, klappt die alte Seite oben über die Leiste weg, und darunter liegt die
 * neue (Welle 19, D4). Die alte Seite ist nur Bild; vorgelesen wird der Satz neben dem Knopf „Übernehmen“.
 */
export function Takvimblatt({
  datum,
  gebete,
  gebet,
  blass,
  ref,
  children,
}: {
  datum: string | null;
  gebete: readonly Gebetstag[];
  gebet?: Gebet | null;
  /** Noch kein Tag erkannt: Das Blatt tritt zurück */
  blass: boolean;
  ref?: Ref<HTMLDivElement>;
  children?: ReactNode;
}) {
  const [lage, setLage] = useState<{ oben: string | null; vorher?: string | null; blatt: number }>({ oben: datum, blatt: 0 });
  if (lage.oben !== datum) setLage({ oben: datum, vorher: lage.oben, blatt: lage.blatt + 1 });
  const tagVon = (d: string | null) => gebete.find((t) => t.datum === d);
  return (
    <div ref={ref} aria-hidden data-blass={blass ? '' : undefined} className="takvim">
      <Seite datum={datum} tag={tagVon(datum)} gebet={gebet} kinder={children} />
      {lage.vorher !== undefined ? <Seite key={lage.blatt} weg datum={lage.vorher} tag={tagVon(lage.vorher)} /> : null}
    </div>
  );
}
