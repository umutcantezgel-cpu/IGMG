import '@/app/gestaltung/raum.css';
import '@/app/gestaltung/torweg.css';
import { ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/link';
import { Raumbild } from './Raumbild';

/** Laibung in fünf Zügen: Kacheln, durch die kein Zug läuft, bleiben leer und kosten beim Rollen nichts */
const LAIBUNG = [
  'M0 125V46',
  'M0 46C0 30 13 19 29 13.5',
  'M29 13.5C40 9.7 47 6 50 0C53 6 60 9.7 71 13.5',
  'M71 13.5C87 19 100 30 100 46',
  'M100 46V125',
];

/**
 * Der Gebetsraum als Fenster auf anderen Seiten (Startseite): Beim Rollen zieht das Bild vom Hof bis zur Empore vorbei
 * (`raum-fahrt`, nur CSS), die ganze Fläche führt zu `/moschee-entdecken`. `besuch` stellt daneben den Weg in die echte
 * Moschee; auf `/webseite-fuer-moscheen` geht es nicht um einen Besuch.
 */
export async function RaumBand({ besuch = true }: { besuch?: boolean }) {
  const t = await getTranslations('raum');
  return (
    <section
      aria-labelledby="raum-band"
      className="raum-buehne raum-band-buehne tor-raum relative isolate overflow-clip bg-gruen-950 print:hidden"
    >
      <div className="tor-fenster absolute inset-0">
        {/* Auf der Startseite nur so groß wie die Türöffnung (`gestaltung/torweg.css`) */}
        <div className="tor-oeffnung absolute inset-0 bg-gruen-950">
          <div className="raum-band-welt">
            <Raumbild className="block size-full" />
          </div>
          {/* Goldene Laibung am Rand der Türöffnung, nur im Torweg; Umriss wie in `start/Portal.tsx`, halb unter dem Stein */}
          <svg aria-hidden viewBox="0 0 100 125" preserveAspectRatio="none" className="tor-laibung">
            {LAIBUNG.map((d) => (
              <path
                key={d}
                d={d}
                fill="none"
                strokeWidth="5.2"
                strokeLinecap="square"
                vectorEffect="non-scaling-stroke"
                className="stroke-gold"
              />
            ))}
          </svg>
        </div>
      </div>
      <div className="tor-karte absolute inset-x-0 bottom-0 mx-auto max-w-(--container-inhalt) md:px-8 md:pb-8">
        <div data-taglicht="" className="flex flex-col items-start gap-3 bg-gold p-6 text-tinte md:max-w-112 md:p-8">
          <h2 id="raum-band" className="text-36 leading-none font-bold text-balance md:text-48">
            {t('titel')}
          </h2>
          <p className="text-18 leading-snug text-pretty md:text-20">{t('band')}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-1">
            <Link
              href="/moschee-entdecken"
              className="inline-flex min-h-12 druck items-center gap-2 rounded-pill bg-gruen-950 px-6 text-18 font-bold text-weiss no-underline transition-colors duration-(--dauer-rueckmeldung) after:absolute after:inset-0 hover:bg-gruen-800 hover:text-weiss"
            >
              {t('bandZiel')}
              <ArrowRight aria-hidden className="size-5" />
            </Link>
            {besuch ? (
              <Link
                href={{ pathname: '/kontakt', hash: 'kontakt-besuch' }}
                className="relative z-1 inline-flex min-h-12 items-center text-18 font-bold text-current underline decoration-current decoration-2 underline-offset-6 hover:text-current hover:decoration-4"
              >
                {t('bandBesuch')}
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
