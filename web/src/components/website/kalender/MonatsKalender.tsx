import { getTranslations } from 'next-intl/server';
import { Gitter } from '@/components/website/ornament/Gitter';
import { Text } from '@/components/website/Text';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { hijriDatum, hijriText } from '@/lib/gebetszeiten/hijri';
import { datumLang, uhrzeit } from '@/lib/i18n/format';
import { text } from '@/lib/i18n/inhalt';
import { deckt, type KalenderTag } from '@/lib/kalender/abgleich';
import { hijriMonatText, monatText, monatsRaster, wochentagNamen } from '@/lib/kalender/raster';
import { cn } from '@/lib/utils';
import type { KalenderTermin } from '@/server/queries/kalender';
import { SternMarke, TerminMarke } from './Marken';
import { hijriStufe } from './stufe';

export const LOCALE: Record<Locale, string> = { de: 'de-DE', tr: 'tr-TR', en: 'en-GB' };

/** Titel eines besonderen Tags: Vorschlag aus den Sprachdateien, bestätigter Eintrag aus der Datenbank. */
export function tagTitel(tag: KalenderTag, sprache: Locale, t: (k: string) => string): string {
  return tag.schluessel ? t(`tage.${tag.schluessel}`) : text(tag.titel, sprache);
}

export function datumVon(datum: string): Date {
  return new Date(`${datum}T12:00:00Z`);
}

const ARABISCH = new Intl.DateTimeFormat('ar-u-ca-islamic-umalqura-nu-latn', { month: 'long', timeZone: 'UTC' });

/**
 * Ein Monat des Gemeindekalenders: Raster (Tabelle Mo–So mit gregorianischem und Hidschri-Tag, Achtstern-Marken,
 * Ramadan-Tönung, „heute“) und dazu die Einträge des Monats als Liste. `gross` ist das Monatsblatt des laufenden Monats
 * auf Zypresse (ADR 0055): riesiger Monatsname, die Hidschri-Monate im arabischen Schriftbild, heute als goldenes Feld; die
 * übrigen Monate stehen ruhig ohne Kasten, Kopf, Raster und Einträge auf gemeinsamen Linien (subgrid, `KalenderJahr`). Die Tabelle trägt alles auch als Text (sr-only), damit sie ohne Bild
 * verständlich bleibt. Reine Server-Komponente, druckbar.
 */
