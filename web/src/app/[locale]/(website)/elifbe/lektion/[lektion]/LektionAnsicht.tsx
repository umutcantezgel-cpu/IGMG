import '@/app/gestaltung/schloss.css';
import { ArrowLeft, ArrowRight, ChevronDown } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import type { CSSProperties } from 'react';
import { Buchstabenschloss, type SchlossTexte } from '@/components/website/elifbe/Buchstabenschloss';
import { Buehne } from '@/components/website/elifbe/Buehne';
import { SCHRIFTLINIE } from '@/components/website/elifbe/lage';
import { Wachschalter } from '@/components/website/elifbe/Wachschalter';
import type { Ziel } from '@/components/website/navigation';
import { RichText } from '@/components/website/RichText';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { Text } from '@/components/website/Text';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { haraka, type HarakaSchluessel } from '@/lib/elifbe/alphabet';
import { buchstabenDer, LEKTIONEN, type Lektion } from '@/lib/elifbe/lektionen';
import { lektionsvorrat } from '@/lib/elifbe/lektionsvorrat';
import { RIEGEL } from '@/lib/elifbe/schloss';
import { schlossringe } from '@/lib/elifbe/schlossringe';
import { lesereihen, type SilbenArt, silbeFuer, silbentafel } from '@/lib/elifbe/silben';
import { ladeLektionstexte } from '@/server/queries/elifbe';

const MED: Record<string, HarakaSchluessel> = { 'med-fatha': 'fatha', 'med-kasra': 'kasra', 'med-damma': 'damma' };

const INNEN = 'mx-auto flex max-w-(--container-inhalt) flex-col gap-8 px-4 md:px-8';

const BLAETTERN =
  'flex min-h-24 druck items-center gap-5 px-2 py-4 text-tinte no-underline transition-colors duration-(--dauer-rueckmeldung) hover:bg-salbei hover:text-weiss md:px-6';

/**
 * Lektion: Erklärung nur nach Freigabe (sonst entfällt der Abschnitt), Silbentafel Buchstabe × Lesezeichen (aus Codepunkten,
 * von rechts nach links wie im Elifbe-Heft) und gemischte Lesereihen mit aufklappbarer Umschrift.
 */
