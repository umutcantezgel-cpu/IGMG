import { ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/link';
import { AstrolabPlatte } from './AstrolabPlatte';

/** Band zum Astrolabium: die halbe Scheibe steigt aus dem unteren Rand, daneben Titel und Weg zur Seite. */
export async function AstrolabBand() {
  const t = await getTranslations('astrolabium');
  return (
    <section
      aria-labelledby="astrolab-band"
      data-licht="yatsi"
      className="relative isolate overflow-clip bg-(image:--licht-himmel) text-licht-text"
    >
      <div className="mx-auto grid max-w-(--container-inhalt) gap-x-16 px-4 md:px-8 lg:grid-cols-2">
        <div className="flex flex-col items-start gap-5 py-abschnitt max-lg:pb-10">
          <h2 id="astrolab-band" className="text-display-1 font-bold text-balance">
            {t('band.titel')}
          </h2>
          <p className="max-w-text text-20 leading-normal text-pretty">{t('band.text')}</p>
          <Link
            href="/astrolabium"
            className="mt-2 inline-flex min-h-13 druck items-center gap-3 rounded-pill bg-gold px-7 text-18 font-bold text-tinte no-underline transition-colors duration-(--dauer-rueckmeldung) hover:bg-weiss hover:text-tinte"
          >
            {t('band.ziel')}
            <ArrowRight aria-hidden className="size-5" />
          </Link>
        </div>
        <div aria-hidden className="relative h-64 md:h-96 lg:h-auto">
          <AstrolabPlatte className="absolute top-6 left-1/2 w-[min(150%,46rem)] -translate-x-1/2 lg:top-14" />
        </div>
      </div>
    </section>
  );
}
