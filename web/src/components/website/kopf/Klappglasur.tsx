import { ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Gitter } from '@/components/website/ornament/Gitter';
import { Link } from '@/i18n/link';

/** Eigene Größen: Ein Muster in einem geschlossenen Feld steht anderen SVG nicht zur Verfügung (Kennung = Art und Größe) */
const MUSTER = {
  moschee: { art: 'acht', groesse: 141, winkel: 67.5 },
  islam: { art: 'zwoelf', groesse: 211, winkel: 60 },
  organisationen: { art: 'feld54', groesse: 171, winkel: 60 },
  bildung: { art: 'quadrat10', groesse: 221, winkel: 54 },
} as const;
const KNOPF =
  'mt-6 inline-flex min-h-12 items-center gap-2.5 rounded-pill bg-weiss px-5 text-18 font-bold text-tinte no-underline outline-weiss transition-colors duration-(--dauer-rueckmeldung) hover:bg-gold hover:text-tinte';

/** Schmuck der Klappfelder im Kopf: das Muster des Bereichs und – wo es passt – ein Knopf für das, was man hier oft sucht. */
export async function Klappglasur({ bereich, vorabladen }: { bereich: keyof typeof MUSTER; vorabladen: boolean }) {
  const [t, tg] = await Promise.all([getTranslations('start'), getTranslations('grusskarte')]);
  const prefetch = vorabladen ? undefined : false;
  return (
    <>
      <Gitter
        {...MUSTER[bereich]}
        strich={1.6}
        className="absolute inset-y-0 right-0 -z-10 h-full w-[60rem] mask-t-from-30% mask-t-to-90% text-weiss/40"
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
