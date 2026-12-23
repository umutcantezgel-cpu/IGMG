import { getTranslations } from 'next-intl/server';
import type { CSSProperties, ReactNode } from 'react';
import { Link } from '@/i18n/link';
import type { CuzStand } from '@/lib/hatim/dienst';
import { klassen } from '@/lib/klassen';
import { ACHTSTERN, Vorrat } from './Perle';
import './hatim.css';

/**
 * Ein Bett im Cüz-Kasten. Der Stand ist nie nur an der Farbe erkennbar: frei = leeres Bett mit Goldrand, übernommen = gestrichelter
 * Umriss (jemand liest ihn gerade), gelesen = der Stern aus Perlmutt liegt darin. `drehung` lässt jede Perle anders schimmern.
 */
function Bett({ stand, kennung, nr }: { stand: CuzStand; kennung: string; nr?: number }) {
  return (
    <span className={klassen('cuz-bett', `cuz-${stand}`)}>
      <svg viewBox="-50 -50 100 100" aria-hidden="true">
        {stand === 'gelesen' ? (
          <g transform={nr ? `rotate(${(nr * 135) % 360})` : undefined}>
            <use href={`#${kennung}-perle`} />
          </g>
        ) : stand === 'vergeben' ? (
          <path d={ACHTSTERN} pathLength="96" className="cuz-strich" />
        ) : (
          <use href={`#${kennung}-bett`} />
        )}
      </svg>
      {nr ? <span className="cuz-zahl zeit">{nr}</span> : null}
    </span>
  );
}

/** Kasten aus dunklem Holz mit Fadeneinlage und Perlmuttrauten: fünf mal sechs Betten am Telefon, zehn mal drei ab md */
function Kasten({ kennung, children }: { kennung: string; children: ReactNode }) {
  return (
    <div className="cuz-kasten cuz-perlmutt">
      <Vorrat kennung={kennung} />
      <span aria-hidden className="cuz-rand" />
      <ol className="cuz-betten">{children}</ol>
    </div>
  );
}

const reihe = (i: number) => ({ '--stelle': i % 10 }) as CSSProperties;

/**
 * Cüz-Kasten einer Hatim (B-19, Welle 17): 30 Betten, eines je Cüz, mit dem echten Stand. Vorbild: der Koran in dreißig Teilen im
 * eingelegten Kasten (cüz mahfazası), aus dem in der Moschee jede Person einen Teil nimmt. Mit `label` ein Bild mit
 * Textalternative (Übersicht), ohne reine Zierde.
 */
export function HatimWand({ kennung, teile, label }: { kennung: string; teile: readonly CuzStand[]; label?: string }) {
  return (
    <div role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} data-morph="ring">
      <Kasten kennung={kennung}>
        {teile.map((stand, i) => (
          <li key={i} style={reihe(i)}>
            <Bett stand={stand} kennung={kennung} nr={i + 1} />
          </li>
        ))}
      </Kasten>
    </div>
  );
}

/**
 * Derselbe Kasten mit Wegen: Jedes Bett führt zu seinem Cüz im Koran-Leser; der Stand steht als Wort dabei. Mit `ohneStand`
 * (es läuft keine Hatim) nur die Wege.
 */
export async function HatimWandLinks({
  kennung,
  teile,
  stil,
  ohneStand = false,
}: {
  kennung: string;
  teile: readonly CuzStand[];
  stil?: CSSProperties;
  ohneStand?: boolean;
}) {
  const t = await getTranslations('hatim');
  return (
    <div style={stil}>
      <Kasten kennung={kennung}>
        {teile.map((stand, i) => (
          <li key={i} data-stand={ohneStand ? undefined : stand} style={reihe(i)}>
            <Link
              href={{ pathname: '/quran/cuz/[nr]', params: { nr: String(i + 1) } }}
              prefetch={false}
              aria-label={t('lesenLabel', { nr: i + 1 })}
              className="cuz-weg-zum-lesen"
            >
              <Bett stand={stand} kennung={kennung} nr={i + 1} />
            </Link>
            {ohneStand ? null : <span className="sr-only">{t(`stand.${stand}`)}</span>}
          </li>
        ))}
      </Kasten>
    </div>
  );
}

/** Zahlen einer Hatim mit dem Zeichen des Standes: Legende und Stand in einem. `kennung` wie am Kasten daneben */
export async function HatimLegende({ kennung, gelesen, vergeben }: { kennung: string; gelesen: number; vergeben: number }) {
  const t = await getTranslations('hatim');
  const eintraege = [
    { stand: 'gelesen' as const, text: t('zahl.gelesen', { anzahl: gelesen }) },
    { stand: 'vergeben' as const, text: t('zahl.vergeben', { anzahl: vergeben - gelesen }) },
    { stand: 'frei' as const, text: t('zahl.frei', { anzahl: 30 - vergeben }) },
  ];
  return (
    <ul className="flex flex-wrap gap-x-8 gap-y-3">
      {eintraege.map((e) => (
        <li key={e.stand} className="inline-flex items-center gap-3 zeit text-20 md:text-24">
          <span aria-hidden className="cuz-probe cuz-perlmutt">
            <Bett stand={e.stand} kennung={kennung} />
          </span>
          {e.text}
        </li>
      ))}
    </ul>
  );
}
