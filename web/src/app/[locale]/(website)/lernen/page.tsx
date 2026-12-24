import { ArrowDown, ArrowRight } from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { AMPEL, FLAMME } from '@/components/lernapp/ampel';
import { Kursfliesen } from '@/components/lernapp/Sprachkurse';
import { Hinstellen } from '@/components/website/lernen/Hinstellen';
import { ElifbeZeile, KoranWeg, Perlen } from '@/components/website/lernen/Lernstand';
import { Lernweg } from '@/components/website/lernen/Lernweg';
import { BeBild, BuchBild, LinienBild, PulteBild, SurenBild } from '@/components/website/lernen/Stationsbilder';
import { PageHeader } from '@/components/website/PageHeader';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { Link } from '@/i18n/link';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { FORTSCHRITT_SCHLUESSEL } from '@/lib/elifbe/uebung';
import { funktionAn } from '@/lib/funktionen';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { ladeQuranStand } from '@/server/queries/quran';

export const ensureStatic = 'navigation';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('lernen');
  return metadatenFuer({ pfad: '/lernen', titel: t('titel'), beschreibung: t('untertitel') });
}

/** Satz-Navigation „Ich möchte …“: Anliegen und Weg; `#lern-app` nur, solange die Lern-App freigeschaltet ist. */
const ANLIEGEN = [
  ['kurs', '/bildung/korankurse'],
  ['kind', '/bildung/voranmeldung'],
  ['sprache', '#lern-app'],
] as const;

/** Am Telefon ein Weg je Zeile, am Rechner drei Tasten nebeneinander: So gehört der erste Blick darunter schon der Ranke */
const WEG =
  'group flex h-full min-h-18 druck items-center justify-between gap-4 py-3 font-display text-20 leading-tight font-bold text-balance text-gruen-950 no-underline transition-colors duration-(--dauer-rueckmeldung) hover:bg-gruen-100 hover:text-gruen-950 md:text-24 lg:min-h-24 lg:px-5';
const WEGPFEIL = 'size-7 shrink-0 text-gruen-700 motion-safe:transition-transform motion-safe:duration-(--dauer-rueckmeldung)';

/** Fliesen am Rand der beiden Lern-App-Zeilen: am Telefon als Band über dem Titel, am Rechner so hoch wie die Zeile */
const FLIESEN = 'h-24 max-md:order-first md:h-full md:min-h-48 md:w-72';

/**
 * Lern-Hub /lernen (Erzählansicht, B-24): zuerst das eigene Anliegen („Ich möchte …“, Musterkatalog 6; seit Welle 21 drei Wege als Register), dann
 * der Lernweg Elifbe → Tajwid → Koran → Hifz → Kurse als Ranke, die beim Rollen von Station zu Station wächst (`Lernweg`). Kurze Erklärtexte ohne
 * religiöse Aussagen; Hifz ohne eigene Seite (Plakette „Folgt bald“ bis zum Angebot der Gemeinde). Darunter die Stationen
 * der Lern-App „Sprachen lernen“ und „Wissen üben“ als einfache Links (ADR 0037 Nr. 9) in der passenden
 * Oberflächensprache (tr → tr, de und en → de); nur mit Schalter `lernapp` (aus: die Stationen verschwinden). Mit
 * `lernapp_wissen_vorschau` (L3-E22) sagt die Station „Wissen üben“, dass der Kurs als ungeprüfter Entwurf zur Prüfung
 * sichtbar ist – nicht „erst nach zwei Prüfungen“. Davor ein Vorgeschmack zum Mitmachen (`Hinstellen`). Vollständig statisch.
 */
