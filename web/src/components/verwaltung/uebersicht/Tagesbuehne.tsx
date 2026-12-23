import { getTranslations } from 'next-intl/server';
import { Himmel } from '@/components/website/ornament/Himmel';
import { hijriText } from '@/lib/gebetszeiten/hijri';
import { berlinerDatum, berlinTeile, zeitpunkt } from '@/lib/gebetszeiten/naechstes';
import { lichtZu } from '@/lib/gebetszeiten/licht';
import { GEBETE, type GebetszeitTag } from '@/lib/gebetszeiten/typen';
import { cn } from '@/lib/utils';

/**
 * Startbühne der Verwaltung (ADR 0055): der heutige Tag. Der Fliesenhimmel steht im Licht der laufenden Gebetszeit, rechts
 * hängt das Kalenderblatt (Takvim), unten laufen die Gebetszeiten des Tages durch – wer einen Termin plant oder ans Telefon
 * geht, sieht sie sofort. Der Satz unter der Begrüßung sagt, ob etwas wartet.
 */
export async function Tagesbuehne({
  name,
  wartet,
  jetzt,
  zeiten,
}: {
  name: string;
  /** Offene Vorgänge zusammen; null, wenn die Person keinen Bereich mit Vorgängen hat */
  wartet: number | null;
  jetzt: Date;
  zeiten: GebetszeitTag | null;
}) {
  const [t, tv, tg] = await Promise.all([
    getTranslations('verwaltung.uebersicht'),
    getTranslations('verwaltung'),
    getTranslations('verwaltung.gebetszeiten.gebet'),
  ]);
  const heute = berlinerDatum(jetzt);
  const teil = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('de-DE', { ...o, timeZone: 'Europe/Berlin' }).format(jetzt);
  const vorbei = zeiten ? GEBETE.filter((g) => zeitpunkt(heute, zeiten[g]) <= jetzt) : [];
  const naechstes = zeiten ? GEBETE.find((g) => g !== 'gunes' && zeitpunkt(heute, zeiten[g]) > jetzt) : undefined;
  const { h, min } = berlinTeile(jetzt);
  return (
    <div data-licht={zeiten ? lichtZu(zeiten, h * 60 + min) : 'ogle'} className="licht-folgt max-md:-mx-4 max-md:-mt-6">
      <div className="relative isolate overflow-clip bg-licht-1 text-licht-text">
        <Himmel id="tagesbuehne" reihen={[1, 2, 3, 4]} auslauf="himmel-auslauf-links" className="-z-10" />
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 px-4 pt-6 pb-5 md:gap-x-10 md:px-10 md:pt-10 md:pb-9">
          <div className="flex min-w-0 flex-col gap-1 md:min-h-60 md:gap-2">
            <h1 className="font-text text-18 font-bold tracking-normal text-licht-text-2 md:text-20">
              <span className="sr-only">{tv('titel')}: </span>
              {t('titel')}
            </h1>
            <p className="font-display text-display-2 leading-tight font-bold text-balance break-words md:text-display-1">
              {t('willkommen', { name })}
            </p>
            {wartet === null ? null : <p className="mt-1 text-18 font-bold md:mt-auto md:text-24">{t('tag.wartet', { anzahl: wartet })}</p>}
          </div>
          <time
            dateTime={heute}
            className="kalenderblatt flex w-26 flex-col items-center bg-weiss pt-5 pb-3 text-tinte shadow-s2 md:w-60 md:pt-8 md:pb-5"
          >
            <span className="text-16 font-bold max-md:sr-only md:text-20">{teil({ weekday: 'long' })}</span>
            <span aria-hidden className="text-16 font-bold md:hidden">
              {teil({ weekday: 'short' })}
            </span>
            <span className="mt-1 zeit text-anzeige-64 leading-none text-gruen-800 md:mt-3 md:text-anzeige-144">
              {teil({ day: 'numeric' })}
            </span>
            <span className="text-16 md:text-18">
              {teil({ month: 'long' })}
              <span className="max-md:sr-only"> {teil({ year: 'numeric' })}</span>
            </span>
            <span className="mt-1 text-16 text-tinte-2 max-md:sr-only">{hijriText(heute, 'de')}</span>
          </time>
        </div>
      </div>
      {zeiten ? (
        <section aria-label={t('tag.gebete')} className="@container bg-gruen-950 text-weiss">
          <ol className="grid grid-cols-5 md:grid-cols-6">
            {GEBETE.map((g) => {
              const dran = g === naechstes;
              return (
                <li
                  key={g}
                  className={cn(
                    'flex min-w-0 flex-col items-center gap-0.5 py-2.5 @4xl:flex-row @4xl:items-baseline @4xl:justify-center @4xl:gap-2.5 @4xl:py-3.5',
                    g === 'gunes' && 'max-md:hidden',
                    dran ? 'bg-gold text-gruen-950' : vorbei.includes(g) && 'text-gruen-100',
                  )}
                >
                  <span className="text-16 leading-tight">{tg(g)}</span>
                  <span className="zeit text-18 leading-tight font-bold md:text-24">{zeiten[g]}</span>
                  {dran ? <span className="sr-only">{t('tag.naechstes')}</span> : null}
                </li>
              );
            })}
          </ol>
        </section>
      ) : null}
    </div>
  );
}
