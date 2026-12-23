import { getLocale, getTranslations } from 'next-intl/server';
import { Gitter } from '@/components/website/ornament/Gitter';
import { textMitSprache } from '@/components/website/Text';
import type { Locale } from '@/i18n/routing';
import { hijriText } from '@/lib/gebetszeiten/hijri';
import { GEBETE } from '@/lib/gebetszeiten/typen';
import type { KalenderTag } from '@/lib/kalender/abgleich';
import { tagPlus } from '@/lib/kalender/raster';
import { halbjahr } from '@/lib/kalender/takvim';
import { ladeGebetszeitenJahr } from '@/server/queries/gebetszeiten';
import { Abreissblock } from './Abreissblock';

const LOCALE: Record<Locale, string> = { de: 'de-DE', tr: 'tr-TR', en: 'en-GB' };
/** So viele Blätter hängen am Block */
const BLAETTER = 45;

/**
 * Takvim (ADR 0055): der türkische Abreißkalender. Je Tag ein Blatt mit Hidschri-Datum, alter Zählung und Gebetszeiten; der
 * Server beschriftet die Blätter, im Browser reißt man sie ab.
 */
export async function Takvim({ tage }: { tage: readonly KalenderTag[] }) {
  const sprache = (await getLocale()) as Locale;
  const [t, tg, tl, jahr] = await Promise.all([
    getTranslations('kalender'),
    getTranslations('gebetszeiten'),
    getTranslations('leiste'),
    ladeGebetszeitenJahr(),
  ]);
  const text = (o: Intl.DateTimeFormatOptions) => {
    const f = new Intl.DateTimeFormat(LOCALE[sprache], { ...o, timeZone: 'UTC' });
    return (datum: string) => f.format(new Date(`${datum}T00:00:00Z`));
  };
  const monat = text({ month: 'long' });
  const wochentag = text({ weekday: 'long' });
  const blaetter = jahr.tage.slice(jahr.heute, jahr.heute + BLAETTER).map((g) => {
    const besonders = tage.find((b) => b.datum <= g.datum && g.datum <= tagPlus(b.datum, b.tage - 1));
    const halb = halbjahr(g.datum);
    return {
      datum: g.datum,
      monat: monat(g.datum),
      wochentag: wochentag(g.datum),
      hijri: hijriText(g.datum, LOCALE[sprache]),
      zaehlung: t(`takvim.${halb.name}`, { tag: halb.tag }),
      besonders: besonders
        ? besonders.schluessel
          ? t(`tage.${besonders.schluessel}`)
          : textMitSprache(besonders.titel, sprache).text
        : null,
      vorlaeufig: besonders?.vorlaeufig ? t('vorlaeufig') : null,
      zeiten: GEBETE.map((gebet) => g[gebet]),
    };
  });
  return (
    <section aria-labelledby="takvim" className="relative isolate overflow-clip bg-koralle text-weiss print:hidden">
      <Gitter
        art="acht"
        winkel={67.5}
        groesse={196}
        strich={2}
        className="absolute inset-0 -z-10 size-full mask-r-from-0% mask-r-to-70% text-weiss/20"
      />
      <Abreissblock
        blaetter={blaetter}
        gebete={GEBETE.map((g) => ({ licht: g, name: tl(g) }))}
        texte={{
          abreissen: t('takvim.abreissen'),
          zuruecklegen: t('takvim.zuruecklegen'),
          heute: t('takvim.heute'),
        }}
        stand={jahr.vorlaeufig ? tg('berechnetVorlaeufig') : null}
      >
        <h2 id="takvim" className="text-display-1 font-bold text-balance">
          {t('takvim.titel')}
        </h2>
        <p className="max-w-text text-18 leading-snug max-lg:order-3 md:text-20 md:leading-einleitung">{t('takvim.text')}</p>
        <p className="max-w-text text-18 max-lg:order-3">{t('takvim.zaehlung')}</p>
      </Abreissblock>
    </section>
  );
}
