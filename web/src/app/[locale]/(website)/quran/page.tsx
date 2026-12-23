import { ArrowDown } from 'lucide-react';
import type { Metadata } from 'next';
import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import type { CSSProperties } from 'react';
import { Abschnittskopf } from '@/components/website/Abschnittskopf';
import { NachOben } from '@/components/website/NachOben';
import { Gitter } from '@/components/website/ornament/Gitter';
import { LeereWand } from '@/components/website/LeereWand';
import { PageHeader } from '@/components/website/PageHeader';
import { OfflineListe } from '@/components/website/quran/OfflineListe';
import { Sternwand, SternZiffer, STERN_LINK } from '@/components/website/quran/Sternwand';
import { SurenRegister } from '@/components/website/quran/SurenRegister';
import { SurenSkyline } from '@/components/website/quran/SurenSkyline';
import { SurenSuche } from '@/components/website/quran/SurenSuche';
import { Weiterlesen } from '@/components/website/quran/Weiterlesen';
import { WeiterlesenZeile } from '@/components/website/quran/WeiterlesenZeile';
import { Bereichswand } from '@/components/website/ornament/Bereichswand';
import { Seitenkopf } from '@/components/website/Seitenkopf';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { Link } from '@/i18n/link';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { klassen } from '@/lib/klassen';
import { TAJWID_FAMILIEN } from '@/lib/quran/tajwid';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { surenFuer } from '@/lib/quran/surennamen';
import { ladeCuzBereiche, ladeQuranStand } from '@/server/queries/quran';
import '@/components/website/quran/quran.css';

export const ensureStatic = 'navigation';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('quranSeite');
  return metadatenFuer({ pfad: '/quran', titel: t('titel'), beschreibung: t('untertitel') });
}

/**
 * Übersicht /quran (O-Q01, Gestaltung ADR 0055): Kopf im Licht der Tageszeit mit der Suren-Skyline, darunter Suche,
 * „Weiterlesen“ aus dem Gerät (am Telefon schon im Kopf) und das Register aller 114 Suren (Zeile → Surenseite mit Morph), dann als Bruch die
 * Sternwand der 30 Cüz auf Kobalt und zum Schluss die sechs Tajwid-Familien. Sprungmarken führen über das lange Register
 * hinweg, auf langen Strecken „Nach oben“ (Sichtabnahme K-3, K-4).
 */
