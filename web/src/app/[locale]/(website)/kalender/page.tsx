import '@/app/gestaltung/register.css';
import { ArrowRight, CalendarPlus, ChevronDown, Printer } from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { Fragment } from 'react';
import { Verweisliste } from '@/components/website/dachverband/Verweisliste';
import { DruckKnopf } from '@/components/website/gebetszeiten/DruckKnopf';
import { Jahresblatt } from '@/components/website/kalender/Jahresblatt';
import { SternMarke, TerminMarke } from '@/components/website/kalender/Marken';
import { monatKurz, Monatsleiste } from '@/components/website/kalender/Monatsleiste';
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
import { folgemonate, tageImMonat } from '@/lib/kalender/raster';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { STAND_SKRIPT } from '@/lib/kalender/stand-skript';
import { heuteBerlin } from '@/lib/zeit/heute';
import { ladeBesondereTage, ladeKalenderTermine } from '@/server/queries/kalender';

export const ensureStatic = 'navigation';

const TEXTLINK =
  'inline-flex min-h-12 items-center gap-2 text-18 font-bold text-gruen-800 underline decoration-minze decoration-2 underline-offset-6';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('seo.kalender');
  return metadatenFuer({ pfad: '/kalender', titel: t('titel'), beschreibung: t('beschreibung') });
}

