import { ArrowDown, ArrowRight } from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import type { Ziel } from '@/components/website/navigation';
import { Gitter } from '@/components/website/ornament/Gitter';
import { PageHeader } from '@/components/website/PageHeader';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { BUCHSTABEN, zeichen } from '@/lib/elifbe/alphabet';
import { funktionAn } from '@/lib/funktionen';
import type { OrnamentArt } from '@/lib/ornament/geometrie';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { cn } from '@/lib/utils';

export const ensureStatic = 'navigation';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('lernen');
  return metadatenFuer({ pfad: '/lernen', titel: t('titel'), beschreibung: t('untertitel') });
}

/** Satz-Navigation „Ich möchte …“: Anliegen und Weg; `#lern-app` nur, solange die Lern-App freigeschaltet ist. */
const ANLIEGEN = [
  ['buchstaben', '/elifbe'],
  ['regeln', '/quran/tajwid'],
  ['koran', '/quran'],
  ['kurs', '/bildung/korankurse'],
  ['kind', '/bildung/voranmeldung'],
  ['sprache', '#lern-app'],
] as const;

/** Satzteil als Weg: goldene Linie darunter, bündig mit der Überschrift; im Zeiger wird die Linie blau und der Pfeil rückt vor. */
const SATZTEIL =
  'flex min-h-14 druck items-center justify-between gap-3 border-b-4 border-gold py-1 font-display leading-tight font-bold text-kobalt no-underline transition-colors duration-(--dauer-rueckmeldung) hover:border-kobalt hover:text-kobalt md:inline-flex';

/**
 * Lern-Hub /lernen (Erzählansicht, B-24): zuerst das eigene Anliegen in einem Satz („Ich möchte …“, Musterkatalog 6), dann
 * der Lernweg Elifbe → Tajwid → Koran → Hifz → Kurse als große Platten, versetzt wie Mauerwerk. Kurze Erklärtexte ohne
 * religiöse Aussagen; Hifz ohne eigene Seite (Plakette „Folgt bald“ bis zum Angebot der Gemeinde). Darunter die Stationen
 * der Lern-App „Sprachen lernen“ und „Wissen üben“ als einfache Links (ADR 0037 Nr. 9) in der passenden
 * Oberflächensprache (tr → tr, de und en → de); nur mit Schalter `lernapp` (aus: die Stationen verschwinden). Mit
 * `lernapp_wissen_vorschau` (L3-E22) sagt die Station „Wissen üben“, dass der Kurs als ungeprüfter Entwurf zur Prüfung
 * sichtbar ist – nicht „erst nach zwei Prüfungen“. Vollständig statisch.
 */