export async function MonatsKalender({
  monat,
  sprache,
  heute,
  tage,
  termine,
  gross = false,
}: {
  monat: string;
  sprache: Locale;
  heute: string;
  tage: KalenderTag[];
  termine: KalenderTermin[];
  gross?: boolean;
}) {
  const t = await getTranslations('kalender');
  const tv = (k: string) => t(k);
  const raster = monatsRaster(monat);
  const stufe = hijriStufe(raster.wochen);
  const locale = LOCALE[sprache];
  const name = monatText(monat, locale);
  const [monatsname, jahr] = name.split(/\s+(?=\d{4}$)/);
  const wochentage = wochentagNamen(locale);
  const hijriMonate = raster.hijriMonate.map((h) => hijriMonatText(h.ab, locale)).join(' – ');
  const imMonat = (d: string) => d.startsWith(monat);
  const tageImMonat = tage.filter((tag) => imMonat(tag.datum));
  const termineImMonat = termine.filter((x) => imMonat(x.datum));
  const id = `monat-${monat}`;
  const leise = gross ? 'text-weiss' : 'text-tinte-2';

  const tabelle = (
    <table className="w-full table-fixed border-collapse">
      <caption className="sr-only">{t('tabelle', { monat: name })}</caption>
      <thead>
        <tr>
          {wochentage.map((w) => (
            <th key={w.lang} scope="col" className={cn('pb-2 text-left font-bold', gross ? 'pl-1.5 text-18 md:pl-3' : 'pl-1.5 text-16')}>
              <abbr title={w.lang} className="no-underline">
                {w.kurz.replace('.', '')}
              </abbr>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {raster.wochen.map((woche) => (
          <tr key={woche[0].datum} className={cn('border-t-2', gross ? 'border-weiss/35' : 'border-tinte/20')}>
            {woche.map((tag) => {
              if (!tag.imMonat) return <td key={tag.datum} />;
              const besondere = tage.filter((b) => deckt(b, tag.datum));
              const hatTermin = termine.some((x) => x.datum === tag.datum);
              const ramadan = tag.hijri.monat === 9;
              const istHeute = tag.datum === heute;
              const vorbei = tag.datum < heute;
              const kante = stufe.get(tag.datum);
              return (
                <td key={tag.datum} className="p-0 align-top">
                  <div
                    data-datum={tag.datum}
                    data-heute={istHeute ? '' : undefined}
                    className={cn(
                      'relative flex flex-col items-start',
                      gross ? 'min-h-15 px-1.5 pt-1.5 pb-1 md:min-h-28 md:px-3 md:pt-3' : 'min-h-16 px-1.5 pt-1.5 pb-1',
                      gross && vorbei && 'text-minze',
                      ramadan && (gross ? 'bg-weiss/12' : 'bg-(--ramadan-tag) [print-color-adjust:exact]'),
                      gross && besondere.length > 0 && 'bg-gruen-950/45',
                      istHeute && (gross ? 'bg-gold text-tinte' : 'bg-zypresse text-weiss'),
                    )}
                  >
                    {/* Stufe zum neuen Hidschri-Monat */}
                    {kante?.oben ? <span aria-hidden className="absolute -top-0.5 right-0 -left-px h-0.5 bg-gold" /> : null}
                    {kante?.links ? <span aria-hidden className="absolute -top-0.5 bottom-0 -left-px w-0.5 bg-gold" /> : null}
                    <span className={cn('zeit leading-none', gross ? 'text-24 md:text-[clamp(2.25rem,3.2vw,3rem)]' : 'text-24')}>
                      {tag.tag}
                    </span>
                    <span
                      className={cn(
                        'leading-tight',
                        gross ? 'mt-0.5 text-16 md:mt-1.5 md:text-18' : 'mt-0.5 text-16',
                        !istHeute && !(gross && vorbei) && leise,
                        kante?.links && 'font-bold',
                      )}
                      aria-hidden="true"
                    >
                      {tag.hijri.tag}
                    </span>
                    <span className="sr-only">
                      {`, ${t('hijriTag', { tag: tag.hijri.tag })}`}
                      {ramadan ? `, ${t('ramadan')}` : ''}
                      {istHeute ? <span data-nur-heute>{`, ${t('heute')}`}</span> : null}
                      {besondere.map((b) => `, ${tagTitel(b, sprache, tv)}${b.vorlaeufig ? ` (${t('vorlaeufig')})` : ''}`).join('')}
                    </span>
                    {besondere.length || hatTermin ? (
                      <span
                        className={cn(
                          'absolute right-0.5 bottom-1 flex items-center gap-1 md:right-2 md:bottom-2',
                          gross && 'md:right-1 md:bottom-1',
                        )}
                        aria-hidden="true"
                      >
                        {hatTermin ? <TerminMarke className={gross ? 'size-3 md:size-4' : 'size-3'} /> : null}
                        {besondere.length ? (
                          <SternMarke
                            vorlaeufig={besondere.every((b) => b.vorlaeufig)}
                            className={
                              gross
                                ? cn('size-5 md:size-12 wand:size-16', !istHeute && 'text-gold')
                                : cn('size-5 md:size-6', !istHeute && 'text-gruen-700')
                            }
                          />
                        ) : null}
                      </span>
                    ) : null}
                  </div>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );

  const liste =
    tageImMonat.length || termineImMonat.length ? (
      <ul className="flex flex-col gap-3">
        {tageImMonat.map((b) => (
          <li key={b.id} className="flex gap-3">
            <SternMarke vorlaeufig={b.vorlaeufig} className={cn('mt-0.5 size-6', gross ? 'text-gold' : 'text-gruen-700')} />
            <div className="flex min-w-0 flex-col">
              <span className="text-18 leading-snug font-bold">
                {b.schluessel ? t(`tage.${b.schluessel}`) : <Text feld={b.titel} sprache={sprache} />}
                {b.tage > 1 ? <span className={cn('font-normal', leise)}> · {t('dauer', { anzahl: b.tage })}</span> : null}
              </span>
              <span className={cn('text-16', leise)}>
                <time dateTime={b.datum}>{datumLang(datumVon(b.datum), sprache)}</time>
                {' · '}
                {hijriText(b.datum, locale)}
                {/* Sichtbar steht das einmal über der Liste der besonderen Tage */}
                {b.vorlaeufig ? <span className="sr-only"> · {t('vorlaeufig')}</span> : ` · ${t('bestaetigt')}`}
              </span>
            </div>
          </li>
        ))}
        {termineImMonat.map((x) => (
          <li key={`${x.id}-${x.beginn}`} className="flex gap-3">
            <TerminMarke className="mt-4 mr-1 ml-1 size-4" />
            <div className="flex min-w-0 flex-col">
              <Link
                href={{ pathname: '/veranstaltungen/[slug]', params: { slug: x.slug } }}
                className="inline-flex min-h-12 items-center text-18 font-bold text-current underline decoration-2 underline-offset-4 outline-current hover:decoration-4"
              >
                <Text feld={x.titel} sprache={sprache} />
              </Link>
              <span className={cn('text-16', leise)}>
                <time dateTime={x.beginn}>{datumLang(new Date(x.beginn), sprache)}</time>
                {' · '}
                {x.ganztaegig ? t('ganztaegig') : uhrzeit(new Date(x.beginn), sprache)}
              </span>
            </div>
          </li>
        ))}
      </ul>
    ) : (
      // Leere Monate bleiben im Bild still; vorgelesen und gedruckt steht der Satz da
      <p className={cn('text-18', leise, !gross && 'sr-only')}>{t('imMonat.keine')}</p>
    );

  if (gross) {
    return (
      <section
        id={id}
        aria-labelledby={`${id}-titel`}
        className="grid scroll-mt-6 break-inside-avoid gap-x-14 gap-y-5 md:gap-y-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)] lg:grid-rows-[auto_1fr]"
      >
        <div className="@container flex min-w-0 flex-col gap-2 md:gap-6">
          <h2
            id={`${id}-titel`}
            className="flex flex-wrap gap-x-[0.3em] text-[clamp(2rem,12cqi,3rem)] leading-[0.95] font-bold text-weiss md:flex-col md:text-[clamp(3rem,19cqi,6rem)]"
          >
            <span>{monatsname}</span> <span className="zeit text-gold">{jahr}</span>
          </h2>
          <div className="flex flex-col gap-2">
            {/* Hidschri-Monate als Schriftbild; dieselben Namen stehen darunter lesbar */}
            <p
              lang="ar"
              dir="rtl"
              aria-hidden="true"
              className="flex flex-wrap justify-end gap-x-5 font-kufi text-[1.625rem] leading-normal md:gap-x-6 md:text-[clamp(2.25rem,13cqi,4.25rem)]"
            >
              {raster.hijriMonate.map((h) => (
                <span key={h.ab}>{ARABISCH.format(datumVon(h.ab))}</span>
              ))}
            </p>
            <p className="text-18 text-balance md:text-20">{t('hijriSpanne', { monate: hijriMonate })}</p>
          </div>
        </div>
        <div className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">{tabelle}</div>
        <div className="border-t-2 border-weiss/35 pt-5 lg:col-start-1 lg:row-start-2 lg:self-end">{liste}</div>
      </section>
    );
  }
  return (
    <section id={id} aria-labelledby={`${id}-titel`} className="row-span-3 grid scroll-mt-6 break-inside-avoid grid-rows-subgrid gap-y-5">
      <header className="flex flex-col gap-1 border-t-4 border-tinte pt-4">
        <h2 id={`${id}-titel`} className="text-36 leading-tight font-bold">
          {monatsname} <span className="zeit font-medium text-tinte-3">{jahr}</span>
        </h2>
        <p className="text-18 text-pretty text-tinte-2">{t('hijriSpanne', { monate: hijriMonate })}</p>
      </header>
      {tabelle}
      {liste}
    </section>
  );
}

/**
 * Platte zum Jahreswechsel zwischen den Monaten: das neue Jahr als Zahl, darunter die Hidschri-Jahre, die hineinfallen.
 * Mit ihr füllen die elf folgenden Monate zwölf gleiche Felder.
 */
export async function KalenderJahr({ jahr }: { jahr: string }) {
  const t = await getTranslations('kalender');
  const [von, bis] = [`${jahr}-01-01`, `${jahr}-12-31`].map((d) => hijriDatum(d).jahr);
  return (
    <div className="goldbuehne @container relative isolate row-span-3 flex flex-col justify-between gap-10 overflow-clip rounded-lg p-4 text-tinte max-md:[--wischbreite:10.5rem] md:p-8">
      <Gitter
        art="acht"
        winkel={67.5}
        groesse={148}
        strich={2}
        className="absolute inset-0 -z-10 size-full mask-t-from-55% mask-t-to-80% text-gold-tief/60"
      />
      <p className="-ml-[0.04em] font-display text-[36cqi] leading-none font-extrabold tracking-tight tabular-nums">{jahr}</p>
      <p className="w-fit bg-tinte px-3 py-2 text-18 leading-snug font-bold text-weiss md:rounded-pill md:px-5 md:leading-normal">
        {t('hijriSpanne', { monate: von === bis ? `${von}` : `${von} – ${bis}` })}
      </p>
    </div>
  );
}
