import { ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/link';
import { WAENDE_ALLE, wandZeichnung } from '@/lib/ornament/wand';

const KNOPF =
  'mt-6 inline-flex min-h-12 items-center gap-2.5 rounded-pill bg-weiss px-5 text-18 font-bold text-tinte no-underline outline-weiss transition-colors duration-(--dauer-rueckmeldung) hover:bg-gold hover:text-tinte';

/** Schmuck der Klappfelder im Kopf: die Wand des Bereichs (ADR 0055) als Linien, davor seine gezeichnete Szene und – wo es passt – ein Knopf für das, was man hier oft sucht. */
export async function Klappglasur({ bereich, vorabladen }: { bereich: (typeof WAENDE_ALLE)[number]; vorabladen: boolean }) {
  const [t, tg] = await Promise.all([getTranslations('start'), getTranslations('grusskarte')]);
  const prefetch = vorabladen ? undefined : false;
  // Die Achtsterne schließen erst nach vier Reihen, die anderen nach zwei
  const w = wandZeichnung(bereich, bereich === 'organisationen' ? [1, 1, 1, 1] : [1, 1]);
  return (
    <>
      <svg aria-hidden="true" className="absolute inset-y-0 right-0 -z-10 h-full w-[60rem] mask-t-from-30% mask-t-to-90% text-weiss/40">
        <defs>
          <pattern id={`klapp-${bereich}`} width={w.breite} height={w.hoehe} patternUnits="userSpaceOnUse">
            <path d={w.linien} fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinejoin="round" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#klapp-${bereich})`} />
      </svg>
      {/* Szene des Bereichs (scripts/gestaltung/menuebilder.tsx): lazy, der Browser holt sie erst mit dem geöffneten Feld */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/gestaltung/menue-${bereich}.svg`}
        alt=""
        width={640}
        height={480}
        loading="lazy"
        decoding="async"
        className="klappbild absolute inset-x-0 bottom-0 -z-10 h-auto w-full"
      />
      {bereich === 'islam' ? (
        <Link href="/grusskarte" prefetch={prefetch} className={KNOPF}>
          {tg('band.knopf')}
          <ArrowRight aria-hidden className="size-5" />
        </Link>
      ) : null}
      {bereich === 'moschee' ? (
        <Link href="/mitglied-werden" prefetch={prefetch} className={KNOPF}>
          {t('beitreten')}
          <ArrowRight aria-hidden className="size-5" />
        </Link>
      ) : null}
    </>
  );
}
