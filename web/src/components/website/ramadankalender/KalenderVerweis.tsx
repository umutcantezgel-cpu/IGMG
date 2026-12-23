import '@/app/gestaltung/fenster.css';
import { ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Gitter } from '@/components/website/ornament/Gitter';
import { Link } from '@/i18n/link';
import { fensterTage } from '@/lib/ramadankalender/tage';
import { Bild } from './Bild';
import { FensterForm, LadenMuster, type Zustand } from './FensterForm';

/** Was die Reihe zeigt: Tag und Zustand – drei Fenster leuchten, eines steht einen Spalt offen */
const REIHE: readonly [number, Zustand][] = [
  [4, 'offen'],
  [7, 'offen'],
  [10, 'heute'],
  [12, 'zu'],
  [20, 'offen'],
  [22, 'zu'],
];

/** Verweis auf den Ramadankalender (ADR 0055): eine Fensterreihe bei Nacht, darüber Satz und Weg */
export async function KalenderVerweis() {
  const t = await getTranslations('ramadankalender');
  const tage = fensterTage(30, 0);
  return (
    <section aria-labelledby="kinder-kalender" className="relative isolate overflow-clip bg-zypresse text-weiss print:hidden">
      <Gitter art="acht" groesse={112} className="absolute inset-0 -z-10 size-full text-weiss/8" />
      <LadenMuster />
      <div className="mx-auto flex max-w-(--container-inhalt) flex-wrap items-end justify-between gap-x-14 gap-y-6 px-4 pt-14 pb-10 md:px-8 md:pt-20 md:pb-14">
        <div className="max-w-2xl">
          <h2 id="kinder-kalender" className="text-display-2 font-bold text-balance">
            {t('verweis.titel')}
          </h2>
          <p className="mt-4 text-20 leading-einleitung text-pretty">{t('verweis.text')}</p>
        </div>
        <Link
          href="/ramadankalender"
          className="inline-flex min-h-14 druck items-center gap-2 rounded-pill bg-gold px-6 text-20 font-bold text-tinte no-underline outline-weiss transition-colors duration-(--dauer-rueckmeldung) hover:bg-weiss hover:text-tinte"
        >
          {t('verweis.knopf')}
          <ArrowRight aria-hidden className="size-5" />
        </Link>
      </div>
      <ul aria-hidden="true" className="fk-wand fk-reihe">
        {REIHE.map(([nr, zustand]) => {
          const tag = tage[nr - 1];
          return tag ? (
            <li key={nr}>
              <span className="fk-fenster" data-zustand={zustand}>
                <FensterForm nr={nr} bild={<Bild tag={tag} phase={0.5} />} />
              </span>
            </li>
          ) : null;
        })}
      </ul>
    </section>
  );
}
