import { getTranslations } from 'next-intl/server';
import type { CSSProperties, ReactNode } from 'react';
import { HilfeBand } from '@/components/verwaltung/HilfeBand';
import { Himmel } from '@/components/website/ornament/Himmel';
import { hijriText } from '@/lib/gebetszeiten/hijri';
import { berlinerDatum, berlinTeile, zeitpunkt } from '@/lib/gebetszeiten/naechstes';
import { lichtZu } from '@/lib/gebetszeiten/licht';
import { GEBETE, type GebetszeitTag } from '@/lib/gebetszeiten/typen';
import { cn } from '@/lib/utils';

/**
 * Startbühne der Verwaltung (ADR 0055, Welle 14): der Schreibtisch am Morgen. Oben die Leiste mit den Gebetszeiten – wer einen
 * Termin plant oder ans Telefon geht, sieht sie sofort –, daran hängt das Kalenderblatt (Takvim). Der Gruß steht in einer Zeile,
 * darunter liegt auf dem Brett die wartende Post (`children`, siehe `Kennzahlen`). Der Fliesenhimmel steht im Licht der
 * laufenden Gebetszeit.
 */
export async function Tagesbuehne({
  name,
  jetzt,
  zeiten,
  children,
}: {
  name: string;
  jetzt: Date;
  zeiten: GebetszeitTag | null;
  children?: ReactNode;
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
  const gruss = t('willkommen', { name });
  return (
    <div data-licht={zeiten ? lichtZu(zeiten, h * 60 + min) : 'ogle'} className="licht-folgt max-md:-mx-4 max-md:-mt-4">
      {zeiten ? (
        <section aria-label={t('tag.gebete')} className="@container relative z-1 bg-gruen-950 text-weiss">
          <ol className="grid grid-cols-5 md:grid-cols-6 gross:grid-cols-1">
            {GEBETE.map((g) => {
              const dran = g === naechstes;
              return (
                <li
                  key={g}
                  className={cn(
                    'flex min-w-0 flex-col items-center gap-0.5 py-2 @4xl:flex-row @4xl:items-baseline @4xl:justify-center @4xl:gap-2.5 @4xl:py-2.5 gross:flex-row gross:justify-between gross:px-4 gross:py-1',
                    g === 'gunes' && 'max-md:hidden',
                    dran ? 'bg-gold text-gruen-950' : vorbei.includes(g) && 'text-gruen-100',
                  )}
                >
                  <span className="text-16 leading-tight">{tg(g)}</span>
                  <span className="zeit text-18 leading-tight font-bold md:text-20">{zeiten[g]}</span>
                  {dran ? <span className="sr-only">{t('tag.naechstes')}</span> : null}
                </li>
              );
            })}
          </ol>
        </section>
      ) : null}
      <div className="pult text-licht-text">
        <div className="pult-wand bg-licht-1">
          <Himmel id="tagesbuehne" reihen={[1, 2, 3]} auslauf="pult-auslauf" />
        </div>
        <div className="pult-gruss">
          <h1 className="font-text text-18 leading-snug font-bold tracking-normal text-licht-text-2">
            <span className="sr-only">{tv('titel')}: </span>
            {t('titel')}
          </h1>
          <p className="gruss-zeile" style={{ '--zeichen': gruss.length } as CSSProperties}>
            {gruss}
          </p>
        </div>
        <time dateTime={heute} data-taglicht="" className="pult-blatt kalenderblatt bg-weiss text-tinte shadow-s2">
          <span className="text-16 font-bold max-md:sr-only md:text-18">{teil({ weekday: 'long' })}</span>
          <span aria-hidden className="text-16 leading-tight font-bold md:hidden">
            {teil({ weekday: 'short' })}
          </span>
          <span className="zeit text-48 leading-none text-gruen-800 md:my-1 md:text-anzeige-96">{teil({ day: 'numeric' })}</span>
          <span className="text-16 leading-tight">
            {teil({ month: 'long' })}
            <span className="max-md:sr-only"> {teil({ year: 'numeric' })}</span>
          </span>
          <span className="text-16 leading-snug text-tinte-2 max-md:sr-only">{hijriText(heute, 'de')}</span>
        </time>
        {children}
        <HilfeBand amBrett />
      </div>
    </div>
  );
}
