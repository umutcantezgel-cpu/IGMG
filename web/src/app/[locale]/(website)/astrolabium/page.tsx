import '@/app/gestaltung/astrolab.css';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import type { CSSProperties } from 'react';
import { AstrolabInsel, type AstrolabTexte } from '@/components/website/astrolab/AstrolabInsel';
import { BILD, Lineal, Netz, Platte, Sonnenmarke, Umm } from '@/components/website/astrolab/Zeichnung';
import { Gitter } from '@/components/website/ornament/Gitter';
import { PageHeader } from '@/components/website/PageHeader';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { Bord } from '@/components/website/weiter/Bord';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { STERNE } from '@/lib/astrolab/sterne';
import { qiblaRichtung } from '@/lib/gebetszeiten/berechnung';
import { GEBETE } from '@/lib/gebetszeiten/typen';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { cn } from '@/lib/utils';
import { heuteBerlin } from '@/lib/zeit/heute';
import { ladeEinstellung } from '@/server/queries/einstellungen';
import { ladeGebetszeitenMonat } from '@/server/queries/gebetszeiten';

export const ensureStatic = 'navigation';

const ORTE: Record<Locale, string> = { de: 'de-DE', tr: 'tr-TR', en: 'en-GB' };
const TEILE = [
  { id: 'umm', arabisch: 'أمّ' },
  { id: 'safiha', arabisch: 'صفيحة' },
  { id: 'ankabut', arabisch: 'عنكبوت' },
  { id: 'idada', arabisch: 'عضادة' },
] as const;
/** arabischer Name je Stern, Bedeutung in den Texten (nach Kunitzsch/Smart über die All Skies Encyclopaedia) */
const NAMEN = [
  { id: 'aldebaran', arabisch: 'الدبران', flaeche: 'bg-zypresse' },
  { id: 'wega', arabisch: 'النسر الواقع', flaeche: 'bg-licht-1' },
  { id: 'atair', arabisch: 'النسر الطائر', flaeche: 'bg-salbei' },
  { id: 'deneb', arabisch: 'ذنب الدجاجة', flaeche: 'bg-gruen-950' },
  { id: 'rigel', arabisch: 'رجل الجوزاء', flaeche: 'bg-licht-1' },
  { id: 'beteigeuze', arabisch: 'يد الجوزاء', flaeche: 'bg-koralle' },
  { id: 'algol', arabisch: 'رأس الغول', flaeche: 'bg-gruen-950' },
  { id: 'denebola', arabisch: 'ذنب الأسد', flaeche: 'bg-zypresse' },
  { id: 'alphard', arabisch: 'الفرد', flaeche: 'bg-salbei' },
] as const;
const QUELLEN = [
  {
    name: 'Astrolabium, 1119/20',
    haus: 'Museum für Islamische Kunst, Berlin',
    url: 'https://smb.museum-digital.de/object/270055',
    sprache: 'de',
  },
  {
    name: 'Astrolabe plate report 55331 (Toledo, 1068)',
    haus: 'History of Science Museum, Oxford',
    url: 'https://www.mhs.ox.ac.uk/astrolabe/catalogue/plateReport/Astrolabe_ID%3d154.html',
    sprache: 'en',
  },
  {
    name: 'Planispheric Astrolabes from the National Museum of American History',
    haus: 'Sharon Gibbs, George Saliba, Smithsonian 1984',
    url: 'https://www.govinfo.gov/content/pkg/GOVPUB-SI-PURL-gpo20704/pdf/GOVPUB-SI-PURL-gpo20704.pdf',
    sprache: 'en',
  },
  {
    name: 'A Universal Sundial Made for Sultan Mehmet II',
    haus: 'David A. King, François Charette, Suhayl 21, 2024',
    url: 'https://revistes.ub.edu/index.php/suhayl/article/download/48761/42973/139531',
    sprache: 'en',
  },
  {
    name: 'Witnesses of the Time: clock rooms, clock towers and façade clocks in Istanbul',
    haus: 'Kaan Üçsu, Rubrica Contemporanea 2017',
    url: 'https://ddd.uab.cat/pub/rubrica/rubrica_a2017v6n12/rubrica_a2017v6n12p43.pdf',
    sprache: 'en',
  },
  {
    name: 'The medieval astrolabe maker whose name history forgot',
    haus: 'Medievalists.net',
    url: 'https://www.medievalists.net/2026/12/medieval-astrolabe-maker-whose-name-history-forgot/',
    sprache: 'en',
  },
  { name: 'All Skies Encyclopaedia', haus: 'exopla.net', url: 'https://ase.exopla.net/index.php/Aldebaran', sprache: 'en' },
] as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('astrolabium');
  return metadatenFuer({ pfad: '/astrolabium', titel: t('titel'), beschreibung: t('metaBeschreibung') });
}