/**
 * Kalender (AUFTRAG 3.10): zwölf Monate ab dem laufenden mit Hidschri-Tagen, besonderen Tagen (geprüft oder
 * „vorläufig – berechnet“), Veranstaltungen und iCal-Abo der besonderen Tage. Achtstern-Marken statt Mondsicheln.
 * Aufbau (ADR 0055, Welle 22): das Monatsblatt des laufenden Monats mit seinen Zeichen und der Jahresleiste (Sterne und Ramadan auf
 * den zwölf Monaten), gleich darunter zugeklappt die übrigen elf Monate mit der goldenen Platte des neuen Jahres, der nächste besondere
 * Tag als die eine Messinglampe der Seite mit der Zahl der Tage, das Register der besonderen Tage, der Abreißblock (Takvim) und der
 * Bogen „Gut zu wissen“. Statisch; „heute“ kommt aus dem stündlich erneuerten Datum (`heuteBerlin`). Danach das Mondjahr: jeder Tag als Mondphase, offen der laufende Monat. Gedruckt wird das Jahresblatt (eine Seite A4). Unter „Gut zu wissen“ der Satz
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
  const wochentag = new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' });
  const icalPfad = `/api/ical/${sprache}/kalender`;
  const ramadanImZeitraum = tage.some((b) => b.art === 'ramadan_beginn');
  // Dass die Tage vorläufig sind, sagt ein Satz über der Liste; ausgezeichnet werden nur die bestätigten (Welle 21, B4)
  const vorlaeufige = tage.some((b) => b.vorlaeufig);
  const bestaetigte = tage.some((b) => !b.vorlaeufig);

  return (
    <Seitenrahmen bereich="islam" seite="kalender" sprachZiel="/kalender" pfad={[{ label: tk('islam') }, { label: t('titel') }]}>
      {/* Gedruckt wird nur das Jahresblatt: ein Blatt A4 zum Aufhängen */}
      <Jahresblatt monate={monate} sprache={sprache} tage={tage} termine={termine} />
      <div className="print:hidden" data-tag={heute.datum} suppressHydrationWarning>
        <script dangerouslySetInnerHTML={{ __html: STAND_SKRIPT }} />
        {/* Ohne Bogen im Kopf: Das Bild der Seite ist das Monatsblatt gleich darunter */}
        <PageHeader
          wand="islam"
          kennung={t('kennung')}
          titel={t('titel')}
          kante="var(--color-zypresse)"
          kinder={
            <>
              {/* Am Telefon zeigt das Blatt gleich darunter selbst, was hier steht */}
              <p className="max-w-text text-24 leading-snug text-pretty text-licht-text-2 max-lg:max-w-136 max-md:sr-only">
                {t('untertitel')}
              </p>
              <p data-nur-heute className="flex flex-wrap gap-x-4 zeit text-20 leading-snug md:text-24">
                <time dateTime={heute.datum}>{datumLang(datumVon(heute.datum), sprache)}</time>
                <span>{hijriText(heute.datum, locale)}</span>
              </p>
              <p data-nur-alt className="max-w-text text-18 text-pretty">
                {t('stand', { datum: datumLang(datumVon(heute.datum), sprache) })}
              </p>
            </>
          }
        />

        {/* Das Blatt des laufenden Monats: die eine große Fläche der Seite */}
        <div className="relative isolate -mt-px overflow-clip bg-zypresse text-weiss">
          <Gitter
            art="acht"
            winkel={67.5}
            groesse={168}
            strich={2}
            className="absolute inset-0 -z-10 size-full mask-r-from-10% mask-r-to-45% text-weiss/12"
          />
          <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-6 px-4 pt-6 pb-8 md:gap-10 md:px-8 md:py-abschnitt-klein">
            <MonatsKalender gross monat={monate[0]} sprache={sprache} heute={heute.datum} tage={tage} termine={termine} />
            {/* Die Zeichen stehen, wo man sie sieht (Welle 22, C5): in den Farben des Blatts, umbrechend unter dem Raster */}
            <section
              aria-labelledby="kalender-zeichen"
              className="flex flex-wrap items-center gap-x-7 gap-y-1.5 border-y-2 border-weiss/35 py-3 text-16 leading-snug md:py-4"
            >
              <h3 id="kalender-zeichen" className="font-bold max-md:sr-only">
                {t('legende.titel')}
              </h3>
              <ul className="contents [&>li]:flex [&>li]:items-center [&>li]:gap-2.5">
                {[true, false]
                  .filter((offen) => (offen ? vorlaeufige : bestaetigte))
                  .map((offen) => (
                    <li key={String(offen)}>
                      <SternMarke vorlaeufig={offen} className="size-6 text-gold" />
                      <span>
                        {t('legende.besonders')}
                        {/* Zwei Arten Sterne gibt es erst, wenn der Imam die ersten Tage bestätigt hat */}
                        {bestaetigte ? ` (${offen ? t('vorlaeufig') : t('bestaetigt')})` : null}
                      </span>
                    </li>
                  ))}
                {termine.length ? (
                  <li>
                    <TerminMarke className="mx-1 size-4" />
                    {t('legende.veranstaltung')}
                  </li>
                ) : null}
                <li>
                  <span aria-hidden className="mx-0.5 size-5 shrink-0 bg-gold" />
                  {t('legende.heute')}
                </li>
                {ramadanImZeitraum ? (
                  <li>
                    <span aria-hidden className="mx-0.5 size-5 shrink-0 bg-weiss/30" />
                    {t('legende.ramadan')}
                  </li>
                ) : null}
                <li>
                  <span aria-hidden className="min-w-6 shrink-0 text-center whitespace-nowrap tabular-nums">
                    {hijriDatum(heute.datum).tag}
                  </span>
                  {t('legende.hijri')}
                </li>
                <li>
                  {/* Dieselbe Stufe wie im Raster */}
                  <svg viewBox="0 0 32 32" aria-hidden className="size-6 shrink-0 stroke-gold">
                    <path d="M0 24h15V8h17" fill="none" strokeWidth="4" />
                  </svg>
                  {t('legende.beginn')}
                </li>
              </ul>
            </section>
            <Monatsleiste monate={monate} heute={heute.datum} tage={tage} sprache={sprache} />
          </div>
        </div>

        {/* Die übrigen elf Monatsblätter liegen zugeklappt da; die Sprungmarken der Jahresleiste öffnen sie (der Browser klappt das
            Ziel eines Ankers selbst auf). Ohne Übergang: Solange sich das Fach erst aufschiebt, ist das Ziel für ihn noch verborgen,
            und er springt nicht hin. Am Telefon liegen sie nebeneinander zum Wischen */}
        <details className="group mx-auto max-w-(--container-inhalt) px-4 py-6 details-content:transition-none md:px-8 md:py-abschnitt-klein">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 border-y-2 border-tinte py-4 text-24 leading-tight font-bold text-gruen-800 md:text-30 [&::-webkit-details-marker]:hidden">
            {t('alleMonate')}
            <ChevronDown
              aria-hidden
              className="size-7 shrink-0 group-open:rotate-180 motion-safe:transition motion-safe:duration-(--dauer-wechsel) motion-safe:ease-eintritt"
            />
          </summary>
          <div
            role="group"
            aria-label={t('inhalt')}
            tabIndex={0}
            className="wischreihe gap-x-8 gap-y-5 pt-10 md:grid md:grid-cols-2 md:gap-x-12 md:gap-y-16 xl:grid-cols-3 wand:grid-cols-4"
          >
            {monate.slice(1).map((m) => (
              <Fragment key={m}>
                {m.endsWith('-01') ? <KalenderJahr jahr={m.slice(0, 4)} /> : null}
                <MonatsKalender monat={m} sprache={sprache} heute={heute.datum} tage={tage} termine={termine} />
              </Fragment>
            ))}
          </div>
        </details>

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
              {vorlaeufige ? (
                <p className="flex max-w-text items-start gap-3 text-18">
                  <SternMarke vorlaeufig className="mt-0.5 size-6 text-gruen-700" />
                  {t('vorlaeufigLang')}
                </p>
              ) : null}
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
                  className="inline-flex min-h-14 druck items-center gap-2.5 rounded-pill bg-gruen-950 px-7 text-20 font-bold text-weiss no-underline transition duration-(--dauer-rueckmeldung) hover:bg-gruen-800 hover:text-weiss"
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
          <div className="randrose-feld min-w-0 max-md:[--randrose-tinte:var(--color-tinte)]">
            {kommend.length ? (
              <Register geordnet>
                {kommend.map((b) => (
                  <Registerzeile
                    key={b.id}
                    className="randrose-zeile max-md:grid-cols-[3.75rem_minmax(0,1fr)] max-md:gap-x-4 max-md:py-3 md:grid-cols-[7rem_minmax(0,1fr)] max-md:[&_h3]:text-20 max-md:[&_p]:text-16 max-md:[&_p]:leading-snug max-md:[&>div:nth-child(2)]:col-start-2"
                    vorn={
                      // Tag und Monat groß, das ganze Datum zum Vorlesen
                      <time dateTime={b.datum} className="randrose-ort flex flex-col items-center gap-0.5 md:w-28">
                        <span className="sr-only">{datumLang(datumVon(b.datum), sprache)}</span>
                        <span aria-hidden className="text-[2.75rem] leading-[0.9] md:text-[4rem] md:leading-none">
                          {Number(b.datum.slice(8))}
                        </span>
                        <span aria-hidden className="text-18 leading-tight font-normal text-tinte-2 md:text-24">
                          {monatKurz(b.datum.slice(0, 7), locale)}
                        </span>
                      </time>
                    }
                    titel={b.schluessel ? t(`tage.${b.schluessel}`) : <Text feld={b.titel} sprache={sprache} />}
                    text={
                      <>
                        {wochentag.format(datumVon(b.datum))}
                        {' · '}
                        {hijriText(b.datum, locale)}
                        {b.tage > 1 ? ` ·\u00a0${t('dauer', { anzahl: b.tage })}` : ''}
                      </>
                    }
                    angaben={
                      <>
                        {b.vorlaeufig ? (
                          <span data-vorlaeufig className="sr-only">
                            {t('vorlaeufig')}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-2 font-bold">
                            <SternMarke vorlaeufig={false} className="size-5 text-gruen-700" />
                            {t('bestaetigt')}
                          </span>
                        )}
                        {b.beschreibung ? (
                          <RichText
                            doc={b.beschreibung[sprache] ?? b.beschreibung.de}
                            lang={b.beschreibung[sprache] ? undefined : 'de'}
                            className="basis-full text-18"
                          />
                        ) : null}
                      </>
                    }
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
            className="mx-auto grid max-w-(--container-inhalt) gap-x-14 gap-y-4 px-4 py-abschnitt-klein md:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)]"
          >
            <h2 id="kalender-hinweis" className="text-display-2 font-bold">
              {t('hinweisTitel')}
            </h2>
            <div className="flex max-w-text flex-col gap-4 text-18 lg:pt-2">
              <p>{t('hinweis')}</p>
              <p>{t('nachtHinweis')}</p>
              <p data-kalender="igmg">{t('igmg')}</p>
              <Verweisliste eintraege={['gelehrtenratHilal', 'feste']} mitBeschreibung={false} />
            </div>
          </section>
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
