import '@/app/gestaltung/beitrag.css';
import '@/app/gestaltung/register.css';
import { ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { MedienBild, SIZES_AUFMACHER } from '@/components/website/MedienBild';
import { textMitSprache } from '@/components/website/Text';
import { mitStrich } from '@/components/website/umbruch';
import { NurDeutsch } from '@/components/website/veranstaltungen/NurDeutsch';
import { Link } from '@/i18n/link';
import { datumLang } from '@/lib/i18n/format';
import type { Sprache } from '@/lib/i18n/inhalt';
import { cn } from '@/lib/utils';
import type { NachrichtDaten } from '@/server/queries/nachrichten';
import { KategorieMarke } from './KategorieMarke';
import { NachrichtBild } from './NachrichtBild';

async function angaben(n: NachrichtDaten, sprache: Sprache) {
  const t = await getTranslations('karten');
  return {
    titel: textMitSprache(n.titel, sprache),
    kurz: textMitSprache(n.kurztext, sprache, { platzhalter: true }),
    datum: datumLang(new Date(n.veroeffentlichtAm), sprache),
    kategorie: t(n.wichtig ? 'nkat_wichtig' : `nkat_${n.kategorie}`),
    foto: t('fotoBeitrag'),
    weiterlesen: t('weiterlesen'),
  };
}
/** „12. Juli“ – das Jahr steht im Register vor den Zeilen; `mitJahr` dort, wo es das nicht tut (Ähnliche Artikel, auf Sand) */
function tagUndMonat(iso: string, sprache: Sprache, mitJahr: boolean) {
  const locale = { de: 'de-DE', tr: 'tr-TR', en: 'en-GB' }[sprache];
  return new Intl.DateTimeFormat(locale, {
    timeZone: 'Europe/Berlin',
    day: 'numeric',
    month: 'long',
    ...(mitJahr ? { year: 'numeric' } : {}),
  }).format(new Date(iso));
}
const LINK = 'text-current no-underline after:absolute after:inset-0 hover:text-current';

/** Aufmacher der Startseite (ADR 0055): von Fensterrand zu Fensterrand, links Bild oder Fliese, rechts der Titel auf Tiefgrün. */
export async function NachrichtAufmacher({ n, sprache }: { n: NachrichtDaten; sprache: Sprache }) {
  const a = await angaben(n, sprache);
  return (
    <article
      data-morph-karte={`n-${n.slug}`}
      className="group relative grid overflow-clip bg-gruen-950 text-weiss md:grid-cols-2 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] wand:grid-cols-[minmax(0,4fr)_minmax(0,3fr)]"
    >
      {/* Die Höhe trägt die Hülle: `Dingbild` rechnet in Containerhöhen, aus einer Mindesthöhe allein würde null */}
      <div className="relative aspect-16/10 overflow-hidden md:aspect-auto md:min-h-130 wand:min-h-170">
        {n.bild ? (
          <MedienBild bild={n.bild} sprache={sprache} morph="bild" sizes={SIZES_AUFMACHER} className="absolute inset-0 size-full" />
        ) : (
          <NachrichtBild
            morph="bild"
            beschriftung={a.foto}
            n={n}
            className="absolute inset-0 size-full motion-safe:transition-transform motion-safe:duration-(--dauer-moment) motion-safe:ease-eintritt motion-safe:group-hover:scale-105"
          />
        )}
      </div>
      <div className="flex max-w-160 flex-col justify-between gap-8 px-4 py-8 md:p-8 lg:p-14 wand:max-w-none">
        <p className="flex flex-wrap gap-x-4 text-18 text-gruen-100">
          <span className="font-bold text-gold">{a.kategorie}</span>
          <time dateTime={n.veroeffentlichtAm}>{a.datum}</time>
          <NurDeutsch dunkel lang={a.titel.lang} sprache={sprache} />
        </p>
        <div className="flex flex-col gap-4">
          <h3
            lang={a.titel.lang}
            data-morph="titel"
            className="text-display-1 font-bold text-balance wrap-break-word hyphens-auto md:max-menu:text-display-2"
          >
            <Link href={{ pathname: '/nachrichten/[slug]', params: { slug: n.slug } }} className={cn(LINK, 'outline-weiss')}>
              {mitStrich(a.titel.text)}
            </Link>
          </h3>
          {a.kurz.text ? (
            <p lang={a.kurz.lang} className="max-w-text text-20 leading-einleitung text-pretty text-gruen-100">
              {a.kurz.text}
            </p>
          ) : null}
          <span
            aria-hidden
            className="mt-2 flex size-14 items-center justify-center rounded-pill bg-gold text-tinte motion-safe:transition motion-safe:duration-(--dauer-geste) motion-safe:ease-feder motion-safe:group-hover:translate-x-1.5"
          >
            <ArrowRight className="size-7" />
          </span>
        </div>
      </div>
    </article>
  );
}

/**
 * Aufmacher der Nachrichtenseite: am Rechner links der Titel, rechts Nische oder Foto bis zum Fensterrand, beides im ersten
 * Bildschirm; am Telefon liegt der Titel auf einem Papierfeld über dem unteren Rand des Bildes. Beide wandern beim Öffnen in den
 * Beitrag.
 */
export async function NachrichtBuehne({ n, sprache }: { n: NachrichtDaten; sprache: Sprache }) {
  const a = await angaben(n, sprache);
  return (
    <article
      data-morph-karte={`n-${n.slug}`}
      className="group relative isolate overflow-clip lg:flex lg:min-h-124 lg:flex-col lg:justify-center"
    >
      <div className="h-72 overflow-clip md:h-112 lg:absolute lg:inset-y-0 lg:right-0 lg:h-auto lg:w-5/12 lg:[&_.dingbild-wand]:[--sockel:9cqh]!">
        <div className="size-full motion-safe:transition-transform motion-safe:duration-(--dauer-moment) motion-safe:ease-eintritt motion-safe:group-hover:scale-103">
          {n.bild ? (
            <MedienBild bild={n.bild} sprache={sprache} morph="bild" sizes="100vw" vorladen className="size-full" />
          ) : (
            <NachrichtBild kopf morph="bild" beschriftung={a.foto} n={n} className="size-full" />
          )}
        </div>
      </div>
      <div className="relative mx-auto w-full max-w-(--container-inhalt) lg:px-8">
        <div className="relative -mt-14 mr-6 flex flex-col gap-4 bg-papier px-4 pt-6 before:absolute before:inset-y-0 before:right-full before:w-screen before:bg-papier md:-mt-20 md:mr-24 md:gap-5 md:px-8 md:pt-10 lg:mt-0 lg:mr-0 lg:w-7/12 lg:py-14 lg:pr-12 lg:pl-0">
          <p className="flex flex-wrap items-center gap-x-4 gap-y-2 text-18">
            <KategoriePille n={n} name={a.kategorie} />
            <time dateTime={n.veroeffentlichtAm} className="zeit text-20">
              {a.datum}
            </time>
            <NurDeutsch lang={a.titel.lang} sprache={sprache} />
          </p>
          <h2 lang={a.titel.lang} data-morph="titel" className="text-display-1 font-bold text-balance wrap-break-word">
            <Link
              href={{ pathname: '/nachrichten/[slug]', params: { slug: n.slug } }}
              aria-label={`${a.weiterlesen}: ${a.titel.text}`}
              className="text-tinte no-underline after:absolute after:inset-0 hover:text-gruen-800"
            >
              {mitStrich(a.titel.text)}
            </Link>
          </h2>
          {a.kurz.text ? (
            <p lang={a.kurz.lang} className="max-w-text text-20 leading-einleitung text-pretty text-tinte-2 md:text-24 md:leading-snug">
              {a.kurz.text}
            </p>
          ) : null}
          <span
            aria-hidden
            className="mt-1 inline-flex min-h-14 items-center gap-3 self-start rounded-pill bg-gruen-950 px-7 text-20 font-bold text-weiss transition-colors duration-(--dauer-rueckmeldung) group-hover:bg-gruen-800 max-md:justify-center max-md:self-stretch"
          >
            {a.weiterlesen}
            <ArrowRight className="size-5 motion-safe:transition motion-safe:group-hover:translate-x-1" />
          </span>
        </div>
      </div>
    </article>
  );
}

/** Kategorie des Aufmachers als Pille mit ihrer Marke; „Wichtig“ in Rot */
function KategoriePille({ n, name }: { n: NachrichtDaten; name: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-pill px-3.5 py-1 text-16 font-bold text-weiss',
        n.wichtig ? 'bg-fehler' : 'bg-tinte',
      )}
    >
      <KategorieMarke kategorie={n.wichtig ? 'wichtig' : n.kategorie} />
      {name}
    </span>
  );
}

