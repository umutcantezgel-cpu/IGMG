import { ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Lichtschrift } from '@/components/website/lichtschrift/Lichtschrift';
import { Himmel } from '@/components/website/ornament/Himmel';
import { Link } from '@/i18n/link';
import { lesbar } from '@/lib/ornament/lichtschrift';

/** Ein Willkommen aus Lichtern (Mahya) über die ganze Breite – dieselbe Lichtschrift wie zu Ramadan und Bayram auf der Startseite. */
export async function Lichtgruss() {
  const t = await getTranslations('moscheeAnfrage.schau');
  const wort = t('lichtWort');
  return (
    <section
      data-licht="yatsi"
      aria-labelledby="schau-licht"
      className="lichterband relative isolate overflow-clip bg-(image:--licht-himmel) pt-6 text-licht-text md:pt-10"
    >
      <Himmel
        id="schau-nacht"
        reihen={[6, 7, 8]}
        kante="var(--color-gold)"
        auslauf="himmel-auslauf"
        className="top-auto -z-10 h-48 md:h-72 [&_.buehne-schein]:hidden"
      />
      {(
        [
          [1600, 340, 'max-md:hidden'],
          [700, 260, 'md:hidden'],
        ] as const
      ).map(([breite, hoehe, klasse]) => (
        <svg key={breite} viewBox={`0 0 ${breite} ${hoehe}`} aria-hidden="true" className={`${klasse} block h-auto w-full`}>
          <Lichtschrift text={lesbar(wort)} kasten={{ x: 60, y: 20, breite: breite - 120, hoehe: hoehe - 30 }} rand={320} />
        </svg>
      ))}
      <div className="mx-auto grid max-w-(--container-inhalt) items-end gap-x-14 gap-y-5 px-4 pt-6 pb-40 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:px-8 md:pt-12 md:pb-52">
        <h2 id="schau-licht" className="text-display-1 font-bold text-balance">
          {t('lichtTitel')}
        </h2>
        <div className="flex flex-col items-start gap-6">
          <p className="text-20 leading-einleitung text-licht-text-2">{t('lichtText')}</p>
          <Link
            href="/grusskarte"
            className="inline-flex min-h-14 druck items-center gap-3 rounded-pill bg-licht-knopf px-7 text-20 font-bold text-licht-knopf-text no-underline outline-licht-text transition-colors duration-(--dauer-rueckmeldung) hover:bg-weiss hover:text-tinte max-md:w-full max-md:justify-center"
          >
            {t('lichtLink')}
            <ArrowRight aria-hidden className="size-5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
