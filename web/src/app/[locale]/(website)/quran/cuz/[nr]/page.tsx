import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { CuzRose } from '@/components/website/quran/CuzRose';
import { LeserRahmen } from '@/components/website/quran/LeserRahmen';
import { morphStil } from '@/components/website/morph';
import { gelesenerAnteil } from '@/components/website/quran/Mushaf';
import { QuellenFuss } from '@/components/website/quran/Quellenzeile';
import { QuranWeiter } from '@/components/website/quran/QuranWeiter';
import { secdeVerse } from '@/components/website/quran/randrosen';
import { SternNummer } from '@/components/website/quran/Sternwand';
import { SurenKopf } from '@/components/website/quran/SurenKopf';
import { Versliste } from '@/components/website/quran/Versliste';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { PrayerTimesBarKompakt } from '@/components/website/PrayerTimesBarKompakt';
import { Link } from '@/i18n/link';
import { ausgabeFuer } from '@/lib/quran/ausgaben';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { betriebsart } from '@/lib/umgebung';
import { surenFuer, surenName } from '@/lib/quran/surennamen';
import { ladeAusgaben, ladeCuz, ladeCuzBereiche, ladeQuranStand } from '@/server/queries/quran';

export const ensureStatic = 'navigation';

/** Alle 30 Cüz beim Bau; ohne Import ein Platzhalter „_“ (antwortet mit 404). */
export async function generateStaticParams() {
  const bereiche = await ladeCuzBereiche();
  return bereiche.length ? bereiche.map((b) => ({ nr: String(b.nr) })) : [{ nr: '_' }];
}

function nummer(roh: string): number {
  return /^[1-9]\d?$/.test(roh) ? Number(roh) : Number.NaN;
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; nr: string }> }): Promise<Metadata> {
  const nr = nummer((await params).nr);
  if (!(await ladeCuzBereiche()).some((b) => b.nr === nr)) return {};
  const t = await getTranslations('quranSeite');
  return metadatenFuer({
    pfad: { pathname: '/quran/cuz/[nr]', params: { nr: String(nr) } },
    titel: t('titelCuz', { nr }),
    beschreibung: t('untertitel'),
  });
}

/**
 * Cüz /quran/cuz/[nr] (O-Q01): die Verse eines Cüz über Surengrenzen hinweg im selben Leser. Wie die Surenseite ohne
 * umschließendes `<Suspense>` (Abweichung von MUSTER 1, Begründung dort): alle 30 Cüz sind vorgerendert.
 */
