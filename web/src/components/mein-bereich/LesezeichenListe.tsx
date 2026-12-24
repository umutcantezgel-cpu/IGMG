'use client';

import { ArrowRight, BookOpen, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useRef, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { gleite } from '@/lib/gestaltung/gleiten';
import { klassen } from '@/lib/klassen';
import {
  LESEZEICHEN_SCHLUESSEL,
  leseLesezeichen,
  leseWeiterlesen,
  ohneLesezeichen,
  WEITERLESEN_SCHLUESSEL,
  type Lesezeichen,
} from '@/lib/konto/lesezeichen';

const GOLD = 'bg-gold';
/** Seide der Lesebänder: dieselbe Sure hat immer dieselbe Farbe */
const SEIDE = ['bg-koralle', 'bg-zypresse', GOLD, 'bg-gruen-700', 'bg-salbei'];

/**
 * Lesezeichen als seidene Lesebänder, die wie an gebundenen Handschriften unter dem Kapitalband (Şiraze) hängen; am Telefon
 * liegen sie quer (`bereich.css`).
 *
 * Koran-Lesezeichen dieses Geräts, wie sie der Koran-Leser speichert (`igmg-quran-lesezeichen`, Objekt oder Liste)
 * und die Stelle zum Weiterlesen (`igmg-quran-weiterlesen`). Nichts geht an den Server. Liest erst im Browser (auf
 * dem Server ist der Gerätespeicher unbekannt; reservierter Platz statt Flackern). Verweise wie im Leser: `#v<vers>`.
 */
const zuhoerer = new Set<() => void>();
function abonnieren(f: () => void) {
  zuhoerer.add(f);
  const beiSpeicher = (e: StorageEvent) => {
    if (e.key === LESEZEICHEN_SCHLUESSEL || e.key === WEITERLESEN_SCHLUESSEL || e.key === null) f();
  };
  window.addEventListener('storage', beiSpeicher);
  return () => {
    zuhoerer.delete(f);
    window.removeEventListener('storage', beiSpeicher);
  };
}
function lies(schluessel: string): string {
  try {
    return window.localStorage.getItem(schluessel) ?? '';
  } catch {
    return '';
  }
}
const TRENNER = '\u0001';
const AUF_DEM_SERVER = '\u0000';
/** Beide Werte als ein Schnappschuss (Zeichenkette, damit React gleiche Stände erkennt). */
const schnappschuss = () => `${lies(LESEZEICHEN_SCHLUESSEL)}${TRENNER}${lies(WEITERLESEN_SCHLUESSEL)}`;

export function LesezeichenListe({ sureLink, quranLink, namen }: { sureLink: string; quranLink: string; namen: Record<number, string> }) {
  const t = useTranslations('meinBereich.lesezeichen');
  const sprache = useLocale();
  const roh = useSyncExternalStore(abonnieren, schnappschuss, () => AUF_DEM_SERVER);
  const [lesezeichenRoh, weiterlesenRoh] = roh === AUF_DEM_SERVER ? ['', ''] : roh.split(TRENNER);
  const liste = roh === AUF_DEM_SERVER ? null : leseLesezeichen(lesezeichenRoh || null);
  const weiter = roh === AUF_DEM_SERVER ? null : leseWeiterlesen(weiterlesenRoh || null);
  const datum = new Intl.DateTimeFormat(sprache === 'tr' ? 'tr-TR' : sprache === 'en' ? 'en-GB' : 'de-DE', { dateStyle: 'medium' });
  const ziel = (z: Lesezeichen) => `${sureLink.replace('__SURE__', String(z.sure))}#v${z.vers}`;

  const huelle = useRef<HTMLDivElement>(null);

  const entfernen = (z: Lesezeichen, nr: number) => {
    try {
      const neu = ohneLesezeichen(leseLesezeichen(lies(LESEZEICHEN_SCHLUESSEL) || null), z);
      if (neu === null) window.localStorage.removeItem(LESEZEICHEN_SCHLUESSEL);
      else window.localStorage.setItem(LESEZEICHEN_SCHLUESSEL, neu);
    } catch {
      return;
    }
    // Die übrigen Bänder rücken nach, und der Fokus bleibt an derselben Stelle: beim nächsten Band, sonst beim letzten, sonst beim Weg zum Koran
    gleite(
      huelle.current,
      () =>
        flushSync(() => {
          for (const f of zuhoerer) f();
        }),
      { abbild: 'liste' },
    );
    const knoepfe = huelle.current?.querySelectorAll<HTMLElement>('[data-gleitet] > button') ?? [];
    const ziel = knoepfe[Math.min(nr, knoepfe.length - 1)] ?? huelle.current?.querySelector<HTMLElement>('[data-gleitet="leer"] a');
    ziel?.focus({ preventScroll: true });
  };

  if (liste === null) return <div className="min-h-40" aria-busy="true" />;
  return (
    <div ref={huelle} className="flex flex-col gap-8">
      {weiter ? (
        <a
          href={ziel(weiter)}
          className="group flex items-center justify-between gap-6 bg-gruen-950 px-5 py-6 text-weiss no-underline hover:text-weiss md:px-8 md:py-8"
        >
          <span className="flex min-w-0 flex-col gap-1">
            <span className="text-18 font-bold text-gruen-100">{t('weiterlesen')}</span>
            <span className="font-display text-display-2 font-bold">{t('eintrag', { sure: weiter.sure, vers: weiter.vers })}</span>
          </span>
          <span className="flex shrink-0 items-center gap-6">
            {namen[weiter.sure] ? (
              <span lang="ar" dir="rtl" className="font-arabic text-arabisch-1 text-gold max-sm:hidden">
                {namen[weiter.sure]}
              </span>
            ) : null}
            <ArrowRight
              aria-hidden
              className="size-9 transition-transform duration-(--dauer-wechsel) motion-safe:group-hover:translate-x-1 motion-reduce:transition-none"
            />
          </span>
        </a>
      ) : null}
      {liste.length === 0 ? (
        <div data-gleitet="leer" className="grid items-center gap-x-12 sm:grid-cols-[auto_minmax(0,1fr)]">
          <ul aria-hidden className="buchbaender leseband-leer w-40 max-sm:w-full">
            {SEIDE.slice(0, 3).map((seide) => (
              <li key={seide}>
                <span className={klassen('leseband', seide)} />
              </li>
            ))}
          </ul>
          <div className="flex flex-col items-start gap-3 py-6">
            <p className="font-display text-display-2 font-bold text-balance">{t('leer')}</p>
            <p className="max-w-text text-20 text-pretty text-tinte-2">{t('leerText')}</p>
            <a
              href={quranLink}
              className="mt-2 inline-flex min-h-14 druck items-center gap-3 rounded-pill bg-gruen-950 px-6 text-20 font-bold text-weiss no-underline transition-colors duration-(--dauer-rueckmeldung) hover:bg-gruen-800 hover:text-weiss"
            >
              <BookOpen aria-hidden className="size-6" />
              {t('zumQuran')}
            </a>
          </div>
        </div>
      ) : (
        <ul className="buchbaender">
          {liste.map((z, nr) => {
            const titel = t('eintrag', { sure: z.sure, vers: z.vers });
            const kennung = `${z.sure}-${z.vers}-${z.zeit ?? ''}`;
            return (
              <li key={kennung} data-gleitet={kennung}>
                <span aria-hidden className={klassen('leseband', SEIDE[z.sure % SEIDE.length])} />
                <a href={ziel(z)} className={klassen('leseband-text', SEIDE[z.sure % SEIDE.length] === GOLD ? 'text-tinte' : 'text-weiss')}>
                  {namen[z.sure] ? (
                    <span lang="ar" dir="rtl" className="font-arabic text-arabisch-2">
                      {namen[z.sure]}
                    </span>
                  ) : null}
                  <span className="font-display text-24 leading-tight font-bold">{titel}</span>
                  {z.zeit !== undefined ? (
                    <span className="text-16 leading-snug">{t('gespeichert', { datum: datum.format(new Date(z.zeit)) })}</span>
                  ) : null}
                </a>
                <button
                  type="button"
                  onClick={() => entfernen(z, nr)}
                  aria-label={t('entfernenLabel', { eintrag: titel })}
                  title={t('entfernen')}
                  className={klassen(
                    'leseband-weg size-12 druck cursor-pointer place-items-center rounded-pill transition-colors duration-(--dauer-rueckmeldung) hover:bg-weiss hover:text-tinte',
                    SEIDE[z.sure % SEIDE.length] === GOLD ? 'text-tinte' : 'text-weiss',
                  )}
                >
                  <X aria-hidden className="size-6" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
