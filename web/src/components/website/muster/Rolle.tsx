import '@/app/gestaltung/werkstatt.css';
import { getTranslations } from 'next-intl/server';
import { blindlinien } from '@/lib/ornament/blindlinien';
import { kachel } from '@/lib/ornament/geometrie';

const SCHRITTE = ['netz', 'mitte', 'stern', 'glasur'] as const;
const ART = 'feld54';
const WINKEL = 54;
/** Breite eines Blattes der Rolle = eine Kachel, darum läuft das Muster über alle vier Blätter durch */
const BREITE = 400;
const HOEHE = 420;
const GLASUR = ['fill-zypresse', 'fill-papier', 'fill-gold'] as const;

/**
 * „Unter der Glasur“: eine Papierrolle in vier Blättern, auf jedem kommt ein Schritt der Rechnung aus `geometrie.ts` dazu –
 * Netz, Kantenmitte, Stern, Glasur (Vorbild: die Topkapı-Rolle). Am Telefon läuft die Rolle senkrecht neben dem Text.
 */
export async function Rolle() {
  const t = await getTranslations('muster.fliese.rolle');
  const k = kachel(ART, BREITE, WINKEL);
  const b = blindlinien(ART, BREITE, WINKEL);
  const kachelung = {
    width: k.breite,
    height: Math.round(k.hoehe * 100) / 100,
    patternUnits: 'userSpaceOnUse',
  } as const;
  return (
    <div className="bg-papier text-tinte">
      <svg aria-hidden="true" className="absolute size-0">
        <defs>
          <g id="rolle-ritz" fill="none">
            {b.kreise.map((q) => (
              <circle key={`${q.x} ${q.y} ${q.r}`} cx={q.x} cy={q.y} r={q.r} />
            ))}
          </g>
          <pattern id="rolle-netz" {...kachelung}>
            <use href="#rolle-ritz" x={1.4} y={1.4} strokeWidth={1.6} className="stroke-weiss" />
            <use href="#rolle-ritz" strokeWidth={1.6} className="stroke-tinte/55" />
            <path d={b.netz} fill="none" strokeWidth={3} strokeLinecap="round" className="stroke-gruen-700" />
          </pattern>
          <pattern id="rolle-mitte" {...kachelung}>
            <path d={b.strahlen} fill="none" strokeWidth={4} strokeLinecap="round" className="stroke-koralle" />
            <path d={b.mitten} fill="none" strokeWidth={13} strokeLinecap="round" className="stroke-koralle" />
          </pattern>
          <pattern id="rolle-stern" {...kachelung}>
            <path d={k.linien} fill="none" strokeWidth={5} strokeLinejoin="round" className="stroke-tinte" />
          </pattern>
          <pattern id="rolle-glasur" {...kachelung}>
            <rect width={k.breite} height={k.hoehe} className="fill-salbei" />
            {k.flaechen.map((d, i) => (
              <path key={i} d={d} strokeWidth={5} strokeLinejoin="round" className={`${GLASUR[i]} stroke-gruen-950`} />
            ))}
          </pattern>
        </defs>
      </svg>
      <div className="mx-auto grid max-w-(--container-inhalt) gap-x-16 gap-y-5 px-4 pt-abschnitt pb-10 md:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-end">
        <h3 className="text-display-2 font-bold text-balance">{t('titel')}</h3>
        <p className="max-w-text text-20 leading-einleitung text-pretty">{t('text')}</p>
      </div>
      <ol className="rolle">
        {SCHRITTE.map((s, i) => (
          <li key={s} className="rolle-blatt">
            <svg
              aria-hidden="true"
              viewBox={`${-BREITE / 2} ${-HOEHE / 2} ${BREITE} ${HOEHE}`}
              preserveAspectRatio="xMidYMid slice"
              className="rolle-bild"
            >
              {(i === 3 ? ['glasur'] : ['netz', 'mitte', 'stern'].slice(0, i + 1)).map((lage) => (
                <rect
                  key={lage}
                  x={-BREITE}
                  y={-HOEHE}
                  width={2 * BREITE}
                  height={2 * HOEHE}
                  fill={`url(#rolle-${lage})`}
                  opacity={i === 2 && lage === 'mitte' ? 0.35 : undefined}
                />
              ))}
            </svg>
            <div className="rolle-text">
              <h4 className="flex items-baseline gap-3 font-display text-24 leading-tight font-bold md:text-30">
                <span aria-hidden className="zeit text-36 leading-none text-koralle md:text-48">
                  {i + 1}
                </span>
                {t(`${s}.titel`)}
              </h4>
              <p className="text-18 leading-normal text-pretty">{t(`${s}.text`)}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className="mx-auto max-w-(--container-inhalt) px-4 pt-8 pb-abschnitt md:px-8">
        <span className="block border-l-4 border-tinte pl-4 text-20 leading-snug font-bold">{t('hier')}</span>
      </p>
    </div>
  );
}
