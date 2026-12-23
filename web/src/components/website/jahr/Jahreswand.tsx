import '@/app/gestaltung/jahr.css';
import type { CSSProperties, ReactNode } from 'react';
import { felderPfad, STUECK, STUECKE, type JahresWand, type TagesArt, type WandTag } from '@/lib/kalender/jahreswand';
import { cn } from '@/lib/utils';

/** Achtstern um den Nullpunkt, Radius 50: Die Spitzen berühren die Nachbarn, dazwischen bleibt der Grund (wie `LeereWand`) */
export const STERN =
  '0-50 14.6-35.4 35.4-35.4 35.4-14.6 50 0 35.4 14.6 35.4 35.4 14.6 35.4 0 50-14.6 35.4-35.4 35.4-35.4 14.6-50 0-35.4-14.6-35.4-35.4-14.6-35.4';

const GLASUR: Record<TagesArt, readonly [stern: string, kern: string]> = {
  tag: ['fill-papier', 'fill-minze'],
  freitag: ['fill-gruen-950', 'fill-papier'],
  ramadan: ['fill-gold', 'fill-gruen-950'],
  fest: ['fill-koralle', 'fill-gold'],
};
const ARTEN = Object.keys(GLASUR) as TagesArt[];

/** Fliese eines Tages mit Beitrag: umgekehrt gebrannt – weißer Grund, farbiger Stern, goldener Kern */
function Beitragsfliese({ art, className }: { art: 'termin' | 'nachricht'; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" className={cn('block', className)}>
      <rect width="100" height="100" className="fill-weiss" />
      <polygon points={STERN} transform="translate(50 50) scale(0.94)" className={art === 'termin' ? 'fill-koralle' : 'fill-gruen-950'} />
      <polygon points={STERN} transform="translate(50 50) scale(0.62) rotate(22.5)" className="fill-weiss" />
      <polygon points={STERN} transform="translate(50 50) scale(0.44)" className="fill-gold" />
    </svg>
  );
}

/** Ein Feld der Wand für sich: Zeichen in der Legende */
export function WandStern({ art, className }: { art: TagesArt | 'treffen' | 'roh' | 'termin' | 'nachricht'; className?: string }) {
  if (art === 'termin' || art === 'nachricht') return <Beitragsfliese art={art} className={cn('shrink-0', className)} />;
  const [stern, kern] = art === 'treffen' ? ['fill-papier', 'fill-gold'] : art === 'roh' ? ['', ''] : GLASUR[art];
  const roh = art === 'roh';
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" className={cn('leere-wand block shrink-0', className)}>
      <rect width="100" height="100" className={roh ? 'fill-(--ton-grund)' : 'fill-salbei'} />
      <polygon points={STERN} transform="translate(50 50)" className={roh ? 'fill-(--ton-stern)' : stern} />
      <polygon
        points={STERN}
        transform="translate(50 50) scale(0.44) rotate(22.5)"
        strokeWidth="5"
        className={roh ? 'fill-none stroke-(--ton-ritz)' : kern}
      />
    </svg>
  );
}

/** Kacheln der Wand, einmal je Seite */
export function WandMuster() {
  return (
    <svg aria-hidden="true" width="0" height="0" className="leere-wand absolute">
      <defs>
        {ARTEN.map((art) => (
          <pattern key={art} id={`jw-${art}`} width="100" height="100" patternUnits="userSpaceOnUse">
            <polygon points={STERN} transform="translate(50 50)" strokeWidth="2.5" className={cn(GLASUR[art][0], 'stroke-gruen-950')} />
            <polygon points={STERN} transform="translate(50 50) scale(0.44) rotate(22.5)" className={GLASUR[art][1]} />
          </pattern>
        ))}
        <pattern id="jw-treffen" width="100" height="100" patternUnits="userSpaceOnUse">
          <polygon points={STERN} transform="translate(50 50) scale(0.44) rotate(22.5)" className="fill-gold" />
        </pattern>
        <pattern id="jw-roh" width="100" height="100" patternUnits="userSpaceOnUse">
          <polygon points={STERN} transform="translate(50 50)" strokeWidth="2" className="fill-(--ton-stern) stroke-(--ton-fuge)" />
          <polygon
            points={STERN}
            transform="translate(50 50) scale(0.44) rotate(22.5)"
            strokeWidth="4"
            className="fill-none stroke-(--ton-ritz)"
          />
        </pattern>
        <pattern id="jw-rand" width="100" height="100" patternUnits="userSpaceOnUse">
          <polygon points={STERN} transform="translate(50 50)" strokeWidth="2.5" className="fill-none stroke-gold/60" />
        </pattern>
      </defs>
    </svg>
  );
}

export type WandEintrag = {
  datum: string;
  kennung: string;
  art: 'termin' | 'nachricht';
  link?: (kinder: ReactNode, klasse: string) => ReactNode;
  titel: ReactNode;
};

/**
 * Jahreswand (ADR 0055): jeder Tag ein Stern, jede Spalte eine Woche – die Freitage laufen als blaues Band durch das Jahr, der
 * Ramadan liegt als goldenes Feld darin, und an Tagen mit einem Beitrag sitzt eine umgekehrt gebrannte Fliese. Gewesene Tage sind
 * glasiert, kommende noch roher Ton; beim Rollen brennt die Glasur von links nach rechts ein. Die Wand ist Bild: Was sie zeigt,
 * steht als Liste auf der Seite. Die Kacheln liefert `WandMuster`.
 */