export default async function LernenSeite() {
  const t = await getTranslations('lernen');
  const sprache = (await getLocale()) as Locale;
  const lernApp = (await funktionAn('lernapp')) ? `/lern-app/${sprache === 'tr' ? 'tr' : 'de'}` : null;
  const wissenVorschau = await funktionAn('lernapp_wissen_vorschau');
  const tk = await getTranslations('kopf');
  const [{ suren }, tq] = await Promise.all([ladeQuranStand(), getTranslations('quranSeite.uebersicht')]);
  return (
    <Seitenrahmen bereich="bildung" seite="lernen" sprachZiel="/lernen" pfad={[{ label: tk('bildung') }, { label: t('titel') }]}>
      <PageHeader seite="lernen" wand="bildung" kennung={t('kennung')} titel={t('titel')} untertitel={t('untertitel')} />

      <nav
        aria-labelledby="lernen-moechte"
        className="mx-auto flex max-w-(--container-inhalt) flex-col gap-4 px-4 pt-6 pb-abschnitt-klein md:px-8 md:pt-abschnitt-klein md:pb-abschnitt"
      >
        <h2 id="lernen-moechte" className="text-30 font-bold md:text-36">
          {t('moechte.titel')}
        </h2>
        <ul className="max-lg:border-b-2 max-lg:border-tinte lg:grid lg:auto-cols-fr lg:grid-flow-col lg:border-y-2 lg:border-tinte">
          {ANLIEGEN.filter(([, ziel]) => ziel !== '#lern-app' || lernApp).map(([schluessel, ziel]) => (
            <li key={schluessel} className="max-lg:border-t-2 max-lg:border-tinte lg:not-first:border-l-2 lg:not-first:border-linie">
              {ziel === '#lern-app' ? (
                <a href={ziel} className={WEG}>
                  {t(`moechte.${schluessel}`)}
                  <ArrowDown aria-hidden className={`${WEGPFEIL} motion-safe:group-hover:translate-y-1`} />
                </a>
              ) : (
                <Link href={ziel} className={WEG}>
                  {t(`moechte.${schluessel}`)}
                  <ArrowRight aria-hidden className={`${WEGPFEIL} motion-safe:group-hover:translate-x-1`} />
                </Link>
              )}
            </li>
          ))}
        </ul>
      </nav>

      <section aria-labelledby="lernweg">
        <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-6 px-4 pb-abschnitt md:gap-10 md:px-8">
          <div className="grid gap-x-12 gap-y-3 lg:grid-cols-2 lg:items-end">
            <h2 id="lernweg" className="text-display-2 font-bold">
              {t('wegTitel')}
            </h2>
            <p className="max-w-text text-18 leading-normal text-pretty md:text-20 md:leading-einleitung">{t('wegEinleitung')}</p>
          </div>
          <Lernweg
            titel={t('wegTitel')}
            stationen={[
              {
                kennung: t('station', { nr: 1 }),
                titel: t('elifbeTitel'),
                text: t('elifbeText'),
                ziel: '/elifbe',
                linkText: t('elifbeLink'),
                stern: 'bg-zypresse text-weiss',
                bild: <BeBild />,
                rand: <Perlen schluessel={FORTSCHRITT_SCHLUESSEL} />,
                zeile: <ElifbeZeile schluessel={FORTSCHRITT_SCHLUESSEL} anfang={t('anfang')} stand={t.raw('geuebt') as string} />,
              },
              {
                kennung: t('station', { nr: 2 }),
                titel: t('tajwidTitel'),
                text: t('tajwidText'),
                ziel: '/quran/tajwid',
                linkText: t('tajwidLink'),
                stern: 'bg-gold text-tinte',
                bild: <LinienBild />,
              },
              {
                kennung: t('station', { nr: 3 }),
                titel: t('koranTitel'),
                text: t('koranText'),
                ziel: '/quran',
                linkText: t('koranLink'),
                stern: 'bg-gruen-950 text-gold',
                bild: <SurenBild verse={suren.map((s) => s.verseAnzahl)} />,
                weg: (verweis, className) => (
                  <KoranWeg
                    titel={tq('weiterlesenTitel')}
                    namen={suren.map((s) => s.umschrift)}
                    pfadSure={pfadFuer({ pathname: '/quran/[sure]', params: { sure: '__s__' } }, sprache)}
                    pfadCuz={pfadFuer({ pathname: '/quran/cuz/[nr]', params: { nr: '__n__' } }, sprache)}
                    texte={{ stelle: tq.raw('weiterlesenStelle') as string, stelleCuz: tq.raw('weiterlesenCuz') as string }}
                    className={className}
                  >
                    {verweis}
                  </KoranWeg>
                ),
              },
              {
                kennung: t('station', { nr: 4 }),
                titel: t('hifzTitel'),
                text: t('hifzText'),
                plakette: t('bald'),
                stern: 'bg-minze text-tinte',
                bild: <BuchBild />,
              },
              {
                kennung: t('station', { nr: 5 }),
                titel: t('kurseTitel'),
                text: t('kurseText'),
                ziel: '/bildung/korankurse',
                linkText: t('kurseLink'),
                stern: 'bg-salbei text-weiss',
                bild: <PulteBild />,
              },
            ]}
          />
        </div>
      </section>

      <section aria-labelledby="begleitung" className="goldbuehne text-tinte">
        <div className="mx-auto grid max-w-(--container-inhalt) gap-x-16 gap-y-6 px-4 py-abschnitt md:px-8 lg:grid-cols-2 lg:items-end">
          <h2 id="begleitung" className="text-display-1 font-bold text-balance">
            {t('begleitungTitel')}
          </h2>
          <div className="flex flex-col items-start gap-6 max-md:*:last:w-full max-md:*:last:justify-center">
            <p className="max-w-text text-20 leading-einleitung text-pretty md:text-24 md:leading-snug">{t('begleitungText')}</p>
            <Link
              href="/bildung/voranmeldung"
              className="inline-flex min-h-14 druck items-center gap-3 rounded-pill bg-gruen-950 px-7 text-20 font-bold text-weiss no-underline outline-tinte transition-colors duration-(--dauer-rueckmeldung) hover:bg-gruen-800 hover:text-weiss"
            >
              {t('voranmeldung')}
              <ArrowRight aria-hidden className="size-5" />
            </Link>
          </div>
        </div>
      </section>

      {lernApp ? (
        <section
          aria-labelledby="lern-app"
          className="mx-auto grid max-w-(--container-inhalt) gap-x-16 gap-y-8 px-4 py-abschnitt md:px-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]"
        >
          <div className="flex flex-col gap-3 lg:sticky lg:top-10 lg:self-start">
            <h2 id="lern-app" className="scroll-mt-8 text-display-2 font-bold text-balance">
              {t('lernApp.titel')}
            </h2>
            <p className="max-w-text text-18 leading-normal text-pretty text-tinte-2 md:text-20 md:leading-einleitung">
              {t('lernApp.text')}
            </p>
          </div>
          <div className="flex min-w-0 flex-col gap-8 md:gap-12">
            <div className="max-md:-mx-4">
              <Hinstellen app={lernApp} />
            </div>
            <ul aria-labelledby="lern-app" className="border-b-2 border-tinte">
              {[
                {
                  titel: t('lernApp.sprachenTitel'),
                  text: t('lernApp.sprachenText'),
                  adresse: lernApp,
                  linkText: t('lernApp.sprachenLink'),
                  bild: <Kursfliesen className={FLIESEN} />,
                },
                {
                  titel: t('lernApp.wissenTitel'),
                  text: t(wissenVorschau ? 'lernApp.wissenTextVorschau' : 'lernApp.wissenText'),
                  adresse: `${lernApp}/islam`,
                  linkText: t('lernApp.wissenLink'),
                  bild: (
                    <span aria-hidden className={`flex items-center justify-center bg-gruen-950 text-gold ${FLIESEN}`}>
                      <svg viewBox="4 18 32 45" className="h-16 w-auto md:h-28">
                        <path d={AMPEL} fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinejoin="round" />
                        <path d={FLAMME} className="fill-lampe" />
                      </svg>
                    </span>
                  ),
                },
              ].map((s) => (
                <li key={s.adresse} className="group relative grid gap-x-10 border-t-2 border-tinte md:grid-cols-[minmax(0,1fr)_auto]">
                  <div className="flex flex-col gap-2 py-4 md:gap-3 md:py-8">
                    <h3 className="text-30 leading-tight font-bold md:text-48">{s.titel}</h3>
                    <p className="max-w-text text-18 leading-snug text-pretty text-tinte-2 md:text-20 md:leading-einleitung">{s.text}</p>
                    <a
                      href={s.adresse}
                      aria-label={`${s.linkText}: ${s.titel}`}
                      className="inline-flex min-h-12 items-center gap-2 self-start text-20 font-bold underline-offset-6 group-hover:underline after:absolute after:inset-0"
                    >
                      {s.linkText}
                      <ArrowRight aria-hidden className="size-5" />
                    </a>
                  </div>
                  {s.bild}
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}
    </Seitenrahmen>
  );
}
