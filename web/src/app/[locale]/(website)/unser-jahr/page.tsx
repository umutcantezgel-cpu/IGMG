import '@/app/gestaltung/jahr.css';
import '@/app/gestaltung/jahresblick.css';
import { ArrowRight, Printer } from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { DruckKnopf } from '@/components/website/gebetszeiten/DruckKnopf';
import { Jahreswand, WandMuster, WandStern, type WandEintrag } from '@/components/website/jahr/Jahreswand';
import { SternImFlug, Tagesstern } from '@/components/website/jahr/Tagesstern';
import { datumVon, LOCALE } from '@/components/website/kalender/MonatsKalender';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { Text } from '@/components/website/Text';
import { Bord } from '@/components/website/weiter/Bord';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import type { Mehrsprachig } from '@/lib/db/schema/typen';
import { hijriText } from '@/lib/gebetszeiten/hijri';
import type { KalenderTag } from '@/lib/kalender/abgleich';
import { jahresWand } from '@/lib/kalender/jahreswand';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { cn } from '@/lib/utils';
import { heuteBerlin } from '@/lib/zeit/heute';
import { ladeBesondereTage, ladeKalenderTermine, ladeTreffenTage } from '@/server/queries/kalender';
import { ladeNachrichten } from '@/server/queries/nachrichten';
import { ladeVeranstaltungen } from '@/server/queries/veranstaltungen';

export const ensureStatic = 'navigation';

/** So viele frühere Jahre mit Beiträgen hängen unter dem laufenden */
const FRUEHER = 3;
const ZEICHEN = ['tag', 'freitag', 'ramadan', 'fest', 'treffen', 'termin', 'nachricht', 'roh'] as const;
/** Feld von heute in der Wand: Ziel des großen Sterns */
const HEUTE = 'jahr-heute';
const TEXTLINK =
  'inline-flex min-h-12 items-center gap-2 text-18 font-bold text-current underline decoration-2 underline-offset-4 hover:decoration-4';

type Beitrag = { art: 'termin' | 'nachricht'; datum: string; slug: string; titel: Mehrsprachig };
const zielZu = (b: Beitrag) =>
  ({
    pathname: b.art === 'termin' ? ('/veranstaltungen/[slug]' as const) : ('/nachrichten/[slug]' as const),
    params: { slug: b.slug },
  }) as const;
const berlinTag = (iso: string) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(new Date(iso));

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('unserJahr');
  return metadatenFuer({ pfad: '/unser-jahr', titel: t('titel'), beschreibung: t('metaBeschreibung') });
}

async function ladeJahr(jahr: number) {
  const [von, bis] = [`${jahr}-01-01`, `${jahr}-12-31`];
  const [besondere, { termine }, treffen, nachrichten] = await Promise.all([
    ladeBesondereTage(von, bis),
    ladeKalenderTermine(von, bis),
    ladeTreffenTage(von, bis),
    ladeNachrichten(),
  ]);
  const beitraege: Beitrag[] = [
    ...termine.map((x) => ({ art: 'termin' as const, datum: x.datum, slug: x.slug, titel: x.titel })),
    ...nachrichten.map((n) => ({ art: 'nachricht' as const, datum: berlinTag(n.veroeffentlichtAm), slug: n.slug, titel: n.titel })),
  ]
    .filter((b) => b.datum >= von && b.datum <= bis)
    .sort((a, b) => a.datum.localeCompare(b.datum));
  return { besondere, treffen: new Set(treffen), beitraege };
}