export default async function LernenSeite() {
  const t = await getTranslations('lernen');
  const sprache = (await getLocale()) as Locale;
  const lernApp = (await funktionAn('lernapp')) ? `/lern-app/${sprache === 'tr' ? 'tr' : 'de'}` : null;
  const wissenVorschau = await funktionAn('lernapp_wissen_vorschau');
  const tk = await getTranslations('kopf');
  const buchstaben = BUCHSTABEN.slice(0, 3).map(zeichen).join(' ');
  return (
    <Seitenrahmen bereich="bildung" seite="lernen" sprachZiel="/lernen" pfad={[{ label: tk('bildung') }, { label: t('titel') }]}>
      <PageHeader kennung={t('kennung')} titel={t('titel')} untertitel={t('untertitel')} />

      <nav aria-labelledby="lernen-moechte" className="mx-auto max-w-(--container-inhalt) px-4 pt-abschnitt-klein pb-abschnitt md:px-8">
        <h2 id="lernen-moechte" className="mb-4 text-display-1 text-balance md:mb-6">
          {t('moechte.titel')}
        </h2>
        <ul className="flex flex-col gap-x-8 gap-y-3 text-24 md:flex-row md:flex-wrap md:gap-y-6 md:text-36">
          {ANLIEGEN.filter(([, ziel]) => ziel !== '#lern-app' || lernApp).map(([schluessel, ziel]) => (
            <li key={schluessel}>
              {ziel === '#lern-app' ? (
                <a href={ziel} className={SATZTEIL}>
                  {t(`moechte.${schluessel}`)}
                  <ArrowDown aria-hidden className="size-6 shrink-0 md:size-8" />
                </a>
              ) : (
                <Link href={ziel} className={`group ${SATZTEIL}`}>
                  {t(`moechte.${schluessel}`)}
                  <ArrowRight
                    aria-hidden
                    className="size-6 shrink-0 motion-safe:transition-transform motion-safe:duration-(--dauer-rueckmeldung) motion-safe:group-hover:translate-x-1 md:size-8"
                  />
                </Link>
              )}
            </li>
          ))}
        </ul>
      </nav>

      <section aria-labelledby="lernweg">
        <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-8 px-4 pb-abschnitt md:gap-10 md:px-8">
          <div className="grid gap-x-12 gap-y-3 lg:grid-cols-2 lg:items-end">
            <h2 id="lernweg" className="text-display-2">
              {t('wegTitel')}
            </h2>
            <p className="max-w-text text-20 leading-einleitung text-pretty">{t('wegEinleitung')}</p>
          </div>
          <ol aria-label={t('wegTitel')} className="grid gap-2 overflow-hidden rounded-lg md:grid-cols-12">
            <Platte
              nr={1}
              kennung={t('station', { nr: 1 })}
              titel={t('elifbeTitel')}
              text={t('elifbeText')}
              ziel="/elifbe"
              linkText={t('elifbeLink')}
              className="bg-tuerkis text-weiss md:col-span-7"
              wort={
                <span lang="ar" dir="rtl" className="text-48 leading-[1.5] md:text-ziffer md:leading-[1.5]">
                  {buchstaben}
                </span>
              }
            />
            <Platte
              nr={2}
              kennung={t('station', { nr: 2 })}
              titel={t('tajwidTitel')}
              text={t('tajwidText')}
              ziel="/quran/tajwid"
              linkText={t('tajwidLink')}
              className="bg-gold text-tinte md:col-span-5"
              gitter={{ art: 'zwoelf', groesse: 230, winkel: 70, klasse: 'text-gold-tief opacity-50' }}
            />
            <Platte
              nr={3}
              kennung={t('station', { nr: 3 })}
              titel={t('koranTitel')}
              text={t('koranText')}
              ziel="/quran"
              linkText={t('koranLink')}
              className="bg-gruen-950 text-weiss md:col-span-5"
              wort={
                <span lang="ar" dir="rtl" className="font-kufi! text-48 leading-tight! font-semibold text-gold md:text-ziffer">
                  القرآن
                </span>
              }
            />
            {/* Noch ohne eigenes Angebot: Plakette statt eines Links (Sichtabnahme L-1) */}
            <Platte
              nr={4}
              kennung={t('station', { nr: 4 })}
              titel={t('hifzTitel')}
              text={t('hifzText')}
              plakette={t('bald')}
              className="bg-gruen-100 text-tinte md:col-span-7"
            />
            <Platte
              nr={5}
              kennung={t('station', { nr: 5 })}
              titel={t('kurseTitel')}
              text={t('kurseText')}
              ziel="/bildung/korankurse"
              linkText={t('kurseLink')}
              className="bg-kobalt text-weiss md:col-span-12"
              gitter={{ art: 'acht', groesse: 150, winkel: 67.5, klasse: 'text-tuerkis-hell opacity-50' }}
            />
          </ol>
        </div>
      </section>

      <section aria-labelledby="begleitung" className="bg-gold text-tinte">
        <div className="mx-auto grid max-w-(--container-inhalt) gap-x-16 gap-y-6 px-4 py-abschnitt md:px-8 lg:grid-cols-2 lg:items-end">
          <h2 id="begleitung" className="text-display-1 text-balance">
            {t('begleitungTitel')}
          </h2>
          <div className="flex flex-col items-start gap-6">
            <p className="max-w-text text-20 leading-einleitung text-pretty md:text-24 md:leading-snug">{t('begleitungText')}</p>
            <Link
              href="/bildung/voranmeldung"
              className="inline-flex min-h-14 druck items-center gap-3 rounded-pill bg-tinte px-7 text-20 font-bold text-weiss no-underline outline-tinte transition-colors duration-(--dauer-rueckmeldung) hover:bg-weiss hover:text-tinte"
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
          className="mx-auto grid max-w-(--container-inhalt) gap-x-16 gap-y-8 px-4 py-abschnitt md:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
        >
          <div className="flex flex-col gap-3 lg:sticky lg:top-10 lg:self-start">
            <h2 id="lern-app" className="scroll-mt-8 text-display-2 text-balance">
              {t('lernApp.titel')}
            </h2>
            <p className="max-w-text text-20 leading-einleitung text-pretty text-tinte-2">{t('lernApp.text')}</p>
          </div>
          <ul aria-labelledby="lern-app" className="border-b-2 border-tinte">
            {[
              {
                titel: t('lernApp.sprachenTitel'),
                text: t('lernApp.sprachenText'),
                adresse: lernApp,
                linkText: t('lernApp.sprachenLink'),
              },
              {
                titel: t('lernApp.wissenTitel'),
                text: t(wissenVorschau ? 'lernApp.wissenTextVorschau' : 'lernApp.wissenText'),
                adresse: `${lernApp}/islam`,
                linkText: t('lernApp.wissenLink'),
              },
            ].map((s) => (
              <li key={s.adresse} className="group relative flex flex-col gap-3 border-t-2 border-tinte py-6 md:py-8">
                <h3 className="text-30 leading-tight md:text-48">{s.titel}</h3>
                <p className="max-w-text text-20 leading-einleitung text-pretty text-tinte-2">{s.text}</p>
                <a
                  href={s.adresse}
                  aria-label={`${s.linkText}: ${s.titel}`}
                  className="inline-flex min-h-12 items-center gap-2 self-start text-20 font-bold underline-offset-6 group-hover:underline after:absolute after:inset-0"
                >
                  {s.linkText}
                  <ArrowRight aria-hidden className="size-5" />
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </Seitenrahmen>
  );
}

/** Station als Platte: riesige Nummer, Bild rechts oben, Titel unten (am Telefon Nummer und Titel in einer Zeile); mit `ziel` ist die ganze Platte der Weg. */
function Platte({
  nr,
  kennung,
  titel,
  text,
  ziel,
  linkText,
  plakette,
  wort,
  gitter,
  className,
}: {
  nr: number;
  kennung: string;
  titel: string;
  text: string;
  ziel?: Ziel;
  linkText?: string;
  plakette?: string;
  wort?: ReactNode;
  gitter?: { art: OrnamentArt; groesse: number; winkel: number; klasse: string };
  className: string;
}) {
  return (
    <li
      className={cn(
        'group relative isolate grid grid-cols-[3.5rem_minmax(0,1fr)] gap-x-3 overflow-hidden p-5 md:flex md:min-h-96 md:flex-col md:justify-between md:gap-8 md:p-8',
        className,
      )}
    >
      {gitter ? (
        <Gitter
          art={gitter.art}
          groesse={gitter.groesse}
          winkel={gitter.winkel}
          strich={1.6}
          className={cn(
            'absolute inset-0 -z-10 size-full platte-auslauf motion-safe:transition-transform motion-safe:duration-(--dauer-moment) motion-safe:ease-eintritt motion-safe:group-hover:scale-105',
            gitter.klasse,
          )}
        />
      ) : null}
      <div className="flex items-start justify-between gap-4">
        <span aria-hidden className="zeit text-ziffer">
          {nr}
        </span>
        <span className="sr-only">{kennung}</span>
        {wort ? (
          <span aria-hidden className="flex max-md:absolute max-md:top-4 max-md:right-5">
            {wort}
          </span>
        ) : null}
      </div>
      <div className="flex flex-col gap-2">
        <h3 className="text-display-2 leading-none max-md:flex max-md:min-h-14 max-md:items-center">{titel}</h3>
        <p className="max-w-text text-20 leading-snug text-pretty">{text}</p>
        {ziel && linkText ? (
          <Link
            href={ziel}
            aria-label={`${linkText}: ${titel}`}
            className="mt-2 inline-flex min-h-12 items-center gap-2 self-start text-20 font-bold text-current no-underline underline-offset-6 outline-current group-hover:underline after:absolute after:inset-0 hover:text-current focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:outline-offset-[-0.5rem] focus-visible:after:outline-current"
          >
            {linkText}
            <ArrowRight aria-hidden className="size-6" />
          </Link>
        ) : null}
        {plakette ? (
          <span className="mt-2 inline-flex min-h-12 items-center self-start">
            <span className="rounded-pill bg-tinte px-4 py-1 text-18 font-bold text-weiss">{plakette}</span>
          </span>
        ) : null}
      </div>
    </li>
  );
}