export async function LektionAnsicht({ lektion }: { lektion: Lektion }) {
  const sprache = (await getLocale()) as Locale;
  const t = await getTranslations('elifbe');
  const texte = (await ladeLektionstexte())[lektion.nr];
  const titel = t(`lektionen.${lektion.schluessel}.titel`);
  const kurz = t(`lektionen.${lektion.schluessel}.kurz`);
  const buchstaben = buchstabenDer(lektion);
  const tafel = silbentafel(buchstaben, lektion.arten);
  const reihen = lesereihen(buchstaben, lektion.arten, lektion.nr);
  const beispiele = lektion.arten.flatMap((art) => silbeFuer('be', art) ?? []);
  const vorher = LEKTIONEN[lektion.nr - 2];
  const naechste = LEKTIONEN[lektion.nr];
  const sprachZiel: Ziel = { pathname: '/elifbe/lektion/[lektion]', params: { lektion: lektion.slug } };
  const spalte = (art: SilbenArt) =>
    art in MED ? `${haraka(MED[art]!).name[sprache]} + ${t('lektionen.med.titel')}` : haraka(art as HarakaSchluessel).name[sprache];
  const nameLang = sprache === 'tr' ? undefined : 'tr';

  // Lektionen mit mehreren Lesezeichen: erst das Schloss, die lange Tafel eingeklappt darunter
  const schloss = lektion.arten.length > 1 ? schlossringe(lektion, sprache) : null;
  const roh = (k: string) => t.raw(`lektion.schloss.${k}`) as string;
  const schlossTexte: SchlossTexte = {
    einstellen: roh('einstellen'),
    buchstabe: roh('buchstabe'),
    buchstabeZurueck: roh('buchstabeZurueck'),
    buchstabeVor: roh('buchstabeVor'),
    zeichen: roh('zeichen'),
    zeichenZurueck: roh('zeichenZurueck'),
    zeichenVor: roh('zeichenVor'),
    aufschliessen: roh('aufschliessen'),
    offen: roh('offen'),
    nurZeichen: roh('nurZeichen'),
    nurBuchstabe: roh('nurBuchstabe'),
    beides: roh('beides'),
    noch: Array.from({ length: RIEGEL + 1 }, (_, anzahl) => t('lektion.schloss.noch', { anzahl })),
    fertigTitel: roh('fertigTitel'),
    fertigText: roh('fertigText'),
    zuschliessen: roh('zuschliessen'),
  };
  const tabelle = (
    <table dir="rtl" className="w-full table-fixed border-collapse border-b-2 border-tinte font-text leading-normal">
      <caption className="sr-only">{t('lektion.tafel', { titel })}</caption>
      <colgroup>
        <col className="w-[24%] md:w-[20%]" />
      </colgroup>
      <thead>
        <tr className="border-b-2 border-tinte">
          <th scope="col" className="py-3 text-start align-bottom text-16 leading-tight font-bold">
            {t('lektion.spalteBuchstabe')}
          </th>
          {lektion.arten.map((a) => (
            <th key={a} scope="col" className="px-1 py-3 text-center align-bottom text-16 leading-tight font-bold md:text-20">
              <span dir="ltr">{spalte(a)}</span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {tafel.map(({ buchstabe, silben }) => (
          <tr key={buchstabe.slug} className="border-t border-linie first:border-t-0">
            <th scope="row" className="py-2 text-start font-display text-20 font-bold md:text-30">
              <span lang={nameLang}>{buchstabe.elifbe}</span>
            </th>
            {silben.map((s, i) =>
              s ? (
                <td key={s.schluessel} className="px-1 pb-3 text-center">
                  <span lang="ar" className="block pb-4 buchstabe-form text-gruen-950">
                    {s.text}
                  </span>
                  <span dir="ltr" className="block text-18 leading-tight font-bold text-tinte-2">
                    {s.umschrift[sprache]}
                  </span>
                </td>
              ) : (
                <td key={i} className="px-1 text-center text-tinte-3" aria-hidden>
                  ·
                </td>
              ),
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );

  return (
    <Seitenrahmen
      bereich="bildung"
      seite="elifbe"
      sprachZiel={sprachZiel}
      pfad={[{ label: t('pfadLernen'), ziel: '/lernen' }, { label: t('titel'), ziel: '/elifbe' }, { label: titel }]}
    >
      <Buehne
        kennung={t('lektion.kennung', { nr: lektion.nr, anzahl: LEKTIONEN.length })}
        titel={titel}
        text={t('lektion.untertitel', { kurz })}
        bild={
          // Die Silben der Lektion mit Be, riesig auf der Schriftlinie (von rechts nach links); die Tafel darunter nennt sie alle
          <p aria-hidden lang="ar" dir="rtl" className="@container relative isolate">
            <span
              className={`relative flex items-baseline justify-around ${beispiele.length > 1 ? 'text-[length:28cqw] leading-[1.9]' : 'text-[length:56cqw] leading-[1.45]'}`}
            >
              <span
                className="absolute inset-x-0 top-1/2 -z-10 border-t-4 border-dashed border-minze/70"
                style={{ translate: `0 ${SCHRIFTLINIE}` }}
              />
              {beispiele.map((x) => (
                <span key={x.schluessel}>{x.text}</span>
              ))}
            </span>
          </p>
        }
      />

      {/* „Worum es geht“ nur mit freigegebener Erklärung der Lehrkraft; sonst beginnt die Seite mit der Silbentafel */}
      {texte ? (
        <section aria-labelledby="erklaerung-titel" className={`${INNEN} pt-abschnitt-klein`}>
          <h2 id="erklaerung-titel" className="text-display-2">
            {t('lektion.erklaerungTitel')}
          </h2>
          <div className="flex max-w-einleitung flex-col gap-3">
            <Text feld={texte.ziel} sprache={sprache} als="p" className="text-20 leading-einleitung" />
            <RichText
              doc={texte.inhalt?.[sprache] ?? texte.inhalt?.de}
              lang={texte.inhalt?.[sprache] ? undefined : 'de'}
              sprache={sprache}
            />
          </div>
        </section>
      ) : null}

      {schloss ? (
        <>
          <section
            aria-labelledby="schloss-titel"
            style={{ '--schriftlinie': SCHRIFTLINIE } as CSSProperties}
            className={`schloss-abschnitt ${INNEN} pt-abschnitt-klein`}
          >
            <div className="flex max-w-einleitung flex-col gap-3">
              <h2 id="schloss-titel" className="text-display-2">
                {t('lektion.schloss.titel')}
              </h2>
              <p className="text-20 leading-einleitung text-pretty text-tinte-2">{t('lektion.schloss.text')}</p>
            </div>
            <Buchstabenschloss {...schloss} saat={lektion.nr} nameLang={nameLang} texte={schlossTexte} />
            <p className="max-w-einleitung text-16 text-tinte-2">{t('buchstabe.umschriftHinweis')}</p>
          </section>
          {/* Die ganze Tafel bleibt, eingeklappt; ohne Skript und auf Papier steht sie offen (schloss.css) */}
          <section aria-labelledby="tafel-titel" className={`${INNEN} pt-abschnitt-klein pb-abschnitt`}>
            <details className="schloss-tafel border-y-2 border-tinte">
              <summary className="flex min-h-20 cursor-pointer list-none items-center justify-between gap-4 py-3 hover:bg-gruen-100 [&::-webkit-details-marker]:hidden">
                <span className="flex flex-col gap-1">
                  <h2 id="tafel-titel" className="text-30 leading-tight font-bold md:text-36">
                    {t('lektion.tafelTitel')}
                  </h2>
                  <span className="schloss-zeigen text-18">{t('lektion.schloss.tafelZeigen')}</span>
                </span>
                <ChevronDown aria-hidden className="schloss-pfeil size-7 shrink-0" strokeWidth={2.25} />
              </summary>
              <p className="max-w-einleitung pb-3 text-20 leading-einleitung text-pretty text-tinte-2">{t('lektion.tafelText')}</p>
              {tabelle}
            </details>
          </section>
        </>
      ) : (
        <section aria-labelledby="tafel-titel" className={`${INNEN} pt-abschnitt-klein pb-abschnitt`}>
          <div className="flex max-w-einleitung flex-col gap-3">
            <h2 id="tafel-titel" className="text-display-2">
              {t('lektion.tafelTitel')}
            </h2>
            <p className="text-20 leading-einleitung text-pretty text-tinte-2">{t('lektion.tafelText')}</p>
          </div>
          <ul
            dir="rtl"
            aria-label={t('lektion.tafel', { titel })}
            className="grid grid-cols-5 gap-y-5 font-text leading-normal lg:grid-cols-10 lg:gap-y-8"
          >
            {tafel.flatMap(({ buchstabe, silben }) =>
              silben.map((s) =>
                s ? (
                  <li key={s.schluessel} dir="ltr" className="flex flex-col items-center text-center">
                    <span className="relative isolate block w-full text-48 leading-loose sm:buchstabe-form lg:buchstabe-gross lg:leading-loose">
                      <span
                        aria-hidden
                        className="absolute inset-x-0 top-1/2 -z-10 block h-0.5 bg-minze"
                        style={{ translate: `0 ${SCHRIFTLINIE}` }}
                      />
                      <span lang="ar" dir="rtl" className="block leading-[inherit]">
                        {s.text}
                      </span>
                    </span>
                    <span className="mt-3 font-display text-20 leading-tight font-bold md:text-24">{s.umschrift[sprache]}</span>
                    <span lang={nameLang} className="text-16 text-tinte-2">
                      {buchstabe.elifbe}
                    </span>
                  </li>
                ) : null,
              ),
            )}
          </ul>
        </section>
      )}

      {/* Lesereihen auf der grünen Tafel: hell auf dunkel, so groß wie an der Wand im Unterricht */}
      <section aria-labelledby="reihen-titel" className="bg-gruen-950 text-weiss">
        <div className={`${INNEN} py-abschnitt`}>
          <div className="flex max-w-einleitung flex-col gap-3">
            <h2 id="reihen-titel" className="text-display-1">
              {t('lektion.reihenTitel')}
            </h2>
            <p className="text-20 leading-einleitung text-pretty">{t('lektion.reihenText')}</p>
            <Wachschalter text={t('lektion.wach')} />
          </div>
          <ol className="flex flex-col">
            {reihen.map((reihe, i) => (
              <li key={i} className="flex flex-col gap-1 border-t border-weiss/30 py-3 md:flex-row md:items-center md:gap-8">
                <span className="shrink-0 text-16 font-bold text-gold md:w-24">{t('lektion.reihe', { nr: i + 1 })}</span>
                <p
                  lang="ar"
                  dir="rtl"
                  className="flex flex-1 flex-wrap gap-x-5 text-48 leading-loose md:grid md:grid-cols-6 md:buchstabe-gross"
                >
                  {reihe.map((s) => (
                    <span key={s.schluessel}>{s.text}</span>
                  ))}
                </p>
              </li>
            ))}
          </ol>
          <details className="group border-y-2 border-gold">
            <summary className="flex min-h-14 cursor-pointer items-center text-20 font-bold text-gold outline-gold">
              {t('lektion.umschriftZeigen')}
            </summary>
            <ol className="flex flex-col gap-3 pt-2 pb-6">
              {reihen.map((reihe, i) => (
                <li key={i} className="flex flex-wrap gap-x-3 text-20">
                  <span className="font-bold text-gold">{t('lektion.reihe', { nr: i + 1 })}:</span>
                  {/* Umschrift in Lesereihenfolge (rechts nach links = erste Silbe zuerst) */}
                  <span>{reihe.map((s) => s.umschrift[sprache]).join(' · ')}</span>
                </li>
              ))}
            </ol>
          </details>
          <Link
            // Geübt wird gleich, was hier stand
            href={
              lektionsvorrat(lektion, sprache).length ? { pathname: '/elifbe/ueben', hash: `lektion-${lektion.slug}` } : '/elifbe/ueben'
            }
            className="inline-flex min-h-14 druck items-center gap-3 self-start rounded-pill bg-gold px-7 text-20 font-bold text-tinte no-underline outline-weiss transition-colors duration-(--dauer-rueckmeldung) hover:bg-weiss hover:text-tinte"
          >
            {t('lektion.ueben')}
            <ArrowRight aria-hidden className="size-5" />
          </Link>
        </div>
      </section>

      <nav aria-label={t('titel')} className={`${INNEN} py-abschnitt`}>
        <div className={`grid border-y-2 border-tinte ${vorher && naechste ? 'sm:grid-cols-2' : ''}`}>
          {vorher ? (
            <Link
              href={{ pathname: '/elifbe/lektion/[lektion]', params: { lektion: vorher.slug } }}
              className={`${BLAETTERN} ${naechste ? 'max-sm:border-b max-sm:border-linie' : ''}`}
            >
              <ArrowLeft aria-hidden className="size-7 shrink-0" />
              <span className="flex flex-col gap-1">
                <span className="text-16">{t('lektion.zurueck')}</span>
                <span className="font-display text-24 leading-tight font-bold md:text-36">{t(`lektionen.${vorher.schluessel}.titel`)}</span>
              </span>
            </Link>
          ) : null}
          {naechste ? (
            <Link
              href={{ pathname: '/elifbe/lektion/[lektion]', params: { lektion: naechste.slug } }}
              className={`${BLAETTERN} ${vorher ? 'justify-end text-right sm:border-l-2 sm:border-tinte' : 'justify-between'}`}
            >
              <span className="flex flex-col gap-1">
                <span className="text-16">{t('lektion.weiter')}</span>
                <span className="font-display text-24 leading-tight font-bold md:text-36">
                  {t(`lektionen.${naechste.schluessel}.titel`)}
                </span>
              </span>
              <ArrowRight aria-hidden className="size-7 shrink-0" />
            </Link>
          ) : null}
        </div>
      </nav>
    </Seitenrahmen>
  );
}