/** Alles, was die Wand zeigt, als Liste: je Monat die Beiträge und die besonderen Tage */
async function Nachlese({ beitraege, besondere, stufe }: { beitraege: Beitrag[]; besondere: KalenderTag[]; stufe: 3 | 4 }) {
  const sprache = (await getLocale()) as Locale;
  const [t, tk] = await Promise.all([getTranslations('unserJahr'), getTranslations('kalender')]);
  const Kopf = `h${stufe}` as const;
  const alle = [
    ...beitraege.map((b) => ({ datum: b.datum, beitrag: b, tag: null })),
    ...besondere.map((b) => ({ datum: b.datum, beitrag: null, tag: b })),
  ].sort((a, b) => a.datum.localeCompare(b.datum));
  if (!alle.length) return <p className="text-20 text-tinte-2">{t('leer')}</p>;
  const monate = [...new Set(alle.map((x) => x.datum.slice(0, 7)))];
  const monatsname = new Intl.DateTimeFormat(LOCALE[sprache], { month: 'long', timeZone: 'UTC' });
  return (
    <div className="gap-x-12 md:columns-2 xl:columns-3">
      {monate.map((m) => (
        <section key={m} className={cn('mb-10', alle.filter((x) => x.datum.startsWith(m)).length < 5 && 'break-inside-avoid')}>
          <Kopf className="break-after-avoid border-b-2 border-tinte pb-2 text-30 leading-tight font-bold md:text-36">
            {monatsname.format(datumVon(`${m}-01`))}
          </Kopf>
          <ul>
            {alle
              .filter((x) => x.datum.startsWith(m))
              .map((x, i) => (
                <li
                  key={i}
                  className="grid break-inside-avoid grid-cols-[3rem_minmax(0,1fr)] items-baseline gap-x-3 border-b border-rand py-3 text-18"
                >
                  <time dateTime={x.datum} className="font-display text-24 leading-none font-bold tabular-nums">
                    {Number(x.datum.slice(8))}
                  </time>
                  <span className="flex flex-col">
                    {x.beitrag ? (
                      <Link href={zielZu(x.beitrag)} className="font-bold text-tinte underline-offset-4 hover:text-gruen-700">
                        <Text feld={x.beitrag.titel} sprache={sprache} />
                      </Link>
                    ) : (
                      <span className="font-bold">
                        {x.tag.schluessel ? tk(`tage.${x.tag.schluessel}`) : <Text feld={x.tag.titel} sprache={sprache} />}
                      </span>
                    )}
                    <span className="text-16 text-tinte-2">
                      {x.beitrag
                        ? t(`art.${x.beitrag.art}`)
                        : [hijriText(x.datum, LOCALE[sprache]), x.tag.tage > 1 ? t('bisTag', { tage: x.tag.tage }) : null]
                            .filter(Boolean)
                            .join(' · ')}
                    </span>
                  </span>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/**
 * Unser Jahr (ADR 0055): das laufende Jahr als Fliesenwand mit Legende in echten Zahlen, darunter alles als Liste, dann die
 * früheren Jahre mit Beiträgen als schmale Wände. Statisch; „heute“ ist das stündlich erneuerte Datum. Gedruckt wird die Wand
 * des laufenden Jahres als Plakat (A4 quer).
 */
export default async function UnserJahr() {
  const sprache = (await getLocale()) as Locale;
  const [t, tk, heute, nachrichten, veranstaltungen] = await Promise.all([
    getTranslations('unserJahr'),
    getTranslations('kopf'),
    heuteBerlin(),
    ladeNachrichten(),
    ladeVeranstaltungen(),
  ]);
  const frueher = [
    ...new Set([
      ...nachrichten.map((n) => Number(berlinTag(n.veroeffentlichtAm).slice(0, 4))),
      ...veranstaltungen.filter((v) => !v.regel).map((v) => Number(berlinTag(v.beginn).slice(0, 4))),
    ]),
  ]
    .filter((j) => j < heute.jahr)
    .sort((a, b) => b - a)
    .slice(0, FRUEHER);
  const [jetzt, ...davor] = await Promise.all(
    [heute.jahr, ...frueher].map(async (jahr) => {
      const daten = await ladeJahr(jahr);
      return { jahr, ...daten, wand: jahresWand(jahr, heute.datum, daten.besondere) };
    }),
  );
  if (!jetzt) return null;
  const kurz = new Intl.DateTimeFormat(LOCALE[sprache], { month: 'short', timeZone: 'UTC' });
  const monate = Array.from({ length: 12 }, (_, i) => kurz.format(datumVon(`2026-${String(i + 1).padStart(2, '0')}-01`)).replace('.', ''));
  const wochentag = new Intl.DateTimeFormat(LOCALE[sprache], { weekday: 'short', timeZone: 'UTC' });
  // Der 1. Juni 2026 ist ein Montag
  const wochentage = Array.from({ length: 7 }, (_, i) => wochentag.format(datumVon(`2026-06-0${1 + i}`)).replace('.', ''));
  const ganz = new Intl.DateTimeFormat(LOCALE[sprache], {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
  const heutig = jetzt.wand.tage.findLast((x) => x.vergangen);
  const tagMonat = new Intl.DateTimeFormat(LOCALE[sprache], { day: 'numeric', month: 'long', timeZone: 'UTC' });
  const eintraege = (beitraege: Beitrag[], mitLink: boolean): WandEintrag[] => {
    // Je Tag eine Fliese: die des ersten Beitrags, der Rest steht in der Liste
    const tage = new Map(beitraege.toReversed().map((b) => [b.datum, b]));
    return [...tage.values()].map((b) => ({
      datum: b.datum,
      kennung: b.slug,
      art: b.art,
      titel: (
        <>
          <span className="block text-16">{tagMonat.format(datumVon(b.datum))}</span>
          <Text feld={b.titel} sprache={sprache} className="font-bold" />
        </>
      ),
      link: mitLink
        ? (kinder, klasse) => (
            <Link href={zielZu(b)} className={klasse}>
              {kinder}
            </Link>
          )
        : undefined,
    }));
  };
  const z = jetzt.wand.zahlen;
  const zahlen = {
    tag: z.vergangen,
    freitag: z.freitage,
    ramadan: z.ramadan,
    fest: z.feste,
    termin: jetzt.beitraege.filter((b) => b.art === 'termin').length,
    nachricht: jetzt.beitraege.filter((b) => b.art === 'nachricht').length,
    treffen: [...jetzt.treffen].filter((d) => d <= heute.datum).length,
    roh: z.tage - z.vergangen,
  };
  return (
    <Seitenrahmen bereich="moschee" seite="unser-jahr" sprachZiel="/unser-jahr" pfad={[{ label: tk('moschee') }, { label: t('titel') }]}>
      {/* Vom einen Stern zur ganzen Wand (Welle 19, B7): Der Stern von heute verkleinert sich beim Rollen auf sein Feld. Am
          Bildschirm folgt die Wand direkt auf den Kopf, die Jahreszahl mit der Legende steht darunter (jahresblick.css). */}
      <div className="jahresblick">
        <section aria-labelledby="jahr-titel" className="jahresblick-kopf bg-gruen-950 text-weiss">
          <div className="jahresblick-text">
            <p className="text-18 font-bold">{t('kennung')}</p>
            <h1 id="jahr-titel" className="text-display-1 font-bold text-balance lg:text-ziffer">
              {t('titel')}
            </h1>
            <p className="jahresblick-datum">
              <span className="block text-18 font-bold md:text-20">{t('heute')}</span>
              <time dateTime={heute.datum} className="block font-display text-24 leading-tight font-bold text-balance md:text-36">
                {ganz.format(datumVon(heute.datum))}
              </time>
              <span className="block text-18 md:text-24">{hijriText(heute.datum, LOCALE[sprache])}</span>
            </p>
            <p className="max-w-text text-18 leading-einleitung text-pretty md:text-20">{t('untertitel')}</p>
          </div>
          {heutig ? <Tagesstern tag={heutig} ziel={HEUTE} name={t('zuHeute')} /> : null}
        </section>
        <section aria-labelledby="jahr-aktuell" className="jahresplakat bg-gruen-950 text-weiss" data-druckbild="jahr">
          <WandMuster />
          <div className="mx-auto flex max-w-(--container-inhalt) flex-wrap items-end gap-x-16 gap-y-6 px-4 pt-6 pb-8 md:px-8 md:pt-10 md:pb-12">
            <h2 id="jahr-aktuell" className="font-display text-buehne leading-none font-bold tabular-nums">
              <span aria-hidden="true">{jetzt.jahr}</span>
              <span className="sr-only">{t('wand', { jahr: String(jetzt.jahr) })}</span>
            </h2>
            <ul className="grid w-full grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3 lg:w-auto lg:flex-1 xl:grid-cols-4">
              {ZEICHEN.filter((k) => zahlen[k] > 0).map((k) => (
                <li key={k} className="flex items-center gap-3 md:gap-4">
                  <WandStern art={k} className="size-11 md:size-14" />
                  <span className="flex flex-col">
                    <span className="font-display text-30 leading-none font-bold tabular-nums md:text-36">{zahlen[k]}</span>
                    <span className="text-16 leading-snug md:text-18">{t(`zahl.${k}`, { anzahl: zahlen[k] })}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <Jahreswand
            wand={jetzt.wand}
            treffen={jetzt.treffen}
            eintraege={eintraege(jetzt.beitraege, true)}
            monate={monate}
            heute={t('heute')}
            heuteId={HEUTE}
            heutigesFeld={(tag, woche, wort) => (
              <SternImFlug tag={tag} woche={woche} wochentage={wochentage}>
                {wort}
              </SternImFlug>
            )}
          />
          <p className="mx-auto max-w-(--container-inhalt) px-4 py-5 text-18 md:px-8">
            {t('lesart')} {jetzt.besondere.some((b) => b.vorlaeufig) ? t('hinweis') : null}
          </p>
        </section>
      </div>

      <section
        aria-labelledby="jahr-liste"
        className="mx-auto flex max-w-(--container-inhalt) flex-col gap-8 px-4 py-abschnitt md:gap-12 md:px-8"
      >
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
          <h2 id="jahr-liste" className="text-display-2 font-bold text-balance">
            {t('liste')}
          </h2>
          <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
            <Link href="/kalender" className={TEXTLINK}>
              {t('kalender')}
              <ArrowRight aria-hidden className="size-5" />
            </Link>
            <Link href="/veranstaltungen" className={TEXTLINK}>
              {t('veranstaltungen')}
              <ArrowRight aria-hidden className="size-5" />
            </Link>
            <DruckKnopf>
              <Printer aria-hidden className="size-5" />
              <span>{t('drucken')}</span>
            </DruckKnopf>
          </div>
        </div>
        <Nachlese beitraege={jetzt.beitraege} besondere={jetzt.besondere} stufe={3} />
      </section>

      {davor.length ? (
        <section aria-labelledby="jahr-frueher" className="flex flex-col gap-abschnitt-klein pb-abschnitt">
          <h2 id="jahr-frueher" className="mx-auto w-full max-w-(--container-inhalt) px-4 text-display-2 font-bold md:px-8">
            {t('frueher')}
          </h2>
          {davor.map((j) => (
            <div key={j.jahr} className="flex flex-col">
              <h3 className="mx-auto w-full max-w-(--container-inhalt) px-4 pb-4 font-display text-ziffer font-bold tabular-nums md:px-8">
                {j.jahr}
              </h3>
              <Jahreswand klein wand={j.wand} treffen={j.treffen} eintraege={eintraege(j.beitraege, false)} monate={monate} />
              <div className="mx-auto w-full max-w-(--container-inhalt) px-4 pt-8 md:px-8">
                <Nachlese beitraege={j.beitraege} besondere={[]} stufe={4} />
              </div>
            </div>
          ))}
        </section>
      ) : null}
      <Bord seiten={['kalender', 'ramadan', 'astrolabium', 'fliesenwerkstatt']} />
    </Seitenrahmen>
  );
}
