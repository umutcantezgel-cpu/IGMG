import { ArrowUpRight, MonitorPlay } from 'lucide-react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Himmel } from '@/components/website/ornament/Himmel';
import { lichtZu } from '@/lib/gebetszeiten/licht';
import { berlinerDatum, berlinTeile, zeitpunkt } from '@/lib/gebetszeiten/naechstes';
import { GEBETE, type GebetszeitTag, type Zeitquelle } from '@/lib/gebetszeiten/typen';
import { cn } from '@/lib/utils';

const HERKUNFT: Zeitquelle[] = ['import', 'igmg', 'berechnet'];
const FARBE: Record<Zeitquelle, string> = {
  import: 'bg-minze',
  igmg: 'bg-gold',
  berechnet: 'border border-gruen-100/60',
};
const LINK = 'inline-flex min-h-12 items-center gap-2 font-bold text-licht-text underline underline-offset-4 hover:text-licht-text';

/**
 * Zeitenbühne (ADR 0055): oben die Zeiten, die heute auf der Website stehen, im Licht der laufenden Gebetszeit; darunter die
 * nächsten Wochen als Reihe von Nischen, je Tag eine in der Farbe ihrer Herkunft. So ist auf einen Blick zu sehen, wie weit
 * die Tabellen reichen und ab wann die Website rechnet. Alle Uhrzeiten kommen aus der Abfrage (K-08).
 */
export async function Zeitenbuehne({ tage, jetzt, fakten }: { tage: GebetszeitTag[]; jetzt: Date; fakten: string[] }) {
  const t = await getTranslations('verwaltung.gebetszeiten');
  const datum = berlinerDatum(jetzt);
  const kommende = tage.filter((tag) => tag.datum >= datum);
  const heute = kommende.find((tag) => tag.datum === datum);
  const { h, min } = berlinTeile(jetzt);
  const naechstes = heute ? GEBETE.find((g) => g !== 'gunes' && zeitpunkt(datum, heute[g]) > jetzt) : undefined;
  const monat = (d: string) => new Intl.DateTimeFormat('de-DE', { month: 'long', timeZone: 'UTC' }).format(new Date(`${d}T12:00:00Z`));
  return (
    <section aria-labelledby="gz-stand" data-licht={heute ? lichtZu(heute, h * 60 + min) : 'ogle'} className="licht-folgt max-md:-mx-4">
      <div className="relative isolate overflow-clip bg-licht-1 text-licht-text">
        <Himmel id="zeitenbuehne" reihen={[1, 2, 3, 4]} auslauf="himmel-auslauf-links" className="-z-10 opacity-40" />
        <div className="flex flex-col gap-6 px-4 pt-6 pb-5 md:px-10 md:pt-9 md:pb-8">
          <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-1">
            <h2 id="gz-stand" className="text-24 font-bold md:text-30">
              {t('buehne.heute')}
            </h2>
            <div className="flex flex-wrap gap-x-6">
              <NextLink href="/gebetszeiten" className={LINK}>
                {t('oeffentlich')}
                <ArrowUpRight aria-hidden className="size-5" />
              </NextLink>
              <NextLink href="/gebetszeiten/anzeige" prefetch={false} className={LINK}>
                {t('vollbild')}
                <MonitorPlay aria-hidden className="size-5" />
              </NextLink>
            </div>
          </div>
          {heute ? (
            <ol className="grid grid-cols-3 gap-x-4 gap-y-5 lg:grid-cols-6">
              {GEBETE.map((g) => (
                <li
                  key={g}
                  aria-current={g === naechstes ? 'time' : undefined}
                  className="flex flex-col gap-1 border-t-2 border-licht-text pt-2.5 aria-[current=time]:border-t-8 aria-[current=time]:pt-1"
                >
                  <span className="text-18 text-licht-text-2">{t(`gebet.${g}`)}</span>
                  <span className="zeit text-30 leading-none font-bold md:text-48">{heute[g]}</span>
                </li>
              ))}
            </ol>
          ) : null}
        </div>
      </div>
      <div
        data-dunkel
        className="grid gap-8 bg-gruen-950 px-4 py-6 text-weiss md:px-10 md:py-8 2xl:grid-cols-[minmax(0,1fr)_24rem] 2xl:gap-14"
      >
        <div className="flex min-w-0 flex-col gap-4">
          <h3 className="text-20 font-bold">{t('buehne.tage', { anzahl: kommende.length })}</h3>
          <div aria-hidden className="flex items-end gap-0.5 md:gap-1">
            {kommende.map((tag, i) => (
              <span key={tag.datum} className="relative flex-1 pb-7">
                <span className={cn('block h-10 rounded-t-pill md:h-14', FARBE[tag.quelle])} />
                {i === 0 || tag.datum.endsWith('-01') ? (
                  <span className="absolute bottom-0 left-0 text-16 whitespace-nowrap text-gruen-100">
                    {i === 0 ? t('buehne.ab') : monat(tag.datum)}
                  </span>
                ) : null}
              </span>
            ))}
          </div>
          <dl className="flex flex-wrap gap-x-8 gap-y-3">
            {HERKUNFT.map((q) => (
              <div key={q} className="flex items-center gap-3">
                <span aria-hidden className={cn('h-7 w-4 rounded-t-pill', FARBE[q])} />
                <dt>{t(`buehne.herkunft.${q}`)}</dt>
                <dd className="zeit font-bold">{t('buehne.anzahl', { anzahl: kommende.filter((tag) => tag.quelle === q).length })}</dd>
              </div>
            ))}
          </dl>
        </div>
        <ul className="flex flex-col gap-3 border-t border-gruen-700 pt-5 text-18 2xl:border-t-0 2xl:border-l 2xl:pt-0 2xl:pl-10">
          {fakten.map((satz) => (
            <li key={satz} className="flex gap-3">
              <span aria-hidden className="mt-2 size-3 shrink-0 bg-gold sternform" />
              {satz}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
