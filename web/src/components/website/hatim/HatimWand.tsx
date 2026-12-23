import { getTranslations } from 'next-intl/server';
import type { CSSProperties, ReactNode } from 'react';
import { Sternwand, SternZiffer } from '@/components/website/quran/Sternwand';
import { Link } from '@/i18n/link';
import type { CuzStand } from '@/lib/hatim/dienst';
import { klassen } from '@/lib/klassen';
import './hatim.css';

/**
 * Ein Stern der Hatim auf Tiefgrün. Der Stand ist nie nur an der Farbe erkennbar: gelesen = volle goldene Fläche,
 * übernommen = schraffierter Rand, frei = leerer Umriss.
 */
function Stern({ stand, children, gross = true }: { stand: CuzStand; children?: ReactNode; gross?: boolean }) {
  return (
    <span className="relative grid aspect-square w-full place-items-center">
      <span
        className={klassen(
          'absolute inset-0 transition-colors duration-(--dauer-rueckmeldung) sternform',
          stand === 'gelesen' ? 'bg-gold' : stand === 'vergeben' ? 'hatim-schraffur' : 'bg-weiss',
        )}
      />
      {stand === 'gelesen' ? null : (
        <span
          className={klassen(
            'absolute bg-gruen-950 transition-colors duration-(--dauer-rueckmeldung) sternform group-hover:bg-kobalt',
            stand === 'frei' ? 'inset-1' : gross ? 'inset-[13%]' : 'inset-1.5',
          )}
        />
      )}
      {children ? <SternZiffer className={klassen('relative', stand === 'gelesen' && 'text-tinte')}>{children}</SternZiffer> : null}
    </span>
  );
}

const gruppe = (i: number) => ({ '--gruppe': Math.floor(i / 5) }) as CSSProperties;

/**
 * Sternwand einer Hatim (B-19, ADR 0055): 30 Sterne, einer je Cüz, mit dem echten Stand. Mit `label` ein Bild mit
 * Textalternative (Übersicht), ohne `label` reine Zierde.
 */
export function HatimWand({ teile, label }: { teile: readonly CuzStand[]; label?: string }) {
  return (
    <div role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} data-morph="ring">
      <Sternwand>
        {teile.map((stand, i) => (
          <li key={i} className="hatim-stern" style={gruppe(i)}>
            <Stern stand={stand}>{i + 1}</Stern>
          </li>
        ))}
      </Sternwand>
    </div>
  );
}

/**
 * Dieselbe Wand mit Wegen: Jeder Stern führt zu seinem Cüz im Koran-Leser; der Stand steht als Wort dabei. Mit `ohneStand`
 * (es läuft keine Hatim) nur die Wege.
 */
export async function HatimWandLinks({
  teile,
  stil,
  ohneStand = false,
}: {
  teile: readonly CuzStand[];
  stil?: CSSProperties;
  ohneStand?: boolean;
}) {
  const t = await getTranslations('hatim');
  return (
    <div style={stil}>
      <Sternwand>
        {teile.map((stand, i) => (
          <li key={i} data-stand={ohneStand ? undefined : stand} className="hatim-stern" style={gruppe(i)}>
            <Link
              href={{ pathname: '/quran/cuz/[nr]', params: { nr: String(i + 1) } }}
              prefetch={false}
              aria-label={t('lesenLabel', { nr: i + 1 })}
              className="group block rounded-lg text-weiss no-underline outline-weiss hover:text-weiss"
            >
              <Stern stand={stand}>{i + 1}</Stern>
            </Link>
            {ohneStand ? null : <span className="sr-only">{t(`stand.${stand}`)}</span>}
          </li>
        ))}
      </Sternwand>
    </div>
  );
}

/** Zahlen einer Hatim mit dem Zeichen des Standes: Legende und Stand in einem. */
export async function HatimLegende({ gelesen, vergeben }: { gelesen: number; vergeben: number }) {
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
          <span aria-hidden className="block size-9">
            <Stern stand={e.stand} gross={false} />
          </span>
          {e.text}
        </li>
      ))}
    </ul>
  );
}
