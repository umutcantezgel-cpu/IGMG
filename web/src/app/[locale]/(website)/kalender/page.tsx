import { ArrowRight, CalendarPlus, Printer } from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { Fragment } from 'react';
import { Verweisliste } from '@/components/website/dachverband/Verweisliste';
import { DruckKnopf } from '@/components/website/gebetszeiten/DruckKnopf';
import { Jahresblatt } from '@/components/website/kalender/Jahresblatt';
import { SternMarke, TerminMarke } from '@/components/website/kalender/Marken';
import { Mondjahr } from '@/components/website/kalender/Mondjahr';
import { NaechsterTag } from '@/components/website/kalender/NaechsterTag';
import { datumVon, KalenderJahr, LOCALE, MonatsKalender } from '@/components/website/kalender/MonatsKalender';
import { Takvim } from '@/components/website/kalender/takvim/Takvim';
import { Gitter } from '@/components/website/ornament/Gitter';
import { PageHeader } from '@/components/website/PageHeader';
import { Register, Registerzeile } from '@/components/website/Registerzeile';
import { RichText } from '@/components/website/RichText';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { Text } from '@/components/website/Text';
import { webcalAdresse } from '@/components/website/veranstaltungen/KalenderAbo';
import { WissenErklaerung } from '@/components/website/wissen/WissenErklaerung';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { hijriDatum, hijriText } from '@/lib/gebetszeiten/hijri';
import { datumLang } from '@/lib/i18n/format';
import { folgemonate, monatText, tageImMonat } from '@/lib/kalender/raster';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { heuteBerlin } from '@/lib/zeit/heute';
import { ladeBesondereTage, ladeKalenderTermine } from '@/server/queries/kalender';

export const ensureStatic = 'navigation';

const TEXTLINK =
  'inline-flex min-h-12 items-center gap-2 text-18 font-bold text-current underline decoration-2 underline-offset-4 hover:decoration-4';

/** Kurzer Monatsname ohne Punkt („Dez“) – immer der Anfang des vollen Namens im `aria-label`. */
const monatKurz = (monat: string, locale: string) =>
  new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' }).format(datumVon(`${monat}-01`)).replace('.', '');

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('seo.kalender');
  return metadatenFuer({ pfad: '/kalender', titel: t('titel'), beschreibung: t('beschreibung') });
}

/**
 * Kalender (AUFTRAG 3.10): zwölf Monate ab dem laufenden mit Hidschri-Tagen, besonderen Tagen (geprüft oder
 * „vorläufig – berechnet“), Veranstaltungen und iCal-Abo der besonderen Tage. Achtstern-Marken statt Mondsicheln.
 * Aufbau (ADR 0055): das Monatsblatt des laufenden Monats auf Kobalt, der nächste besondere Tag mit einem Stern je Tag bis dahin, das Register der besonderen Tage, der Abreißblock (Takvim), der Bogen „Gut
 * zu wissen“ mit den Zeichen und die übrigen elf Monate ohne Kästen, dazwischen die goldene Platte des neuen Jahres. Statisch; „heute“ kommt aus dem stündlich erneuerten
 * Datum (`heuteBerlin`). Danach das Mondjahr: jeder Tag als Mondphase. Gedruckt wird das Jahresblatt (eine Seite A4). Unter „Gut zu wissen“ der Satz
 * zur verbindlichen Bekanntgabe durch die IGMG mit Links (Gelehrtenrat, Feste), darunter die Erklärung zum islamischen
 * Kalender (Plan Marktstart P7).
 */