export default async function QuranEinstieg() {
  const sprache = (await getLocale()) as Locale;
  const t = await getTranslations('quranSeite');
  const tu = await getTranslations('quranSeite.uebersicht');
  const [{ suren: alle }, bereiche, format] = await Promise.all([ladeQuranStand(), ladeCuzBereiche(), getFormatter()]);
  const suren = surenFuer(alle, sprache);
  // Letzte Lesestelle aus dem Gerät: am Telefon als flache Karte im Kopf, sonst als Platte neben der Suche
  const stellen = {
    namen: suren.map((s) => s.umschrift),
    pfadSure: pfadFuer({ pathname: '/quran/[sure]', params: { sure: '__s__' } }, sprache),
    pfadCuz: pfadFuer({ pathname: '/quran/cuz/[nr]', params: { nr: '__n__' } }, sprache),
  };
  const stellenTexte = { stelle: tu.raw('weiterlesenStelle') as string, stelleCuz: tu.raw('weiterlesenCuz') as string };
  const cuzZiel = (nr: number) => ({ pathname: '/quran/cuz/[nr]', params: { nr: String(nr) } }) as const;

  return (
    <Seitenrahmen bereich="islam" seite="quran" sprachZiel="/quran" pfad={[{ label: t('breadcrumb') }]}>
      {suren.length === 0 ? (
        <>
          <PageHeader wand="islam" kennung={t('eyebrow')} titel={t('titel')} untertitel={t('untertitel')} />
          <div className="mx-auto max-w-(--container-inhalt) px-4 py-abschnitt md:px-8">
            <LeereWand>
              <p className="text-30 leading-tight font-bold md:text-36">{t('keineSuren')}</p>
              <p className="max-w-text text-18 text-tinte-2 md:text-20">{t('keineSurenText')}</p>
            </LeereWand>
          </div>
        </>
      ) : (
        <>
          <Seitenkopf
            kennung={t('eyebrow')}
            titel={t('titel')}
            titelZeichen={
              <span
                aria-hidden
                lang="ar"
                dir="rtl"
                className="order-last font-kufi text-display-1 leading-tight font-semibold text-licht-linie"
              >
                القرآن
              </span>
            }
            kinder={
              <div className="flex max-w-text flex-col gap-2 md:max-w-120 md:gap-4 lg:max-w-136">
                <p className="text-18 leading-normal text-pretty text-licht-text-2 md:text-20 md:leading-einleitung lg:text-24 lg:leading-snug">
                  {t('untertitel')}
                </p>
                <p className="zeit text-18 md:text-20">
                  {tu('bestand', {
                    suren: suren.length,
                    verse: format.number(suren.reduce((n, s) => n + s.verseAnzahl, 0)),
                    cuz: bereiche.length,
                  })}
                </p>
                <WeiterlesenZeile {...stellen} texte={stellenTexte} titel={tu('weiterlesenTitel')} lesezeichen={tu('lesezeichenTitel')} />
              </div>
            }
            hinten={<SurenSkyline suren={suren} sprache={sprache} />}
            himmel={<Bereichswand wand="islam" id="seitenkopf" sonne auslauf="himmel-auslauf-links" className="-z-10 seitenkopf-sonne" />}
          />

          <section
            aria-labelledby="suren-titel"
            className="mx-auto flex max-w-(--container-inhalt) flex-col gap-5 px-4 pt-4 pb-abschnitt md:gap-14 md:px-8 md:pt-6"
          >
            <div className="flex flex-col gap-x-16 gap-y-2 text-18 md:flex-row md:items-start md:justify-between">
              <p className="max-w-einleitung text-pretty text-tinte-2 max-md:text-16 max-md:leading-snug">{tu('skylineText')}</p>
              <ul className="flex shrink-0 flex-wrap gap-x-7 gap-y-1 max-md:text-16">
                {(['mekki', 'medeni'] as const).map((ort) => (
                  <li key={ort} className="inline-flex items-center gap-2.5 font-bold">
                    <span aria-hidden data-ort={ort} className="skyline-probe" />
                    {t(`ort.${ort}`)}
                  </li>
                ))}
              </ul>
            </div>
            <SurenSuche
              kopf={
                <>
                  <div className="flex flex-col gap-2 md:gap-3">
                    <h2 id="suren-titel" className="text-display-2 font-bold">
                      {tu('surenTitel')}
                    </h2>
                    <p className="max-w-text text-18 leading-normal text-pretty text-tinte-2 md:text-20 md:leading-einleitung">
                      {tu('surenText')}
                    </p>
                  </div>
                  {/* Sprungmarken: Cüz und Tajwid stehen nach dem langen Register */}
                  <nav aria-label={tu('sprungLabel')} className="flex flex-wrap gap-x-6">
                    {[
                      { ziel: '#cuz', text: tu('cuzTitel') },
                      { ziel: '#tajwid-titel', text: tu('tajwidTitel') },
                    ].map((s) => (
                      <a
                        key={s.ziel}
                        href={s.ziel}
                        className="inline-flex min-h-12 items-center gap-2 text-18 font-bold text-gruen-700 underline decoration-minze decoration-2 underline-offset-6 hover:text-gruen-700 hover:decoration-kobalt"
                      >
                        {s.text}
                        <ArrowDown aria-hidden className="size-5" />
                      </a>
                    ))}
                  </nav>
                </>
              }
              neben={
                <div id="weiterlesen" className="flex flex-col gap-4">
                  <Weiterlesen
                    zierde={
                      <Gitter
                        art="acht"
                        groesse={200}
                        winkel={56}
                        className="absolute inset-0 -z-10 size-full platte-auslauf text-minze opacity-35"
                      />
                    }
                    {...stellen}
                    anfang={{ nr: suren[0].nr, nameAr: suren[0].nameAr }}
                    texte={{
                      ...stellenTexte,
                      titel: tu('weiterlesenTitel'),
                      link: tu('weiterlesenLink'),
                      lesezeichenTitel: tu('lesezeichenTitel'),
                      lesezeichenLink: tu('lesezeichenLink'),
                      leer: tu('weiterlesenLeer'),
                      geraet: tu('geraetHinweis'),
                      beginn: tu('weiterlesenBeginn', { name: suren[0].umschrift }),
                    }}
                  />
                  <OfflineListe
                    texte={{
                      liste: t('offline.liste'),
                      listeGroesse: t.raw('offline.listeGroesse') as string,
                      listeEntfernen: t.raw('offline.listeEntfernen') as string,
                    }}
                  />
                </div>
              }
              texte={{
                label: tu('sucheLabel'),
                platzhalter: tu('suchePlatzhalter'),
                hilfe: tu('sucheHilfe'),
                keine: tu('trefferKeine'),
                treffer: tu.raw('treffer') as string,
              }}
            >
              <SurenRegister suren={suren} />
            </SurenSuche>
          </section>

          {/* Die letzte Sternreihe endet auf der Kante: Ihre Spitzen gehen in das Papier darunter über */}
          <section id="cuz" aria-labelledby="cuz-titel" className="overflow-clip bg-zypresse text-weiss">
            <Abschnittskopf
              id="cuz-titel"
              titel={tu('cuzTitel')}
              text={<span className="text-weiss">{tu('cuzText')}</span>}
              ton="dunkel"
              className="mx-auto max-w-(--container-inhalt) px-4 pt-abschnitt-klein pb-6 md:px-8 md:pt-abschnitt md:pb-14"
            />
            <nav aria-label={tu('cuzListe')} className="mx-auto max-w-[110rem]">
              {/* Sechs Gruppen zu fünf Cüz treten nacheinander hervor (K-007: höchstens acht Schritte) */}
              <Sternwand className="cuz-wand">
                {bereiche.map((b, i) => (
                  <li key={b.nr} className="cuz-stern" style={{ '--gruppe': Math.floor(i / 5) } as CSSProperties}>
                    <Link
                      href={cuzZiel(b.nr)}
                      prefetch={false}
                      aria-label={tu('cuzLabel', { nr: b.nr, sure: b.von.sure, vers: b.von.vers })}
                      className={klassen(
                        STERN_LINK,
                        'bg-papier text-gruen-700 hover:bg-gold hover:text-tinte focus-visible:bg-gold focus-visible:text-tinte',
                      )}
                    >
                      <SternZiffer className="group-focus-visible:outline-3 group-focus-visible:outline-tinte">{b.nr}</SternZiffer>
                    </Link>
                  </li>
                ))}
              </Sternwand>
            </nav>
          </section>

          <section aria-labelledby="tajwid-titel" className="mx-auto max-w-(--container-inhalt) px-4 py-abschnitt md:px-8">
            <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
              <Abschnittskopf
                id="tajwid-titel"
                titel={tu('tajwidTitel')}
                text={tu('tajwidText')}
                ziel="/quran/tajwid"
                zielText={tu('tajwidLink')}
                className="content-start lg:grid-cols-1"
              />
              <ul className="grid grid-cols-2 gap-x-10 border-t-2 border-tinte">
                {TAJWID_FAMILIEN.map((f) => (
                  <li key={f} className="flex flex-col gap-1 border-b border-linie py-4 md:py-6">
                    {/* Der Name trägt Farbe und Linie seiner Familie, darunter heißt das Muster beim Namen */}
                    <span className={`tj tj-${f} self-start pb-3 font-display text-20 leading-tight font-bold sm:text-24 md:text-36`}>
                      {t(`familien.${f}`)}
                    </span>
                    <span className="text-16 text-tinte-2">{t(`muster.${f}`)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
          <NachOben text={tu('nachOben')} />
        </>
      )}
    </Seitenrahmen>
  );
}
