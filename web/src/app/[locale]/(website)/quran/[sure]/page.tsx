import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { morphStil } from '@/components/website/morph';
import { LeserRahmen } from '@/components/website/quran/LeserRahmen';
import { gelesenerAnteil } from '@/components/website/quran/Mushaf';
import { QuellenFuss } from '@/components/website/quran/Quellenzeile';
import { QuranWeiter } from '@/components/website/quran/QuranWeiter';
import { secdeVerse } from '@/components/website/quran/randrosen';
import { SurenKopf } from '@/components/website/quran/SurenKopf';
import { Versliste } from '@/components/website/quran/Versliste';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { PrayerTimesBarKompakt } from '@/components/website/PrayerTimesBarKompakt';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { ausgabeFuer } from '@/lib/quran/ausgaben';
import { satzLaenge, VOLLSATZ_GRENZE } from '@/lib/quran/satz';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { betriebsart } from '@/lib/umgebung';
import { surenFuer, surenName } from '@/lib/quran/surennamen';
import { ladeAusgaben, ladeCuzBereiche, ladeQuranStand, ladeSure } from '@/server/queries/quran';

export const ensureStatic = 'navigation';

/** Alle 114 Suren beim Bau; ohne Import ein Platzhalter „_“ (antwortet mit 404). */
export async function generateStaticParams() {
  const { suren } = await ladeQuranStand();
  return suren.length ? suren.map((s) => ({ sure: String(s.nr) })) : [{ sure: '_' }];
}

/** Nur die kanonische Schreibweise gilt: „2“ ja, „02“ nein. */
function nummer(roh: string): number {
  return /^[1-9]\d{0,2}$/.test(roh) ? Number(roh) : Number.NaN;
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; sure: string }> }): Promise<Metadata> {
  const nr = nummer((await params).sure);
  const sure = (await ladeQuranStand()).suren.find((s) => s.nr === nr);
  if (!sure) return {};
  const t = await getTranslations('quranSeite');
  return metadatenFuer({
    pfad: { pathname: '/quran/[sure]', params: { sure: String(nr) } },
    titel: t('titelSure', { name: surenName(nr, sure.umschrift, await getLocale()), nr }),
    beschreibung: t('untertitel'),
  });
}

/**
 * Surenseite /quran/[sure] (O-Q01). Abweichung von MUSTER 1 (Z-08, N1): `params` ohne umschließendes `<Suspense>`. Alle
 * 114 Suren sind vorgerendert (generateStaticParams, `ensureStatic = 'navigation'`), andere Werte enden in notFound().
 * In einem Suspense-Rahmen lieferte React die ganze Seite ausgelagert (`<div hidden>` mit `$RC`) und deckte sie wegen
 * seiner Aufdeck-Drosselung erst 300 ms nach dem ersten Bild bzw. ab 2,3 s auf – im Labor LCP knapp über 2,5 s.
 */
export default async function QuranSurePage({ params }: { params: Promise<{ locale: string; sure: string }> }) {
  const nr = nummer((await params).sure);
  const sprache = (await getLocale()) as Locale;
  const t = await getTranslations('quranSeite');
  const { quelle, suren: alle } = await ladeQuranStand();
  const suren = surenFuer(alle, sprache);
  if (!quelle || !suren.some((s) => s.nr === nr)) notFound();
  // Übersetzung: freigegebene Ausgabe der Seitensprache; in Entwicklung/Vorschau auch ausstehende (mit Hinweis)
  const ausgaben = await ladeAusgaben(betriebsart(process.env) !== 'produktion');
  const ausgabe = ausgabeFuer(ausgaben, sprache);
  const [roh, bereiche] = await Promise.all([ladeSure(nr, ausgabe?.id ?? null), ladeCuzBereiche()]);
  if (!roh) notFound();
  const sure = { ...roh, umschrift: surenName(nr, roh.umschrift, sprache) };
  const index = suren.findIndex((s) => s.nr === nr);
  const vorher = suren[index - 1];
  const naechste = suren[index + 1];
  // Randrosen: wo in dieser Sure ein Cüz beginnt, und Secde, wo die Quelle sie im Text anzeigt
  const rosen = [
    ...bereiche
      .filter((b) => b.von.sure === nr)
      .map((b) => ({
        vers: b.von.vers,
        nr: b.nr,
        text: t('cuz.titel', { nr: b.nr }),
        ziel: pfadFuer({ pathname: '/quran/cuz/[nr]', params: { nr: String(b.nr) } }, sprache),
      })),
    ...secdeVerse(sure.verse).map((vers) => ({ vers, text: t('sure.secde') })),
  ];
  const mitBasmala = Boolean(sure.basmala) && nr !== 1 && nr !== 9;

  return (
    <Seitenrahmen
      bereich="islam"
      seite="quran"
      sprachZiel={{ pathname: '/quran/[sure]', params: { sure: String(nr) } }}
      pfad={[{ label: t('breadcrumb'), ziel: '/quran' }, { label: sure.umschrift }]}
      leiste={<PrayerTimesBarKompakt />}
      daumen={false}
      weiter={!naechste}
    >
      <div className="mushaf">
        <SurenKopf
          kennung={t('sureNr', { nr })}
          nr={nr}
          nameAr={sure.nameAr}
          titel={sure.umschrift}
          suren={suren}
          von={nr}
          sternStil={morphStil(`s-${nr}-bild`)}
          titelStil={morphStil(`s-${nr}-titel`, 'text')}
          nameStil={morphStil(`s-${nr}-name`)}
          angaben={
            <>
              {sure.ort ? <span aria-hidden>·</span> : null}
              {sure.ort ? <span>{t(`ort.${sure.ort}`)}</span> : null}
              <span aria-hidden>·</span>
              <span>{t('versAnzahl', { anzahl: sure.verseAnzahl })}</span>
            </>
          }
        />
        <LeserRahmen
          sure={nr}
          cuz={null}
          verse={sure.verse.length}
          ausgaben={ausgaben}
          ausgabe={ausgabe}
          gelesen={gelesenerAnteil(suren, nr)}
          ort={String(nr)}
        >
          <article aria-labelledby="sure-titel" className="buch-text">
            {mitBasmala ? (
              <p lang="ar" dir="rtl" className="basmala">
                {sure.basmala}
              </p>
            ) : null}
            <Versliste
              sure={nr}
              verse={sure.verse}
              voll={satzLaenge(sure.verse) <= VOLLSATZ_GRENZE}
              rosen={rosen}
              sprache={sprache}
              lang={ausgabe?.sprache ?? sprache}
              label={t('sure.verse')}
            />
          </article>
          <QuellenFuss ausgabe={ausgabe} quelle={quelle} />
        </LeserRahmen>
      </div>
      <QuranWeiter
        label={t('sure.blaettern')}
        vorher={
          vorher
            ? {
                ziel: { pathname: '/quran/[sure]', params: { sure: String(vorher.nr) } },
                text: t('sure.navVorher'),
                name: `${vorher.nr} · ${vorher.umschrift}`,
              }
            : null
        }
        naechste={
          naechste
            ? {
                ziel: { pathname: '/quran/[sure]', params: { sure: String(naechste.nr) } },
                text: `${t('sure.navNaechste')} · ${naechste.nr}`,
                name: naechste.umschrift,
                morph: `s-${naechste.nr}`,
                zeichenArt: 'name',
                zeichen: (
                  <span lang="ar" dir="rtl" className="font-kufi text-ziffer leading-tight font-semibold text-gold">
                    {naechste.nameAr}
                  </span>
                ),
              }
            : null
        }
      />
    </Seitenrahmen>
  );
}