export default async function QuranCuzPage({ params }: { params: Promise<{ locale: string; nr: string }> }) {
  const nr = nummer((await params).nr);
  const sprache = await getLocale();
  const t = await getTranslations('quranSeite');
  const [{ quelle, suren: alle }, bereiche] = await Promise.all([ladeQuranStand(), ladeCuzBereiche()]);
  const suren = surenFuer(alle, sprache);
  const bereich = bereiche.find((b) => b.nr === nr);
  if (!quelle || !bereich) notFound();
  const ausgaben = await ladeAusgaben(betriebsart(process.env) !== 'produktion');
  const ausgabe = ausgabeFuer(ausgaben, sprache);
  const cuz = await ladeCuz(nr, ausgabe?.id ?? null);
  if (!cuz) notFound();
  const ziel = (n: number) => ({ pathname: '/quran/cuz/[nr]', params: { nr: String(n) } }) as const;

  return (
    <Seitenrahmen
      bereich="islam"
      seite="quran"
      sprachZiel={ziel(nr)}
      pfad={[{ label: t('breadcrumb'), ziel: '/quran' }, { label: t('cuz.titel', { nr }) }]}
      leiste={<PrayerTimesBarKompakt />}
      daumen={false}
      weiter={nr >= bereiche.length}
    >
      <div className="mushaf">
        <SurenKopf
          kennung={t('cuz.kennung', { nr })}
          nr={nr}
          bild={<CuzRose nr={nr} />}
          titel={t('cuz.titel', { nr })}
          sternStil={morphStil(`c-${nr}-bild`)}
          titelStil={morphStil(`c-${nr}-titel`, 'text')}
          suren={suren}
          von={bereich.von.sure}
          bis={bereich.bis.sure}
          angaben={
            <span className="basis-full">
              {t('cuz.bereich', {
                vonSure: bereich.von.sure,
                vonVers: bereich.von.vers,
                bisSure: bereich.bis.sure,
                bisVers: bereich.bis.vers,
              })}
            </span>
          }
        />
        <LeserRahmen
          sure={null}
          cuz={nr}
          verse={cuz.abschnitte.reduce((n, a) => n + a.verse.length, 0)}
          ersterVers={bereich.von.vers}
          ausgaben={ausgaben}
          ausgabe={ausgabe}
          gelesen={gelesenerAnteil(suren, bereich.von.sure, bereich.von.vers)}
          ort={String(nr)}
        >
          {cuz.abschnitte.map(({ sure: roh, verse }) => {
            const sure = { ...roh, umschrift: surenName(roh.nr, roh.umschrift, sprache) };
            const ganz = verse[0]?.nr === 1;
            return (
              <section key={sure.nr} aria-labelledby={`abschnitt-${sure.nr}`} className="buch-text">
                {/* Surenkopf wie im Mushaf: ein Band über beide Seiten, rechts der arabische Name, links Umschrift und Angaben */}
                <header className="buch-surenkopf">
                  <div className="buch-kartusche">
                    <SternNummer nr={sure.nr} className="size-14! bg-gold text-20! text-tinte" />
                    <div className="flex min-w-0 flex-1 flex-col">
                      <h2 id={`abschnitt-${sure.nr}`} className="text-24 leading-tight font-bold md:text-30">
                        {sure.umschrift}
                      </h2>
                      <p className="text-16 md:text-18">
                        {sure.ort ? `${t(`ort.${sure.ort}`)} · ` : ''}
                        {ganz ? t('versAnzahl', { anzahl: sure.verseAnzahl }) : t('cuz.ab', { vers: verse[0]?.nr ?? 1 })}
                      </p>
                    </div>
                  </div>
                  <div className="buch-kartusche">
                    <p lang="ar" dir="rtl" className="font-kufi text-30 leading-tight font-semibold text-gold md:text-48 md:leading-tight">
                      {sure.nameAr}
                    </p>
                  </div>
                </header>
                {ganz && sure.basmala && sure.nr !== 1 && sure.nr !== 9 ? (
                  <p lang="ar" dir="rtl" className="basmala">
                    {sure.basmala}
                  </p>
                ) : null}
                <Versliste
                  sure={sure.nr}
                  verse={verse}
                  mitSure
                  rosen={secdeVerse(verse).map((vers) => ({ vers, text: t('sure.secde') }))}
                  sprache={sprache}
                  lang={ausgabe?.sprache ?? sprache}
                  titelId={`abschnitt-${sure.nr}`}
                />
                <Link
                  href={{ pathname: '/quran/[sure]', params: { sure: String(sure.nr) } }}
                  prefetch={false}
                  aria-label={`${t('cuz.ganzeSure')}: ${sure.umschrift}`}
                  className="buch-weg inline-flex min-h-12 items-center justify-self-start text-18 font-bold text-gruen-700 underline decoration-minze decoration-2 underline-offset-6 hover:text-gruen-700"
                >
                  {t('cuz.ganzeSure')}
                </Link>
              </section>
            );
          })}
          <QuellenFuss ausgabe={ausgabe} quelle={quelle} />
        </LeserRahmen>
      </div>
      <QuranWeiter
        label={t('cuz.blaettern')}
        vorher={nr > 1 ? { ziel: ziel(nr - 1), text: t('cuz.navVorher'), name: t('cuz.titel', { nr: nr - 1 }) } : null}
        naechste={
          nr < bereiche.length
            ? {
                ziel: ziel(nr + 1),
                text: t('cuz.navNaechste'),
                name: t('cuz.titel', { nr: nr + 1 }),
                morph: `c-${nr + 1}`,
                zeichen: <SternNummer nr={nr + 1} className="bg-gold text-tinte md:size-56! md:text-anzeige-96" />,
              }
            : null
        }
      />
    </Seitenrahmen>
  );
}