export default async function KalenderSeite() {
  const sprache = (await getLocale()) as Locale;
  const locale = LOCALE[sprache];
  const [t, tk, heute] = await Promise.all([getTranslations('kalender'), getTranslations('kopf'), heuteBerlin()]);
  const monate = folgemonate(heute.datum.slice(0, 7), 12);
  const von = `${monate[0]}-01`;
  const bis = `${monate.at(-1)}-${String(tageImMonat(monate.at(-1)!)).padStart(2, '0')}`;
  const [tage, { termine, regelmaessig }] = await Promise.all([ladeBesondereTage(von, bis), ladeKalenderTermine(von, bis)]);
  const kommend = tage.filter((b) => b.datum >= heute.datum);
  const [naechster] = kommend;
  const icalPfad = `/api/ical/${sprache}/kalender`;
  const ramadanImZeitraum = tage.some((b) => b.art === 'ramadan_beginn');

  return (
    <Seitenrahmen bereich="islam" seite="kalender" sprachZiel="/kalender" pfad={[{ label: tk('islam') }, { label: t('titel') }]}>
      {/* Gedruckt wird nur das Jahresblatt: ein Blatt A4 zum Aufhängen */}
      <Jahresblatt monate={monate} sprache={sprache} tage={tage} termine={termine} />
      <div className="print:hidden">
        <div className="kopf-knapp">
          <PageHeader
            wand="islam"
            kennung={t('kennung')}
            titel={t('titel')}
            untertitel={t('untertitel')}
            kante="var(--color-kobalt)"
            kinder={
              <p className="flex flex-wrap gap-x-4 zeit text-20 leading-snug md:text-24">
                <time dateTime={heute.datum}>{datumLang(datumVon(heute.datum), sprache)}</time>
                <span>{hijriText(heute.datum, locale)}</span>
              </p>
            }
          />
        </div>

        {/* Das Blatt des laufenden Monats: die eine große Fläche der Seite */}
        <div className="relative isolate -mt-px overflow-clip bg-kobalt text-weiss">
          <Gitter
            art="acht"
            winkel={67.5}
            groesse={168}
            strich={2}
            className="absolute inset-0 -z-10 size-full mask-r-from-10% mask-r-to-45% text-weiss/12"
          />
          <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-6 px-4 pt-6 pb-8 md:gap-10 md:px-8 md:py-abschnitt-klein">
            <MonatsKalender gross monat={monate[0]} sprache={sprache} heute={heute.datum} tage={tage} termine={termine} />
            <nav aria-label={t('inhalt')}>
              <ul className="wischreihe border-t-2 border-weiss [--wischbreite:4rem] md:grid md:grid-cols-6 md:gap-x-2 lg:grid-cols-12">
                {monate.map((m, i) => (
                  <li key={m}>
                    {/* Der Name beginnt mit dem sichtbaren Text (Sprachsteuerung, WCAG 2.5.3) */}
                    <a
                      href={`#monat-${m}`}
                      aria-label={`${monatKurz(m, locale)} ${m.slice(0, 4)} – ${t('zumMonat', { monat: monatText(m, locale) })}`}
                      className="group flex min-h-18 flex-col justify-start border-t-6 border-transparent pt-2 text-weiss no-underline outline-weiss transition-colors duration-(--dauer-rueckmeldung) hover:border-gold hover:text-gold"
                    >
                      <span className="font-display text-20 leading-tight font-bold md:text-24">{monatKurz(m, locale)}</span>{' '}
                      <span className="text-16 leading-tight tabular-nums">{i === 0 || m.endsWith('-01') ? m.slice(0, 4) : ' '}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>

        {naechster ? (
          <NaechsterTag
            heute={heute.datum}
            datum={naechster.datum}
            titel={naechster.schluessel ? t(`tage.${naechster.schluessel}`) : <Text feld={naechster.titel} sprache={sprache} />}
            angaben={`${datumLang(datumVon(naechster.datum), sprache)} · ${hijriText(naechster.datum, locale)}`}
            vorlaeufig={naechster.vorlaeufig}
          />
        ) : null}

        <section
          aria-labelledby="kalender-besondere"
          className="mx-auto grid max-w-(--container-inhalt) items-start gap-x-14 gap-y-6 px-4 py-abschnitt md:gap-y-10 md:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)]"
        >
          <div className="contents lg:sticky lg:top-8 lg:flex lg:flex-col lg:gap-10">
            <div className="flex flex-col gap-4">
              <h2 id="kalender-besondere" className="text-display-2 font-bold text-balance">
                {t('besondereTitel')}
              </h2>
              <p className="text-20 text-tinte-2">{t('besondereEinleitung')}</p>
              <p className="flex max-w-text items-start gap-3 text-18">
                <SternMarke vorlaeufig className="mt-0.5 size-6 text-kobalt" />
                {t('vorlaeufigLang')}
              </p>
              {ramadanImZeitraum ? (
                <Link href="/ramadan" className={TEXTLINK}>
                  {t('ramadanLink')}
                  <ArrowRight aria-hidden className="size-5" />
                </Link>
              ) : null}
            </div>
            <section aria-labelledby="kalender-abo" className="flex flex-col gap-3 border-t-2 border-tinte pt-5 max-lg:order-last">
              <h2 id="kalender-abo" className="text-24 leading-tight font-bold">
                {t('abo.titel')}
              </h2>
              <p className="max-w-text text-18 text-tinte-2">{t('abo.text')}</p>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1">
                <a
                  href={webcalAdresse(icalPfad)}
                  className="inline-flex min-h-14 druck items-center gap-2.5 rounded-pill bg-tinte px-7 text-18 font-bold text-weiss no-underline transition duration-(--dauer-rueckmeldung) hover:bg-kobalt hover:text-weiss"
                >
                  <CalendarPlus aria-hidden className="size-5" />
                  {t('abo.abonnieren')}
                </a>
                <a href={icalPfad} download="igmg-wetzlar-besondere-tage.ics" className={TEXTLINK}>
                  {t('abo.datei')}
                </a>
              </div>
            </section>
            <div className="max-lg:order-last">
              <DruckKnopf>
                <Printer aria-hidden className="size-5" />
                <span>{t('drucken')}</span>
              </DruckKnopf>
            </div>
            <Link href={{ pathname: '/grusskarte', hash: 'kandil' }} className={`${TEXTLINK} self-start max-lg:order-last`}>
              {t('grusskarte')}
              <ArrowRight aria-hidden className="size-5" />
            </Link>
          </div>
          <div className="randrose-feld min-w-0">
            {kommend.length ? (
              <Register geordnet>
                {kommend.map((b) => (
                  <Registerzeile
                    key={b.id}
                    className="randrose-zeile max-md:grid-cols-[3.75rem_minmax(0,1fr)] max-md:items-start max-md:gap-x-4 max-md:py-3 max-md:[&_h3]:text-20 max-md:[&_p]:text-16 max-md:[&_p]:leading-snug max-md:[&>div:nth-child(2)]:col-start-2 max-md:[&>div:nth-child(3)]:hidden"
                    vorn={
                      <time dateTime={b.datum} className="randrose-ort flex flex-col items-center gap-0.5 md:w-fit">
                        <span className="text-[2.75rem] leading-[0.9] md:text-[4rem] md:leading-none">{Number(b.datum.slice(8))}</span>
                        <span className="text-18 leading-tight font-normal text-tinte-2 md:text-24">
                          {monatKurz(b.datum.slice(0, 7), locale)}
                        </span>
                        <span className="sr-only">{b.datum.slice(0, 4)}</span>
                      </time>
                    }
                    titel={b.schluessel ? t(`tage.${b.schluessel}`) : <Text feld={b.titel} sprache={sprache} />}
                    text={
                      <>
                        {datumLang(datumVon(b.datum), sprache)}
                        {' · '}
                        {hijriText(b.datum, locale)}
                        {b.tage > 1 ? ` · ${t('dauer', { anzahl: b.tage })}` : ''}
                      </>
                    }
                    angaben={
                      <>
                        <span data-vorlaeufig={b.vorlaeufig} className="inline-flex items-center gap-2 font-bold">
                          <SternMarke vorlaeufig={b.vorlaeufig} className="size-5 text-kobalt" />
                          {b.vorlaeufig ? t('vorlaeufig') : t('bestaetigt')}
                        </span>
                        {b.beschreibung ? (
                          <RichText
                            doc={b.beschreibung[sprache] ?? b.beschreibung.de}
                            lang={b.beschreibung[sprache] ? undefined : 'de'}
                            className="basis-full text-18"
                          />
                        ) : null}
                      </>
                    }
                    fliese={{ kennung: `kalender-${b.schluessel ?? b.id}`, ton: 'kobalt' }}
                  />
                ))}
              </Register>
            ) : (
              <p className="text-20 text-tinte-2">{t('besondereLeer')}</p>
            )}
            {kommend.length ? <span aria-hidden className="randrose randrose-gross" /> : null}
          </div>
        </section>

        <Takvim tage={tage} />

        <div className="bg-sand">
          <section
            aria-labelledby="kalender-hinweis"
            className="mx-auto grid max-w-(--container-inhalt) gap-x-14 gap-y-8 px-4 py-abschnitt-klein md:gap-y-10 md:px-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,6fr)]"
          >
            <div className="flex max-w-text flex-col gap-4 text-18">
              <h2 id="kalender-hinweis" className="text-display-2 font-bold">
                {t('hinweisTitel')}
              </h2>
              <p>{t('hinweis')}</p>
              <p>{t('nachtHinweis')}</p>
              <p data-kalender="igmg">{t('igmg')}</p>
              <Verweisliste eintraege={['gelehrtenratHilal', 'feste']} mitBeschreibung={false} />
            </div>
            <div className="flex flex-col gap-5">
              <h3 className="text-24 leading-tight font-bold">{t('legende.titel')}</h3>
              <ul className="border-b-2 border-tinte text-18 [&>li]:flex [&>li]:min-h-12 [&>li]:items-center [&>li]:gap-4 [&>li]:border-t-2 [&>li]:border-tinte [&>li]:py-1 [&>li]:leading-snug md:[&>li]:min-h-14 md:[&>li]:py-2">
                <li>
                  <SternMarke vorlaeufig={false} className="size-8 text-kobalt" />
                  {t('legende.besonders')} ({t('bestaetigt')})
                </li>
                <li>
                  <SternMarke vorlaeufig className="size-8 text-kobalt" />
                  {t('legende.besonders')} ({t('vorlaeufig')})
                </li>
                <li>
                  <TerminMarke className="mx-2 size-4" />
                  {t('legende.veranstaltung')}
                </li>
                <li>
                  <span aria-hidden="true" className="size-8 shrink-0 bg-kobalt/20 [print-color-adjust:exact]" />
                  {t('legende.ramadan')}
                </li>
                <li>
                  <span aria-hidden="true" className="size-8 shrink-0 bg-gold" />
                  {t('legende.heute')}
                </li>
                <li>
                  <span aria-hidden="true" className="w-8 shrink-0 text-center text-18 text-tinte-2">
                    {hijriDatum(heute.datum).tag}
                  </span>
                  {t('legende.hijri')}
                </li>
              </ul>
            </div>
          </section>
        </div>

        <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-abschnitt-klein px-4 py-abschnitt md:px-8">
          {/* Am Telefon liegen die Monate nebeneinander zum Wischen, die Sprungmarken oben führen auch dort hin */}
          <div
            role="group"
            aria-label={t('inhalt')}
            tabIndex={0}
            className="wischreihe gap-x-8 gap-y-5 md:grid md:grid-cols-2 md:gap-x-12 md:gap-y-16 xl:grid-cols-3"
          >
            {monate.slice(1).map((m) => (
              <Fragment key={m}>
                {m.endsWith('-01') ? <KalenderJahr jahr={m.slice(0, 4)} /> : null}
                <MonatsKalender monat={m} sprache={sprache} heute={heute.datum} tage={tage} termine={termine} />
              </Fragment>
            ))}
          </div>
        </div>
        <Mondjahr heute={heute.datum} />
        <div className="mx-auto max-w-(--container-inhalt) px-4 py-abschnitt md:px-8">
          <div className="grid items-start gap-x-16 gap-y-12 lg:grid-cols-2">
            {regelmaessig.length ? (
              <section aria-labelledby="kalender-regelmaessig" className="flex flex-col gap-4 border-t-2 border-tinte pt-6">
                <h2 id="kalender-regelmaessig" className="text-30 leading-tight font-bold md:text-36">
                  {t('regelmaessig.titel')}
                </h2>
                <p className="text-18 text-tinte-2">{t('regelmaessig.text')}</p>
                <ul className="flex flex-wrap gap-x-6 gap-y-1">
                  {regelmaessig.map((x) => (
                    <li key={x.id}>
                      <Link href={{ pathname: '/veranstaltungen/[slug]', params: { slug: x.slug } }} className={TEXTLINK}>
                        <Text feld={x.titel} sprache={sprache} />
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link href="/veranstaltungen" className={TEXTLINK}>
                  {t('regelmaessig.link')}
                  <ArrowRight aria-hidden className="size-5" />
                </Link>
              </section>
            ) : null}
            <WissenErklaerung slug="islamic-calendar" />
          </div>
        </div>
      </div>
    </Seitenrahmen>
  );
}
