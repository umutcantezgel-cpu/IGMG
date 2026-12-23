import type { CSSProperties } from 'react';
import type { Ziel } from '@/components/website/navigation';
import { Link } from '@/i18n/link';
import { cn } from '@/lib/utils';

export type WegStation = {
  kennung: string;
  titel: string;
  text: string;
  ziel: Ziel;
  /** Arabisches Zeichen im Stern der Station */
  zeichen: string;
  /** Verschiebung des Zeichens in die optische Mitte des Sterns */
  lage?: CSSProperties;
};

/** Reihen zu vier ab lg: die erste läuft nach rechts, die zweite zurück, die dritte wieder nach rechts. */
const JE_REIHE = 4;
const SPALTE = ['lg:col-start-1', 'lg:col-start-2', 'lg:col-start-3', 'lg:col-start-4'] as const;
const REIHE = ['lg:row-start-1', 'lg:row-start-2', 'lg:row-start-3', 'lg:row-start-4'] as const;

/**
 * Lernweg (Bewegungsregister B-24) als eine große Linie auf dunklem Grund: am Telefon senkrecht, ab lg in Kehren wie ein
 * Weg am Berg – vier Stationen je Reihe, am Ende jeder Reihe biegt die Linie um. Sie zeichnet sich beim ersten Bild von
 * Station zu Station; die Sterne treten hervor, wenn die Linie sie erreicht (nur CSS, globals.css `lernweg-*`). Die
 * Reihenfolge im DOM ist die des Weges, die Nummer steht als Text an jeder Station. Die letzte Station ist das Ziel.
 */
export function Weg({ stationen, beschriftung }: { stationen: WegStation[]; beschriftung: string }) {
  const n = Math.max(1, stationen.length - 1);
  return (
    <ol aria-label={beschriftung} className="grid lg:auto-rows-fr lg:grid-cols-4" style={{ '--n': n } as CSSProperties}>
      {stationen.map((s, i) => {
        const reihe = Math.floor(i / JE_REIHE);
        const stelle = i % JE_REIHE;
        const zurueck = reihe % 2 === 1;
        const spalte = zurueck ? JE_REIHE - 1 - stelle : stelle;
        const letzte = i === stationen.length - 1;
        const kehre = stelle === JE_REIHE - 1 && !letzte;
        return (
          <li
            key={s.kennung}
            className={cn(
              'group relative flex gap-4 pb-5 md:gap-5 md:pb-8 lg:flex-col lg:gap-4 lg:pr-8 lg:pb-14',
              SPALTE[spalte],
              REIHE[reihe],
              letzte && 'pb-0 lg:col-span-2 lg:flex-row lg:items-start lg:gap-8',
            )}
            style={{ '--i': i } as CSSProperties}
          >
            {letzte ? null : (
              <>
                {/* Telefon: senkrecht zum nächsten Stern */}
                <span aria-hidden className="lernweg-abschnitt absolute top-10 left-7 h-full w-2 bg-gold md:left-9 lg:hidden" />
                {/* ab lg: waagerecht bzw. als Kehre in die nächste Reihe */}
                {kehre ? (
                  <span
                    aria-hidden
                    style={{ '--verzoegerung': 'calc(var(--i) * var(--dauer-moment) / var(--n))' } as CSSProperties}
                    className={cn(
                      'blendet-ein absolute top-11 hidden h-[calc(100%+0.5rem)] w-36 border-8 border-gold lg:block',
                      zurueck ? 'right-[calc(100%-3rem)] w-22 rounded-l-pill border-r-0' : 'left-12 rounded-r-pill border-l-0',
                    )}
                  />
                ) : (
                  <span
                    aria-hidden
                    className={cn(
                      'lernweg-abschnitt-quer absolute top-11 hidden h-2 w-full bg-gold lg:block',
                      zurueck ? 'right-[calc(100%-3rem)] origin-right' : 'left-12',
                    )}
                  />
                )}
              </>
            )}
            <span
              aria-hidden
              className={cn(
                'lernweg-station relative grid shrink-0 place-items-center text-tinte transition-colors duration-(--dauer-rueckmeldung) sternform group-hover:bg-tuerkis-hell',
                letzte ? 'size-16 bg-gold md:size-20 lg:-mt-8 lg:size-40' : 'size-16 bg-papier md:size-20 lg:size-24',
              )}
            >
              <span
                lang="ar"
                dir="rtl"
                style={s.lage}
                className={cn('leading-none', letzte ? 'text-24 md:text-30 lg:text-ziffer' : 'text-30 md:text-36 lg:text-48')}
              >
                {s.zeichen}
              </span>
            </span>
            <div className={cn('flex min-w-0 flex-col pt-0.5 md:gap-1 md:pt-1', letzte && 'lg:gap-3 lg:pt-4')}>
              <span className="text-16 font-bold text-gold">{s.kennung}</span>
              <h3 className={cn('leading-tight', letzte ? 'text-30 lg:text-display-2' : 'text-24')}>
                <Link
                  href={s.ziel}
                  className="text-weiss no-underline decoration-gold decoration-2 underline-offset-6 outline-weiss group-hover:underline after:absolute after:inset-0 hover:text-weiss"
                >
                  {s.titel}
                </Link>
              </h3>
              <p className="text-18 leading-snug text-pretty text-gruen-100">{s.text}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
