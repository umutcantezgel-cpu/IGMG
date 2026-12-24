import { ArrowDown, ArrowLeft, ArrowRight, BookOpenText, FileText } from 'lucide-react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { PILLE } from '@/components/verwaltung/seiten/Ansichten';
import { RichText } from '@/components/website/RichText';
import { datumLang, uhrzeit } from '@/lib/i18n/format';
import { ohneAktenzeichen } from '@/lib/inhalt/aktenzeichen';
import { cn } from '@/lib/utils';
import type { FreigabeEintrag } from '@/server/queries/verwaltung/freigaben';
import { Klebebalken } from './Klebebalken';

export const blattSchluessel = (e: FreigabeEintrag) => `${e.inhaltTyp}:${e.inhaltId}`;
const adresse = (e: FreigabeEintrag) => `/verwaltung/freigaben?blatt=${encodeURIComponent(blattSchluessel(e))}`;
/** Wortbedeutungen tragen das arabische Wort als Titel */
const arabisch = (e: FreigabeEintrag) => (e.inhaltTyp === 'quran_wortbedeutung' ? ({ lang: 'ar', dir: 'rtl' } as const) : {});

/**
 * Der Stapel neben dem Prüfpult (ADR 0055): alle offenen Inhalte, nach Art und Sorte geordnet, der offene ist markiert. Die
 * Liste rollt in sich und beginnt beim offenen Blatt (`scroll-initial-target`, sonst oben).
 */
