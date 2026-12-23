import { ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/link';
import { Raumbild } from './Raumbild';

/**
 * Der Gebetsraum als Fenster auf anderen Seiten (Startseite): Beim Rollen zieht das Bild vom Hof bis zur Empore vorbei
 * (`raum-fahrt`, nur CSS), die ganze Fläche führt zu `/moschee-entdecken`.
 */
export async function RaumBand() {
  const t = await getTranslations('raum');
  return (
    <section
      aria-labelledby="raum-band"
      className="raum-buehne raum-band-buehne tor-raum relative isolate overflow-clip bg-gruen-950 print:hidden"
    >
      <div className="tor-fenster absolute inset-0 bg-gruen-950">
        <div className="raum-band-welt">
          <Raumbild className="block size-full" />
        </div>
      </div>
      <div className="tor-karte absolute inset-x-0 bottom-0 mx-auto max-w-(--container-inhalt) md:px-8 md:pb-8">
        <div data-taglicht="" className="flex flex-col items-start gap-3 bg-gold p-6 text-tinte md:max-w-112 md:p-8">
          <h2 id="raum-band" className="text-36 leading-none font-bold text-balance md:text-48">
            {t('titel')}
          </h2>
          <p className="text-18 leading-snug text-pretty md:text-20">{t('band')}</p>
          <Link
            href="/moschee-entdecken"
            className="mt-2 inline-flex min-h-12 druck items-center gap-2 rounded-pill bg-gruen-950 px-6 text-18 font-bold text-weiss no-underline transition-colors duration-(--dauer-rueckmeldung) after:absolute after:inset-0 hover:bg-gruen-800 hover:text-weiss"
          >
            {t('bandZiel')}
            <ArrowRight aria-hidden className="size-5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