/**
 * Astrolabium (ADR 0055, Welle 6): das Instrument der Zeitrechner als bewegliche, gerechnete Zeichnung für Wetzlar. Oben
 * die Scheibe mit Reglern, darunter wie man sie liest, ihre vier Teile als Stapel, der Muvakkit und arabische Sternnamen.
 * Statisch; die Uhrzeiten der sechs Gebete kommen aus den Abfragen (K-08), die Scheibe erklärt nur.
 */
export default async function AstrolabiumSeite() {
  const sprache = (await getLocale()) as Locale;
  const [t, tk, tl, heute, einst] = await Promise.all([
    getTranslations('astrolabium'),
    getTranslations('kopf'),
    getTranslations('leiste'),
    heuteBerlin(),
    ladeEinstellung('gebetszeiten'),
  ]);
  const monat = await ladeGebetszeitenMonat(heute.datum.slice(0, 7));
  const tag = monat.tage.find((d) => d.datum === heute.datum) ?? monat.tage[0];
  const qibla = qiblaRichtung(einst.breite, einst.laenge);
  const kurz = new Intl.DateTimeFormat(ORTE[sprache], { month: 'short', timeZone: 'UTC' });
  const monate = Array.from({ length: 12 }, (_, i) => kurz.format(Date.UTC(2026, i, 15)).replace('.', ''));
  const beschriftung = { ort: t('platte.ort'), qibla: t('platte.qibla'), nachmittag: t('platte.nachmittag') };
  return (
    <Seitenrahmen
      bereich="islam"
      seite="astrolabium"
      sprachZiel="/astrolabium"
      pfad={[{ label: tk('islam') }, { label: tk('astrolabium') }]}
    >
      <PageHeader seite="astrolabium" wand="islam" kennung={t('kennung')} titel={t('titel')} untertitel={t('untertitel')} />

      <AstrolabInsel
        breite={einst.breite}
        laenge={einst.laenge}
        qibla={qibla}
        heute={heute.datum}
        zeiten={GEBETE.map((g) => ({ schluessel: g, name: tl(g), zeit: tag[g] }))}
        sterne={STERNE.map((s) => ({ ...s, name: t(`sterne.${s.id}.name`) }))}
        sprache={ORTE[sprache]}
        texte={{ ...(t.raw('insel') as AstrolabTexte & { verweis: string }) }}
        verweis={
          <Link href="/gebetszeiten" className="font-bold text-licht-text underline underline-offset-4 hover:text-licht-text">
            {t('insel.verweis')}
          </Link>
        }
      >
        <svg data-licht="yatsi" viewBox={BILD} role="img" aria-label={t('insel.bild')} className="block h-auto w-full overflow-visible">
          <defs>
            <g id="as-umm">
              <Umm />
            </g>
            <g id="as-platte">
              <Platte id="as" breite={einst.breite} qibla={qibla} beschriftung={beschriftung} />
            </g>
            <g id="as-netz">
              <Netz monate={monate} />
            </g>
            <g id="as-lineal">
              <Lineal />
            </g>
          </defs>
          <use href="#as-umm" />
          <use href="#as-platte" />
          <circle r="172" fill="none" strokeWidth="3" strokeDasharray="1 9" strokeLinecap="round" className="as-sonnenweg stroke-lampe" />
          <g className="as-netz">
            <use href="#as-netz" />
          </g>
          <g className="as-lineal">
            <use href="#as-lineal" />
          </g>
          <g className="as-netz">
            <g className="as-sonne">
              <Sonnenmarke />
            </g>
          </g>
        </svg>
      </AstrolabInsel>

      <section aria-labelledby="as-lesen" className="mx-auto max-w-(--container-inhalt) px-4 py-abschnitt md:px-8">
        <h2 id="as-lesen" className="max-w-4xl text-display-2 font-bold">
          {t('lesen.titel')}
        </h2>
        <dl className="mt-5 grid grid-cols-2 gap-x-5 gap-y-6 md:mt-8 md:gap-8 lg:grid-cols-4">
          {(
            [
              ['horizont', <path key="h" d="M4 34C30 6 90 6 116 34" strokeWidth="6" className="stroke-current text-tinte" />],
              ['daemmerung', null],
              [
                'schatten',
                <path
                  key="s"
                  d="M4 32C40 28 80 18 116 6"
                  strokeWidth="6"
                  strokeDasharray="1 11"
                  strokeLinecap="round"
                  className="stroke-current text-tinte"
                />,
              ],
              ['mittag', <path key="m" d="M60 2V38" strokeWidth="6" className="stroke-gold" />],
            ] as const
          ).map(([k, bild]) => (
            <div key={k} className="flex flex-col gap-1 border-t-2 border-tinte pt-3 md:gap-2 md:pt-4">
              <dt className="flex flex-col gap-2 md:gap-4">
                {bild ? (
                  <svg viewBox="0 0 120 40" fill="none" aria-hidden className="h-10 w-30 md:h-12 md:w-36">
                    {bild}
                  </svg>
                ) : (
                  <span aria-hidden className="flex h-10 w-30 flex-col md:h-12 md:w-36">
                    <span className="flex-1 bg-koralle" />
                    <span className="flex-1 bg-kobalt" />
                    <span className="flex-1 bg-gruen-950" />
                  </span>
                )}
                <span className="font-display text-20 leading-tight font-bold md:text-24">{t(`lesen.${k}`)}</span>
              </dt>
              <dd className="text-16 leading-snug text-pretty md:text-18 md:leading-normal">{t(`lesen.${k}Text`)}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="as-teile" data-licht="yatsi" className="as-teile overflow-x-clip bg-(image:--licht-himmel) text-licht-text">
        <div className="mx-auto grid max-w-(--container-inhalt) grid-cols-[minmax(0,1fr)] px-4 py-abschnitt md:grid-cols-2 md:gap-8 md:px-8 lg:gap-16">
          <div className="md:order-2">
            <div
              className="as-stapel sticky top-24 mx-auto aspect-square w-full max-w-xl max-md:static md:top-40 lg:top-28 wand:max-w-4xl"
              aria-hidden
            >
              <div className="relative size-full">
                {(
                  [
                    ['as-umm', 0],
                    ['as-platte', 1],
                    ['as-netz', 2],
                    ['as-lineal', 3],
                  ] as const
                ).map(([teil, lage]) => (
                  <svg
                    key={teil}
                    viewBox={BILD}
                    className="absolute inset-0 size-full overflow-visible"
                    style={{ '--lage': lage - 1 } as CSSProperties}
                  >
                    <use href={`#${teil}`} />
                  </svg>
                ))}
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-4 max-md:mt-10">
            <h2 id="as-teile" className="text-display-2 font-bold">
              {t('teile.titel')}
            </h2>
            <p className="max-w-text text-18 leading-normal md:text-20">{t('teile.text')}</p>
            <ol
              tabIndex={0}
              aria-labelledby="as-teile"
              className="wischreihe mt-3 gap-5 outline-licht-text [--wischbreite:72vw] md:mt-6 md:flex md:flex-col md:gap-0"
            >
              {TEILE.map((p) => (
                <li key={p.id} className="flex flex-col gap-3 border-t-2 border-licht-glanz pt-3 md:py-8 lg:py-14">
                  <h3 className="flex flex-wrap items-baseline justify-between gap-x-6">
                    <span className="font-display text-36 leading-none font-bold lg:text-display-1">{t(`teile.${p.id}.wort`)}</span>
                    <span lang="ar" dir="rtl" className="font-arabic text-[clamp(2.5rem,4vw,4rem)] leading-normal text-licht-glanz">
                      {p.arabisch}
                    </span>
                    <span className="basis-full pt-1 text-20 text-licht-text-2">{t('zitat', { text: t(`teile.${p.id}.sinn`) })}</span>
                  </h3>
                  <p className="max-w-text text-18 leading-normal text-pretty md:text-20">{t(`teile.${p.id}.text`)}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section aria-labelledby="as-muvakkit" className="goldbuehne relative isolate overflow-clip text-tinte">
        <Gitter art="acht" groesse={200} winkel={56} className="absolute inset-0 -z-10 size-full text-gold-tief opacity-20" />
        <div className="mx-auto flex max-w-(--container-inhalt) flex-col items-start gap-6 px-4 py-abschnitt md:px-8">
          <h2 id="as-muvakkit" className="flex flex-col gap-3 text-24 leading-tight font-bold md:text-30">
            <span lang="tr" className="font-display text-buehne font-bold tracking-titel">
              {t('muvakkit.wort')}
            </span>
            <span className="sr-only">: </span>
            {t('muvakkit.titel')}
          </h2>
          <div className="grid gap-x-16 gap-y-6 md:grid-cols-2 md:gap-x-10 lg:gap-x-16">
            <p className="max-w-text text-18 leading-normal text-pretty md:text-20">{t('muvakkit.text')}</p>
            <p className="max-w-text text-18 leading-normal text-pretty md:text-20">{t('muvakkit.hier')}</p>
          </div>
          <Link
            href="/gebetszeiten"
            className="mt-2 inline-flex min-h-13 druck items-center gap-3 rounded-pill bg-tinte px-7 text-18 font-bold text-weiss no-underline transition-colors duration-(--dauer-rueckmeldung) hover:bg-gruen-700 hover:text-weiss"
          >
            {t('muvakkit.ziel')}
            <ArrowRight aria-hidden className="size-5" />
          </Link>
        </div>
      </section>

      <section aria-labelledby="as-sterne" data-licht="yatsi" className="bg-licht-1 pt-abschnitt text-weiss">
        <div className="mx-auto grid max-w-(--container-inhalt) gap-x-16 gap-y-4 px-4 pb-10 md:px-8 lg:grid-cols-2 lg:items-end">
          <h2 id="as-sterne" className="text-display-1 font-bold text-balance">
            {t('sterne.titel')}
          </h2>
          <p className="max-w-text text-20 leading-normal">{t('sterne.text')}</p>
        </div>
        <ul className="grid grid-cols-2 gap-1.5 border-t-6 border-papier bg-papier lg:grid-cols-3">
          {NAMEN.map((n, i) => (
            <li
              key={n.id}
              className={cn(
                'relative isolate flex min-h-40 flex-col justify-between gap-1 overflow-clip p-3.5 md:min-h-72 md:gap-6 md:p-8',
                n.flaeche,
                i === 8 && 'max-lg:col-span-2',
              )}
            >
              <span lang="ar" dir="rtl" className="font-arabic text-[clamp(2.25rem,5vw,5rem)] leading-[1.5]">
                {n.arabisch}
              </span>
              <span className="flex flex-col">
                <span className="font-display text-24 leading-tight font-bold md:text-36">{t(`sterne.${n.id}.name`)}</span>
                <span className="text-16 leading-snug md:text-20">{t('zitat', { text: t(`sterne.${n.id}.sinn`) })}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="as-herkunft" className="mx-auto max-w-(--container-inhalt) px-4 py-abschnitt md:px-8">
        <div className="grid gap-x-16 gap-y-8 md:grid-cols-2 md:gap-x-10 md:gap-y-12 lg:gap-x-16">
          <div className="flex flex-col gap-4">
            <h2 id="as-herkunft" className="text-display-2 font-bold text-balance">
              {t('werkstatt.herkunft')}
            </h2>
            <p className="max-w-text text-18 leading-normal text-pretty md:text-20">{t('werkstatt.herkunftText')}</p>
          </div>
          <div className="flex flex-col gap-4">
            <h2 className="text-display-2 font-bold text-balance">{t('werkstatt.titel')}</h2>
            <p className="max-w-text text-18 leading-normal text-pretty md:text-20">{t('werkstatt.text')}</p>
          </div>
        </div>
      </section>

      <section aria-labelledby="as-quellen" className="mx-auto max-w-(--container-inhalt) px-4 pb-abschnitt md:px-8">
        <div className="grid gap-x-16 gap-y-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
          <div className="flex flex-col gap-3">
            <h2 id="as-quellen" className="text-30 leading-tight font-bold">
              {t('quellen.titel')}
            </h2>
            <p className="text-18 text-tinte-2">{t('quellen.text')}</p>
          </div>
          <ul className="border-t-2 border-tinte">
            {QUELLEN.map((q) => (
              <li key={q.url} className="border-b-2 border-tinte">
                <a
                  href={q.url}
                  rel="noopener noreferrer"
                  className="group flex items-start justify-between gap-6 py-2.5 text-tinte no-underline hover:text-gruen-700 md:py-4"
                >
                  <span className="flex flex-col">
                    <span lang={q.sprache} className="text-18 leading-snug font-bold md:text-20">
                      {q.name}
                    </span>
                    <span className="text-16 text-tinte-2 md:text-18">
                      {q.haus}
                      {q.sprache === 'en' && sprache !== 'en' ? ` · ${t('quellen.englisch')}` : ''}
                      <span className="sr-only">, {t('quellen.extern')}</span>
                    </span>
                  </span>
                  <ArrowUpRight aria-hidden className="mt-1 size-6 shrink-0" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <Bord seiten={['gebetszeiten', 'unser-jahr', 'tesbih', 'moschee-entdecken']} />
    </Seitenrahmen>
  );
}