export async function Pruefstapel({ eintraege, aktiv, fuss }: { eintraege: FreigabeEintrag[]; aktiv: number; fuss?: ReactNode }) {
  const t = await getTranslations('verwaltung.freigaben');
  const gruppen = (['religioes', 'redaktion'] as const)
    .map((art) => ({ art, blaetter: eintraege.map((e, i) => ({ e, i })).filter(({ e }) => e.art === art) }))
    .filter((g) => g.blaetter.length);
  return (
    <nav aria-label={t('stapel')} className="flex min-w-0 flex-col gap-6 max-xl:order-last xl:sticky xl:top-6">
      {gruppen.map(({ art, blaetter }) => (
        <section key={art} aria-labelledby={`gruppe-${art}`} className="flex min-h-0 flex-col">
          <h2 id={`gruppe-${art}`} className="flex items-center gap-2.5 border-b-2 border-tinte pb-2.5 text-20 leading-tight font-bold">
            {art === 'religioes' ? (
              <BookOpenText aria-hidden className="size-6 shrink-0 text-koralle" />
            ) : (
              <FileText aria-hidden className="size-6 shrink-0 text-koralle" />
            )}
            {t(`gruppe.${art}`)}
            <span className="ml-auto text-tinte-2">{blaetter.length}</span>
          </h2>
          <ul className="max-h-[min(60svh,40rem)] overflow-y-auto overscroll-contain">
            {blaetter.map(({ e, i }, k) => {
              const neueSorte = blaetter[k - 1]?.e.inhaltTyp !== e.inhaltTyp;
              return (
                <li key={blattSchluessel(e)} className={cn('border-b border-linie', i === aktiv && 'pruefstapel-hier')}>
                  {neueSorte ? <p className="bg-sand px-3 py-1.5 text-16 font-bold text-tinte-2">{t(`typ.${e.inhaltTyp}`)}</p> : null}
                  <NextLink
                    href={adresse(e)}
                    prefetch={false}
                    aria-current={i === aktiv ? 'true' : undefined}
                    className={cn(
                      'flex min-h-12 items-center gap-3 px-3 py-2 text-18 leading-snug text-tinte no-underline -outline-offset-3 hover:bg-gruen-50 hover:text-tinte',
                      i === aktiv && 'bg-gruen-950 font-bold text-weiss hover:bg-gruen-950 hover:text-weiss',
                    )}
                  >
                    <span aria-hidden className={cn('size-3 shrink-0 sternform', i === aktiv ? 'bg-gold' : 'bg-linie')} />
                    <span {...arabisch(e)} className="line-clamp-2 min-w-0 wrap-anywhere">
                      {e.titel}
                    </span>
                  </NextLink>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {fuss}
    </nav>
  );
}

const BLAETTERN =
  'inline-flex size-12 items-center justify-center gap-2 rounded-pill border-2 border-tinte text-18 font-bold text-tinte no-underline druck hover:bg-tinte hover:text-weiss md:w-auto md:px-5';

/**
 * Ein Blatt auf dem Prüfpult: der Inhalt in Lesegröße auf dem obersten Bogen des Stapels, unten die Entscheidung
 * (`children`). Wie viele Bögen darunter liegen, zeigt der Rand. Am unteren Fensterrand bleibt der Balken zum Blättern stehen.
 */
export async function Pruefblatt({
  eintrag: e,
  nr,
  anzahl,
  zurueck,
  weiter,
  darfEntscheiden,
  children,
}: {
  eintrag: FreigabeEintrag;
  nr: number;
  anzahl: number;
  zurueck?: FreigabeEintrag;
  weiter?: FreigabeEintrag;
  /** Ohne dieses Recht verspricht der Balken keine Entscheidung, sondern führt zum Hinweis, wer sie trifft */
  darfEntscheiden: boolean;
  children: ReactNode;
}) {
  const t = await getTranslations('verwaltung.freigaben');
  const zeit = (d: Date) => `${datumLang(d, 'de')}, ${uhrzeit(d, 'de')}`;
  const lesetext = 'max-w-text text-20 leading-relaxed [&_a]:underline [&_a]:underline-offset-4';
  return (
    <div className="pruefpult flex min-w-0 flex-col gap-5">
      <p className="font-display text-24 font-bold md:text-30">{t('blatt', { nr: nr + 1, anzahl })}</p>
      <article
        aria-labelledby="pruefblatt"
        data-boegen={Math.min(anzahl - nr - 1, 3)}
        className="pruefblatt flex flex-col gap-7 border-t-8 border-gold bg-weiss p-5 md:p-10"
      >
        <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-tinte pb-6">
          <div className="flex min-w-0 flex-col gap-2">
            <p className="text-18 font-bold text-koralle">{t(`typ.${e.inhaltTyp}`)}</p>
            <h2
              id="pruefblatt"
              // Aussagen der Lern-App tragen einen ganzen Satz als Titel
              className={cn(
                'font-bold wrap-anywhere',
                e.titel.length > 60 ? 'text-24 leading-snug md:text-30' : 'text-30 leading-tight text-balance md:text-48',
              )}
              {...arabisch(e)}
            >
              {e.titel}
            </h2>
            <p className="text-16 text-tinte-2">
              {e.eingereichtAm
                ? e.eingereichtVon
                  ? t('eingereicht', { name: e.eingereichtVon, datum: zeit(e.eingereichtAm) })
                  : t('eingereichtOhneName', { datum: zeit(e.eingereichtAm) })
                : e.eingereichtVon
                  ? t('verfasstVon', { name: ohneAktenzeichen(e.eingereichtVon) })
                  : null}
            </p>
          </div>
          {e.inhaltTyp === 'seite' ? (
            <NextLink
              href={`/verwaltung/freigaben/seite/${e.inhaltId}`}
              aria-label={t('seiteAnsehenName', { titel: e.titel })}
              className="inline-flex min-h-12 items-center gap-2 font-bold underline underline-offset-4"
            >
              {t('seiteAnsehen')}
              <ArrowRight aria-hidden className="size-4" />
            </NextLink>
          ) : null}
        </header>
        {e.angaben.length ? (
          <dl className="grid gap-x-8 gap-y-1 text-18 md:grid-cols-[minmax(9rem,auto)_minmax(0,1fr)] md:gap-y-4 md:text-20">
            {e.angaben.map((g, i) => (
              <div key={i} className="contents">
                <dt className="font-bold text-tinte-2">{t(`angabe.${g.label}`)}</dt>
                <dd
                  lang={g.lang}
                  dir={g.dir}
                  className={cn('max-w-text whitespace-pre-line max-md:mb-3', g.dir === 'rtl' && 'font-arabic text-30 leading-loose')}
                >
                  {g.wert}
                </dd>
              </div>
            ))}
          </dl>
        ) : null}
        {e.text ? (
          <div className={cn('border-t border-linie pt-6', lesetext)}>
            <RichText doc={e.text} />
          </div>
        ) : null}
        {e.textUebersetzungen?.map((u) => (
          <details key={u.sprache} className="group border-t border-linie pt-2">
            <summary className="flex min-h-12 cursor-pointer items-center gap-3 text-20 font-bold">
              <span className={cn(PILLE, 'bg-gruen-950 text-weiss uppercase')}>{u.sprache}</span>
              {t('angabe.textSprache', { sprache: t(`sprachname.${u.sprache}`) })}
            </summary>
            <div lang={u.sprache} className={cn('pt-4 pb-2', lesetext)}>
              <RichText doc={u.doc} />
            </div>
          </details>
        ))}
        <div id="entscheidung" className="scroll-mt-6 border-t-2 border-tinte pt-6">
          {children}
        </div>
      </article>
      {/* Der Balken gibt nicht selbst frei: Er führt ans Ende des Blatts, dort liegt das Siegel. Der goldene Faden zeigt, wie
          weit das Blatt gelesen ist */}
      <Klebebalken className="blattbalken">
        <span aria-hidden className="blattbalken-faden" />
        <nav aria-label={t('blaettern')} className="blattbalken-reihe">
          {zurueck ? (
            <NextLink href={adresse(zurueck)} prefetch={false} rel="prev" className={BLAETTERN}>
              <ArrowLeft aria-hidden className="size-5" />
              <span className="max-md:sr-only">{t('voriges')}</span>
            </NextLink>
          ) : null}
          <a
            href="#entscheidung"
            className="blattbalken-mitte inline-flex min-h-12 druck items-center justify-center gap-2 rounded-pill bg-gruen-950 px-6 text-18 font-bold text-weiss no-underline hover:bg-gruen-800 hover:text-weiss"
          >
            {darfEntscheiden ? t('zurEntscheidung') : t('werEntscheidet')}
            <ArrowDown aria-hidden className="size-5" />
          </a>
          {weiter ? (
            <NextLink href={adresse(weiter)} rel="next" className={BLAETTERN}>
              <span className="max-md:sr-only">{t('naechstes')}</span>
              <ArrowRight aria-hidden className="size-5" />
            </NextLink>
          ) : null}
        </nav>
      </Klebebalken>
    </div>
  );
}