/** Kategorie in Kachel und Register: Marke und Name als Wort, ohne Schildchen (wie auf der Startseite) */
function KategorieWort({ n, name }: { n: NachrichtDaten; name: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-16 font-bold', n.wichtig ? 'text-fehler' : 'text-gruen-800')}>
      <KategorieMarke kategorie={n.wichtig ? 'wichtig' : n.kategorie} />
      {name}
    </span>
  );
}

/** Beitrag im Register (Muster 4): Tag, Monat und Kategorie vorn, Titel groß, Fliese rechts. */
export async function NachrichtZeile({ n, sprache, mitJahr = false }: { n: NachrichtDaten; sprache: Sprache; mitJahr?: boolean }) {
  const a = await angaben(n, sprache);
  return (
    <article
      data-morph-karte={`n-${n.slug}`}
      className="group zeile-zieht relative grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-6 gap-y-3 border-t-2 border-transparent py-6 transition-colors duration-(--dauer-rueckmeldung) hover:bg-sand max-md:grid-cols-[4.5rem_minmax(0,1fr)] max-md:grid-rows-[auto_1fr] max-md:gap-x-4 max-md:gap-y-1 max-md:py-0 md:grid-cols-[minmax(0,2fr)_minmax(0,7fr)_auto] md:gap-x-10 md:py-7"
    >
      <p className="flex flex-col items-start gap-1.5 max-md:col-start-2 max-md:flex-row max-md:flex-wrap max-md:items-baseline max-md:gap-x-4 max-md:pt-4 md:pt-1.5">
        <time dateTime={n.veroeffentlichtAm} className="randrose-ort zeit text-20 leading-tight md:text-24">
          {tagUndMonat(n.veroeffentlichtAm, sprache, mitJahr)}
        </time>
        <KategorieWort n={n} name={a.kategorie} />
        <NurDeutsch lang={a.titel.lang} sprache={sprache} />
      </p>
      <div className="flex min-w-0 flex-col items-start gap-2.5 max-md:col-start-2 max-md:gap-1.5 max-md:pb-5">
        <h3 lang={a.titel.lang} data-morph="titel" className="text-24 leading-tight font-bold text-balance md:text-36">
          <Link
            href={{ pathname: '/nachrichten/[slug]', params: { slug: n.slug } }}
            aria-label={`${a.weiterlesen}: ${a.titel.text}`}
            className="text-tinte no-underline group-hover:text-gruen-800 after:absolute after:inset-0"
          >
            {a.titel.text}
          </Link>
        </h3>
        {a.kurz.text ? (
          <p lang={a.kurz.lang} className="max-w-text text-18 text-pretty text-tinte-2">
            {a.kurz.text}
          </p>
        ) : null}
      </div>
      {/* Telefon: die Fliese als Bahn über die ganze Höhe der Zeile */}
      <div className="relative overflow-hidden max-md:col-start-1 max-md:row-span-2 max-md:row-start-1 max-md:self-stretch md:h-28 md:w-42 md:rounded-lg">
        <div
          data-morph="bild"
          className="absolute inset-0 motion-safe:transition-transform motion-safe:duration-(--dauer-auftritt) motion-safe:ease-eintritt motion-safe:group-hover:scale-115"
        >
          {n.bild ? (
            <MedienBild bild={n.bild} sprache={sprache} sizes="(min-width: 768px) 168px, 72px" className="size-full" />
          ) : (
            <NachrichtBild beschriftung={a.foto} n={n} className="size-full" />
          )}
        </div>
      </div>
    </article>
  );
}

