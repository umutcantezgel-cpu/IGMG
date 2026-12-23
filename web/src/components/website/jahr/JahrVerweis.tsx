import '@/app/gestaltung/jahr.css';
import { ArrowRight } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import { datumVon, LOCALE } from '@/components/website/kalender/MonatsKalender';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { jahresWand, STUECK } from '@/lib/kalender/jahreswand';
import { heuteBerlin } from '@/lib/zeit/heute';
import { ladeBesondereTage, ladeTreffenTage } from '@/server/queries/kalender';
import { Jahreswand, WandMuster } from './Jahreswand';

/** Verweis auf „Unser Jahr“ (ADR 0055): das laufende Wandstück (14 Wochen) randlos, daneben ein Satz und der Weg zur Wand */
export async function JahrVerweis() {
  const sprache = (await getLocale()) as Locale;
  const [t, heute] = await Promise.all([getTranslations('unserJahr'), heuteBerlin()]);
  const [von, bis] = [`${heute.jahr}-01-01`, `${heute.jahr}-12-31`];
  const [besondere, treffen] = await Promise.all([ladeBesondereTage(von, bis), ladeTreffenTage(von, bis)]);
  const wand = jahresWand(heute.jahr, heute.datum, besondere);
  const stueck = Math.floor((wand.tage.findLast((x) => x.vergangen)?.spalte ?? 0) / STUECK);
  const kurz = new Intl.DateTimeFormat(LOCALE[sprache], { month: 'short', timeZone: 'UTC' });
  return (
    <section
      aria-labelledby="jahr-verweis"
      className="jahr-verweis grid bg-gruen-950 text-weiss lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] print:hidden"
    >
      <WandMuster />
      <div className="flex flex-col items-start justify-center gap-5 px-4 pt-12 pb-8 md:px-8 lg:py-12 lg:pl-[max(2rem,calc((100%/0.4-var(--container-inhalt))/2+2rem))]">
        <h2 id="jahr-verweis" className="text-36 leading-tight font-bold text-balance md:text-48">
          {t('verweis.titel')}
        </h2>
        <p className="max-w-md text-20 leading-einleitung text-pretty">{t('verweis.text')}</p>
        <Link
          href="/unser-jahr"
          className="inline-flex min-h-14 druck items-center gap-2 rounded-pill bg-gold px-6 text-20 font-bold text-tinte no-underline transition duration-(--dauer-rueckmeldung) hover:bg-weiss hover:text-tinte"
        >
          {t('verweis.knopf')}
          <ArrowRight aria-hidden className="size-5" />
        </Link>
      </div>
      <Jahreswand
        wand={wand}
        treffen={new Set(treffen)}
        eintraege={[]}
        monate={Array.from({ length: 12 }, (_, i) => kurz.format(datumVon(`2026-${String(i + 1).padStart(2, '0')}-01`)).replace('.', ''))}
        heute={t('heute')}
        stuecke={[stueck]}
      />
    </section>
  );
}
