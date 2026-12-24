import { ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/link';
import { Urkundenblatt } from './Urkundenblatt';

/** Goldenes Band zur Urkunde: rechts liegt das Blatt schräg auf der Fläche und richtet sich beim Darüberfahren auf. */
export async function UrkundenBand() {
  const [t, tm] = await Promise.all([getTranslations('urkunde'), getTranslations('meta')]);
  return (
    <section
      aria-labelledby="urkunde-band"
      className="group goldbuehne relative isolate overflow-clip border-t-8 border-papier text-tinte print:hidden"
    >
      <div className="mx-auto grid max-w-(--container-inhalt) items-center gap-x-16 px-4 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:px-8 md:max-lg:gap-x-12">
        <div className="flex flex-col items-start gap-5 pt-abschnitt-klein pb-10 md:pb-abschnitt-klein">
          <h2 id="urkunde-band" className="text-display-1 font-bold text-balance">
            {t('band.titel')}
          </h2>
          <p className="max-w-text text-20 text-pretty md:text-24 md:leading-snug">{t('band.text')}</p>
          <Link
            href="/urkunde"
            className="inline-flex min-h-14 druck items-center gap-3 rounded-pill bg-gruen-950 px-7 text-20 font-bold text-weiss no-underline outline-tinte transition-colors duration-(--dauer-rueckmeldung) group-hover:bg-gruen-800 after:absolute after:inset-0 hover:text-weiss"
          >
            {t('band.knopf')}
            <ArrowRight aria-hidden className="size-5" />
          </Link>
        </div>
        <div aria-hidden inert className="relative h-80 md:h-full md:min-h-120">
          <div
            data-taglicht=""
            className="absolute top-0 left-1/2 w-72 -translate-x-1/2 -rotate-6 motion-safe:transition-[rotate,translate] motion-safe:duration-(--dauer-moment) motion-safe:ease-eintritt motion-safe:group-hover:-translate-y-4 motion-safe:group-hover:-rotate-2 md:top-12 lg:w-100"
          >
            <Urkundenblatt
              anlass="elifbe"
              name=""
              satz={t('saetze.elifbe')}
              datum=""
              lehrkraft=""
              texte={{
                titel: t('titel'),
                glueckwunsch: t('glueckwunsch'),
                datum: t('datum'),
                lehrkraft: t('lehrkraft'),
                marke: tm('titel'),
              }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