const GLASUREN = ['bg-zypresse', 'bg-koralle', 'bg-salbei'] as const;

/**
 * Drei Beiträge als Fliesenwand von Fensterrand zu Fensterrand. Nachrichtenseite: der erste groß, die zwei anderen daneben
 * übereinander, am Telefon zum Wischen; `reihe` (Startseite, unter dem Aufmacher): alle drei nebeneinander, auf dem Telefon als flache Zeilen.
 * Fliese oder Foto und Glasur stoßen mit einer hellen Fuge aneinander.
 */
export async function Nachrichtenwand({
  liste,
  sprache,
  reihe = false,
}: {
  liste: readonly NachrichtDaten[];
  sprache: Sprache;
  reihe?: boolean;
}) {
  const bildform = reihe ? 'size-full md:aspect-3/2' : 'absolute inset-0 size-full';
  const daten = await Promise.all(liste.slice(0, 3).map(async (n) => ({ n, a: await angaben(n, sprache) })));
  const wand = (
    <ul
      data-rand="voll"
      className={cn(
        'grid gap-1 border-y-4 border-papier',
        reihe ? 'md:grid-cols-3' : 'haus-wisch [--karte:82vw] lg:grid-cols-2 lg:grid-rows-2',
      )}
    >
      {daten.map(({ n, a }, i) => (
        <li key={n.id} className={cn('flex min-w-0', i === 0 && !reihe && 'lg:row-span-2')}>
          <article
            data-morph-karte={`n-${n.slug}`}
            className={cn(
              'group relative grid min-w-0 flex-1 overflow-clip text-weiss',
              GLASUREN[i],
              reihe
                ? 'grid-cols-[7.5rem_minmax(0,1fr)] md:grid-cols-1 md:grid-rows-[auto_1fr] gross:grid-cols-1'
                : i === 0
                  ? 'grid-cols-1 lg:grid-rows-[minmax(20rem,1fr)_auto]'
                  : 'grid-cols-1 sm:grid-cols-2',
            )}
          >
            <div
              className={cn('overflow-clip', !reihe && 'relative aspect-3/2 sm:aspect-auto sm:min-h-72', i > 0 && !reihe && 'sm:order-2')}
            >
              <div className="size-full motion-safe:transition-transform motion-safe:duration-(--dauer-auftritt) motion-safe:ease-eintritt motion-safe:group-hover:scale-105">
                {n.bild ? (
                  <MedienBild bild={n.bild} sprache={sprache} morph="bild" sizes={SIZES_AUFMACHER} className={bildform} />
                ) : (
                  <NachrichtBild morph="bild" beschriftung={a.foto} n={n} className={bildform} />
                )}
              </div>
            </div>
            <div
              className={cn(
                'flex min-w-0 flex-col gap-4 px-4 md:p-8',
                reihe ? 'gap-2 py-5 md:gap-3' : i === 0 ? 'py-8 lg:p-14' : 'justify-between py-8 lg:p-6 xl:p-10',
              )}
            >
              <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-18">
                <span className="inline-flex items-center gap-2 font-bold">
                  <KategorieMarke kategorie={n.wichtig ? 'wichtig' : n.kategorie} />
                  {a.kategorie}
                </span>
                <time dateTime={n.veroeffentlichtAm}>{a.datum}</time>
                <NurDeutsch dunkel lang={a.titel.lang} sprache={sprache} />
              </p>
              <div className="flex flex-col gap-3">
                <h3
                  lang={a.titel.lang}
                  data-morph="titel"
                  className={cn(
                    'font-bold text-balance wrap-break-word hyphens-auto',
                    reihe ? 'text-24 leading-tight md:text-30' : i === 0 ? 'text-display-2' : 'text-30 leading-tight lg:max-xl:text-24',
                  )}
                >
                  <Link
                    href={{ pathname: '/nachrichten/[slug]', params: { slug: n.slug } }}
                    aria-label={`${a.weiterlesen}: ${a.titel.text}`}
                    className={cn(LINK, 'decoration-2 underline-offset-6 outline-weiss group-hover:underline')}
                  >
                    {mitStrich(a.titel.text)}
                  </Link>
                </h3>
                {a.kurz.text ? (
                  <p
                    lang={a.kurz.lang}
                    className={cn(
                      'max-w-text text-pretty',
                      i === 0 && !reihe ? 'text-20 leading-einleitung' : 'text-18',
                      reihe && 'max-md:hidden',
                    )}
                  >
                    {a.kurz.text}
                  </p>
                ) : null}
              </div>
            </div>
          </article>
        </li>
      ))}
    </ul>
  );
  if (reihe) return wand;
  return (
    <div className="haus-wisch-rahmen">
      {wand}
      <span aria-hidden className="wisch-schnur mx-4" />
    </div>
  );
}
