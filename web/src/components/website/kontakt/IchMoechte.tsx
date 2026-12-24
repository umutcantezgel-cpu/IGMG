import '@/app/gestaltung/kontakt.css';
import { ArrowDown, ArrowRight, ChevronDown } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import type { CSSProperties } from 'react';
import { Link } from '@/i18n/link';
import { cn } from '@/lib/utils';

/** Ziele der Satz-Navigation: Sprung auf dieser Seite (`#…`) oder eigene Seite. */
const ZIELE = {
  nachricht: '#nachricht',
  besuch: '#kontakt-besuch',
  weg: '#karte',
  gebetszeiten: '/gebetszeiten',
  kind: '/bildung/voranmeldung',
  mitglied: '/mitglied-werden',
  spenden: '/spenden',
} as const;
type Anliegen = keyof typeof ZIELE;

/** Glasur je Schild; links die Wege auf dieser Seite, rechts die auf eine eigene */
const GLASUR: Record<Anliegen, string> = {
  nachricht: 'bg-koralle text-weiss outline-weiss hover:text-weiss',
  besuch: 'bg-salbei text-weiss outline-weiss hover:text-weiss',
  weg: 'bg-gruen-800 text-weiss outline-weiss hover:text-weiss',
  gebetszeiten: 'bg-gruen-950 text-weiss outline-weiss hover:text-weiss',
  kind: 'bg-gold text-tinte outline-tinte hover:text-tinte',
  mitglied: 'bg-zypresse text-weiss outline-weiss hover:text-weiss',
  spenden: 'bg-salbei text-weiss outline-weiss hover:text-weiss',
};
/** Diese drei stehen am Telefon gleich da, die übrigen klappt „etwas anderes“ auf */
const ZUERST: readonly Anliegen[] = ['nachricht', 'besuch', 'gebetszeiten'];
const NEIGUNG = [-1.6, 1.2, -0.8, 1.4, -1.1, 0.9, -1.5];

/**
 * Satz-Navigation (Musterkatalog 6) als Wegweiser: Man liest sein eigenes Anliegen statt der Gliederung der Gemeinde. Am Pfahl
 * zeigen die Schilder nach links zu Stellen auf dieser Seite, nach rechts zu eigenen Seiten; am Telefon alle nach rechts.
 * Türkisch bildet ganze Sätze („… istiyorum“), nicht deutsche Bausteine. `weg` nur, wenn die Seite eine Anfahrt zeigt.
 * Am Telefon stehen drei Schilder, der Rest liegt in einem `details` (Welle 21, B3): Das Formular bleibt einen Tipp entfernt, und wer
 * nur schreiben will, rollt nicht an sieben Schildern vorbei. Die übrigen stehen dafür zweimal im Dokument, sichtbar ist stets eines.
 * Vorbild: Wegsteine (Menzil taşı) an den Straßen, der Schaft achteckig, oben ein Stern.
 */
export async function IchMoechte({ mitWeg }: { mitWeg: boolean }) {
  const t = await getTranslations('kontakt.moechte');
  const anliegen = (Object.keys(ZIELE) as Anliegen[]).filter((a) => a !== 'weg' || mitWeg);
  const schild = (a: Anliegen, i: number, klassen?: string) => {
    const ziel = ZIELE[a];
    const hier = ziel.startsWith('#');
    const Pfeil = hier ? ArrowDown : ArrowRight;
    const inhalt = (
      <>
        <span className="min-w-0 flex-1 text-balance">{t(a)}</span>
        <Pfeil aria-hidden className="size-7 shrink-0 md:size-9" />
      </>
    );
    const klasse = cn('wegweiser-schild', GLASUR[a]);
    return (
      <li
        key={a}
        className={klassen}
        data-seite={hier ? 'links' : 'rechts'}
        style={{ '--neigung': `${NEIGUNG[i % NEIGUNG.length]}deg` } as CSSProperties}
      >
        {hier ? (
          <a href={ziel} className={klasse}>
            {inhalt}
          </a>
        ) : (
          <Link href={ziel as Exclude<typeof ziel, `#${string}`>} className={klasse}>
            {inhalt}
          </Link>
        )}
      </li>
    );
  };
  return (
    <nav aria-labelledby="kontakt-moechte" className="overflow-clip pt-abschnitt max-md:pt-10">
      <div className="wegweiser relative mx-auto max-w-(--container-inhalt) px-4 pb-10 md:px-8 md:pb-36">
        <span aria-hidden className="wegweiser-pfahl" />
        <span aria-hidden className="wegweiser-stern bg-gold sternform" />
        <h2
          id="kontakt-moechte"
          // Ein langer Titel (tr, en) bleibt am Rechner links vom Stern
          className={cn('wegweiser-titel text-display-1 font-bold text-balance', t('titel').length > 14 && 'lg:max-w-[40%] lg:text-48')}
        >
          {t('titel')}
        </h2>
        <ul className="wegweiser-schilder">{anliegen.map((a, i) => schild(a, i, ZUERST.includes(a) ? undefined : 'max-md:hidden'))}</ul>
        <details className="wegweiser-mehr group md:hidden">
          <summary className="wegweiser-schild bg-gruen-100 text-tinte outline-tinte">
            <span className="min-w-0 flex-1">{t('anderes')}</span>
            <ChevronDown
              aria-hidden
              className="size-7 shrink-0 group-open:rotate-180 motion-safe:transition motion-safe:duration-(--dauer-wechsel) motion-safe:ease-eintritt"
            />
          </summary>
          <ul className="wegweiser-schilder">{anliegen.filter((a) => !ZUERST.includes(a)).map((a, i) => schild(a, i))}</ul>
        </details>
        {/* Kein Schild, eine stille Zeile: Wer trauert, soll nicht zwischen bunten Tafeln suchen (Welle 24) */}
        <Link
          href="/todesfall"
          className="relative mt-6 ml-12 inline-flex min-h-12 items-center gap-2 text-18 font-bold text-gruen-800 underline decoration-minze decoration-2 underline-offset-6 md:absolute md:right-8 md:bottom-12 md:mt-0 md:ml-0"
        >
          {t('trauer')}
          <ArrowRight aria-hidden className="size-5 shrink-0" />
        </Link>
      </div>
    </nav>
  );
}
