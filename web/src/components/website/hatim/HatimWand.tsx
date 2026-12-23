import { getTranslations } from 'next-intl/server';
import type { CSSProperties, ReactNode } from 'react';
import { Link } from '@/i18n/link';
import type { CuzStand } from '@/lib/hatim/dienst';
import { klassen } from '@/lib/klassen';
import { stern } from '@/lib/ornament/stern';
import './hatim.css';

/**
 * Ein Band des Koran in dreißig Teilen. Der Stand ist nie nur an der Farbe erkennbar: frei = der Band steht im Regal, übernommen =
 * seine Lücke mit gestricheltem Umriss (jemand liest ihn gerade), gelesen = zurück im Regal, golden und mit Stern. Die halben
 * Sterne auf den Rücken schließen sich erst mit dem Nachbarband zu ganzen.
 */
function Band({ stand, children }: { stand: CuzStand; children?: ReactNode }) {
  return (
    <span className={klassen('hatim-band', stand === 'vergeben' ? 'hatim-luecke' : stand === 'gelesen' ? 'hatim-gelesen' : 'hatim-frei')}>
      {stand === 'vergeben' ? null : (
        <svg aria-hidden="true" viewBox="0 0 60 120" preserveAspectRatio="none" className="absolute inset-0 size-full">
          <g fill="none" strokeWidth="2" className="stroke-current">
            <path d={stern(8, 25, 18)} transform="translate(0 92)" />
            <path d={stern(8, 25, 18)} transform="translate(60 92)" />
            <path d={stern(8, 12, 8.6)} transform="translate(0 92)" />
            <path d={stern(8, 12, 8.6)} transform="translate(60 92)" />
            <path d="M0 9H60M0 14H60M0 58H60" />
          </g>
          {stand === 'gelesen' ? <path d={stern(8, 11, 8)} transform="translate(30 92)" className="fill-current" /> : null}
        </svg>
      )}
      {children ? <span className="hatim-nummer zeit">{children}</span> : null}
    </span>
  );
}

/** Regal: sechs Bände je Brett am Telefon, zehn ab md */
function Regal({ children }: { children: ReactNode }) {
  return <ol className="hatim-regal">{children}</ol>;
}

const gruppe = (i: number) => ({ '--gruppe': Math.floor(i / 5) }) as CSSProperties;

/**
 * Regal einer Hatim (B-19, ADR 0055): 30 Bände, einer je Cüz, mit dem echten Stand. Vorbild: der Koran in dreißig Bänden, aus
 * dem in der Moschee jede Person einen Cüz nimmt. Mit `label` ein Bild mit Textalternative (Übersicht), ohne reine Zierde.
 */
export function HatimWand({ teile, label }: { teile: readonly CuzStand[]; label?: string }) {
  return (
    <div role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} data-morph="ring">
      <Regal>
        {teile.map((stand, i) => (
          <li key={i} className="hatim-stern" style={gruppe(i)}>
            <Band stand={stand}>{i + 1}</Band>
          </li>
        ))}
      </Regal>
    </div>
  );
}

/**
 * Dasselbe Regal mit Wegen: Jeder Band führt zu seinem Cüz im Koran-Leser; der Stand steht als Wort dabei. Mit `ohneStand`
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
      <Regal>
        {teile.map((stand, i) => (
          <li key={i} data-stand={ohneStand ? undefined : stand} className="hatim-stern" style={gruppe(i)}>
            <Link
              href={{ pathname: '/quran/cuz/[nr]', params: { nr: String(i + 1) } }}
              prefetch={false}
              aria-label={t('lesenLabel', { nr: i + 1 })}
              className="group block h-full rounded-sm no-underline outline-weiss"
            >
              <Band stand={stand}>{i + 1}</Band>
            </Link>
            {ohneStand ? null : <span className="sr-only">{t(`stand.${stand}`)}</span>}
          </li>
        ))}
      </Regal>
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
          <span aria-hidden className="hatim-probe">
            <Band stand={e.stand} />
          </span>
          {e.text}
        </li>
      ))}
    </ul>
  );
}