export function Jahreswand({
  wand,
  treffen,
  eintraege,
  monate,
  heute,
  heuteId,
  heutigesFeld,
  klein = false,
  stuecke = STUECKE,
}: {
  wand: JahresWand;
  treffen: ReadonlySet<string>;
  eintraege: readonly WandEintrag[];
  /** Kurze Monatsnamen, Januar zuerst */
  monate: readonly string[];
  /** Beschriftung des heutigen Felds; fehlt sie, liegt heute nicht in diesem Jahr */
  heute?: string;
  /** Sprungziel und eigener Inhalt des heutigen Felds (`SternImFlug`): Er bekommt den Tag, seine Woche und die Beschriftung */
  heuteId?: string;
  heutigesFeld?: (tag: WandTag, woche: WandTag[], wort: ReactNode) => ReactNode;
  /** Frühere Jahre: vier Stücke nebeneinander, ohne Links */
  klein?: boolean;
  /** Nur diese Stücke (je 14 Wochen), z. B. das laufende im Verweis */
  stuecke?: readonly number[];
}) {
  const lage = new Map(wand.tage.map((t) => [t.datum, t]));
  const heutig = heute ? wand.tage.findLast((t) => t.vergangen) : undefined;
  return (
    <div className={cn('leere-wand jahreswand', klein && 'jahreswand-klein')}>
      {stuecke.map((s) => {
        const pfad = (wahl: Parameters<typeof felderPfad>[2]) => felderPfad(wand.tage, s, wahl);
        const im = (spalte: number) => Math.floor(spalte / STUECK) === s;
        return (
          <div key={s} className="jahreswand-stueck" style={{ '--stueck': s % 2 } as CSSProperties}>
            <ol aria-hidden="true" className="jahreswand-monate">
              {wand.monate
                .filter((m) => im(m.spalte))
                .map((m) => (
                  <li
                    key={m.monat}
                    style={{ gridColumnStart: (m.spalte % STUECK) + 1 }}
                    // Kleine Wand: Ein Name wie „Tem“ braucht mehr als die letzten zwei Spalten und ragte aus der Seite
                    data-ende={m.spalte % STUECK >= STUECK - (klein ? 2 : 1) ? '' : undefined}
                  >
                    {monate[m.monat - 1]}
                  </li>
                ))}
            </ol>
            <div className="relative">
              <svg aria-hidden="true" viewBox="0 0 1400 700" className="block h-auto w-full">
                <rect width="1400" height="700" className="fill-gruen-950" />
                <rect width="1400" height="700" fill="url(#jw-rand)" />
                <path d={pfad(() => true)} className="fill-(--ton-grund)" />
                <path d={pfad(() => true)} fill="url(#jw-roh)" />
              </svg>
              <svg aria-hidden="true" viewBox="0 0 1400 700" className="jahreswand-glasur">
                <path d={pfad((t) => t.vergangen)} className="fill-salbei" />
                <path d={pfad((t) => t.vergangen && t.monat % 2 === 0)} className="fill-gruen-700" />
                {ARTEN.map((art) => (
                  <path key={art} d={pfad((t) => t.vergangen && t.art === art)} fill={`url(#jw-${art})`} />
                ))}
                <path d={pfad((t) => t.vergangen && treffen.has(t.datum))} fill="url(#jw-treffen)" />
              </svg>
              {eintraege.map((e) => {
                const t = lage.get(e.datum);
                if (!t || !im(t.spalte)) return null;
                const spalte = t.spalte % STUECK;
                return (
                  <div
                    key={e.kennung}
                    className="jahreswand-ort"
                    style={{ '--s': spalte, '--r': t.reihe } as CSSProperties}
                    data-seite={spalte > STUECK / 2 ? 'rechts' : undefined}
                    data-unten={t.reihe > 3 ? '' : undefined}
                  >
                    {e.link ? (
                      e.link(
                        <>
                          <Beitragsfliese art={e.art} className="jahreswand-fliese" />
                          <span className="jahreswand-schild">{e.titel}</span>
                        </>,
                        'jahreswand-link',
                      )
                    ) : (
                      <Beitragsfliese art={e.art} className="size-full" />
                    )}
                  </div>
                );
              })}
              {heutig && im(heutig.spalte) ? (
                <div
                  id={heuteId}
                  aria-hidden={heuteId ? undefined : 'true'}
                  className="jahreswand-ort jahreswand-heute"
                  data-anfang={heutig.spalte % STUECK < 3 ? '' : undefined}
                  style={{ '--s': heutig.spalte % STUECK, '--r': heutig.reihe, '--nr': s } as CSSProperties}
                >
                  {heutigesFeld ? (
                    heutigesFeld(
                      heutig,
                      wand.tage.filter((t) => t.spalte === heutig.spalte),
                      <span>{heute}</span>,
                    )
                  ) : (
                    <>
                      <WandStern art={heutig.art} className="size-full" />
                      <span>{heute}</span>
                    </>
                  )}
                </div>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}
