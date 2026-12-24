import '@/app/gestaltung/kandil.css';
import { ArrowRight, ChevronDown, Info, Printer } from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import type { CSSProperties } from 'react';
import { DruckBand } from '@/components/website/DruckBand';
import { Abschnittskopf } from '@/components/website/Abschnittskopf';
import { DruckKnopf } from '@/components/website/gebetszeiten/DruckKnopf';
import { Zeitglasur } from '@/components/website/gebetszeiten/MonatsTabelle';
import { datumMitJahr, wochentagKurz } from '@/components/website/gebetszeiten/zeiten';
import { Kandil } from '@/components/website/kalender/Kandil';
import { lochungFuer } from '@/components/website/kalender/kandilform';
import { SternMarke } from '@/components/website/kalender/Marken';
import { datumVon, LOCALE, tagTitel } from '@/components/website/kalender/MonatsKalender';
import { UmraImRamadan } from '@/components/website/hadsch-umra/UmraImRamadan';
import { Himmel } from '@/components/website/ornament/Himmel';
import { Lichterband } from '@/components/website/lichtschrift/Lichterband';
import { PageHeader } from '@/components/website/PageHeader';
import { FastenbogenLive } from '@/components/website/ramadan/FastenbogenLive';
import { RamadanBegleiter } from '@/components/website/ramadan/RamadanBegleiter';
import { KalenderVerweis } from '@/components/website/ramadankalender/KalenderVerweis';
import { Ramadanrosette } from '@/components/website/ramadan/Ramadanrosette';
import { Sofra } from '@/components/website/ramadan/Sofra';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { WissenErklaerung } from '@/components/website/wissen/WissenErklaerung';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { funktionAn } from '@/lib/funktionen';
import { hijriText } from '@/lib/gebetszeiten/hijri';
import { GEBETE } from '@/lib/gebetszeiten/typen';
import { datumLang, datumOhneWochentag } from '@/lib/i18n/format';
import { monateVonBis, ramadanUm, tageVonBis } from '@/lib/kalender/ramadan';
import { tagPlus } from '@/lib/kalender/raster';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { cn } from '@/lib/utils';
import { heuteBerlin } from '@/lib/zeit/heute';
import { ladeGebetszeitenMonat } from '@/server/queries/gebetszeiten';
import { ladeBesondereTage } from '@/server/queries/kalender';

export const ensureStatic = 'navigation';

/** Nachtblau zwischen Morgen und Abend: Farbe der Fliesenkante, aus der beide Hälften des Fastenbogens herauswachsen */
const NACHTKANTE = 'var(--color-gruen-950)';
const MUSTER = 'top-auto h-24 md:h-36 [&_.buehne-lichtkegel]:mask-none [&_.buehne-lichtkegel]:opacity-60 [&_.buehne-schein]:hidden';
/** Spaltennamen stehen am Telefon senkrecht, damit alle Spalten ins Bild passen. */
const SENKRECHT = 'inline-block max-md:rotate-180 max-md:leading-none max-md:[writing-mode:vertical-rl]';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('seo.ramadan');
  return metadatenFuer({ pfad: '/ramadan', titel: t('titel'), beschreibung: t('beschreibung') });
}

/**
 * Zum Weiterlesen, in beiden Zweigen: Zakat trägt den längsten Text und steht vorn, Begleitheft und Umra daneben; ohne
 * Wissensthema teilen sich beide die Breite.
 */
function Begleitung({ sprache, className }: { sprache: Locale; className?: string }) {
  return (
    <div className={cn('bg-sand print:hidden', className)}>
      <div className="mx-auto grid max-w-(--container-inhalt) items-start gap-x-16 gap-y-12 px-4 py-abschnitt md:px-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <WissenErklaerung slug="zakat-fitra-qurban" className="md:[&_h2]:text-display-2" />
        <div className="group/paar haus-wisch-rahmen min-w-0 lg:only:col-span-full">
          <div className="haus-wisch grid gap-12 lg:group-only/paar:grid-cols-2 max-md:[&>*]:border-0 max-md:[&>*]:bg-weiss max-md:[&>*]:px-5 max-md:[&>*]:pb-3 max-md:[&>*>a]:mt-auto">
            <RamadanBegleiter sprache={sprache} />
            <UmraImRamadan />
          </div>
          <span aria-hidden className="wisch-schnur" />
        </div>
      </div>
    </div>
  );
}

/**
 * Ramadan (AUFTRAG 3.10, B-20): Imsakiye aller Ramadan-Tage aus den Gebetszeiten (Import, sonst Berechnung – wie
 * /gebetszeiten), druckbar mit hervorgehobenem Imsak und Iftar; Fastenbogen; Kadir-Nacht und Bayram aus den
 * besonderen Tagen; zu Teravih, Fitre und gemeinsamem Iftar je ein neutraler Satz (die Gemeinde gibt Zeit, Betrag und
 * Termine vor dem Ramadan bekannt – keine Platzhalter „[…]“, keine erfundenen Angaben). Außerhalb des Ramadan ein Hinweis ohne Countdown
 * („beginnt voraussichtlich am …“) und – mit Schalter `ramadan_vorschau` – die Imsakiye als Vorschau. In beiden Zweigen der
 * Ramadan-Begleiter der IGMG und die Erklärung zu Zakat, Fitra und Kurban (Plan Marktstart P7).
 * Aufbau (ADR 0055): der Monat als Rosette aus 30 Fliesen, Imsak und Iftar als Paar aus Morgen und Abend, die Imsakiye als
 * Rolle mit stehendem Kopf, dann als Bruch die Nächte als Messinglampen auf Tiefgrün (`Kandil`), hell die Hinweise der Gemeinde neben der gedeckten
 * Iftar-Tafel (`Sofra`). Ohne Vorschau steht der Satz zur Imsakiye im Kopf, die Lampen schließen direkt an (Welle 21, B6).
 */
export default async function RamadanSeite() {
  const sprache = (await getLocale()) as Locale;
  const locale = LOCALE[sprache];
  const [t, tk, tl, tkal, tg, heute, vorschauAn] = await Promise.all([
    getTranslations('ramadan'),
    getTranslations('kopf'),
    getTranslations('leiste'),
    getTranslations('kalender'),
    getTranslations('gebetszeiten'),
    heuteBerlin(),
    funktionAn('ramadan_vorschau'),
  ]);
  const zeitraum = ramadanUm(heute.datum);
  const jahr = zeitraum ? zeitraum.von.slice(0, 4) : String(heute.jahr);
  const titel = t('titel', { jahr });
  const pfad = [{ label: tk('islam') }, { label: t('titelOhneJahr') }];
  if (!zeitraum) {
    return (
      <Seitenrahmen bereich="islam" seite="ramadan" sprachZiel="/ramadan" pfad={pfad}>
        <PageHeader wand="islam" kennung={t('kennung')} titel={t('titelOhneJahr')} untertitel={t('untertitel')} />
        <Begleitung sprache={sprache} className="mt-abschnitt-klein" />
      </Seitenrahmen>
    );
  }
  const laeuft = zeitraum.laeuft;
  const zeigeTabelle = laeuft || vorschauAn;
  const [monate, besondere] = await Promise.all([
    zeigeTabelle ? Promise.all(monateVonBis(zeitraum.von, zeitraum.bis).map((m) => ladeGebetszeitenMonat(m))) : Promise.resolve([]),
    ladeBesondereTage(tagPlus(zeitraum.von, -45), tagPlus(zeitraum.bis, 75)),
  ]);
  const tage = monate.flatMap((m) => m.tage).filter((d) => d.datum >= zeitraum.von && d.datum <= zeitraum.bis);
  const mitTabelle = zeigeTabelle && tage.length > 0;
  const berechnet = monate.some((m) => m.quelle !== 'import' && !m.bestaetigt);
  const kadir = besondere.find(
    (b) => b.schluessel === 'kadir' || (b.art === 'kandil' && b.datum >= zeitraum.von && b.datum <= zeitraum.bis),
  );
  const tagNr = laeuft ? tage.findIndex((d) => d.datum === heute.datum) + 1 : 0;
  const tv = (k: string) => tkal(k);
  // Tage des Monats aus dem Kalender (29 oder 30), auch wenn die Zeiten noch nicht gezeigt werden
  const anzahl = tageVonBis(zeitraum.von, zeitraum.bis).length;
  const kadirNr = kadir ? tageVonBis(zeitraum.von, zeitraum.bis).indexOf(kadir.datum) + 1 : 0;
  const naechte = besondere.filter((b) => b.datum >= tagPlus(zeitraum.von, -30) && b.datum <= tagPlus(zeitraum.bis, 3));
  const naechsteNacht = naechte.find((b) => b.datum >= heute.datum);
  const kurz = (datum: string) =>
    new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'numeric', timeZone: 'UTC' }).format(datumVon(datum));
  const monatKurz = (datum: string) =>
    new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' }).format(datumVon(datum)).replace('.', '');
  // Telefon: zehn Tage der Imsakiye (im Ramadan das laufende Drittel), die übrigen öffnet „Alle … Tage“
  const drittel = Math.min(2, Math.floor(Math.max(0, tagNr - 1) / 10));
  const bogenTage = laeuft ? tage : tage.slice(0, 1);
  const bogenTexte = {
    titel: laeuft ? t('bogen.titel') : t('bogen.titelVorschau'),
    beschreibung: t('bogen.beschreibung'),
    imsak: t('bogen.imsak'),
    iftar: t('bogen.iftar'),
    vorImsak: t.raw('bogen.vorImsak') as string,
    fastet: t.raw('bogen.fastet') as string,
    nachIftar: t.raw('bogen.nachIftar') as string,
    label: t.raw('bogen.label') as string,
    datum: Object.fromEntries(bogenTage.map((d) => [d.datum, datumMitJahr(d.datum, sprache)])),
  };

  return (
    <Seitenrahmen bereich="islam" seite="ramadan" sprachZiel="/ramadan" pfad={pfad}>
      {/* Am Telefon steht der Text auf dem reinen Verlauf, die Fliesenwand beginnt erst hinter der Rosette */}
      <div className="max-lg:[&_.himmel-raster]:top-auto max-lg:[&_.himmel-raster]:h-[27rem] max-lg:[&_.himmel-raster]:mask-t-from-50% md:max-lg:[&_.himmel-raster]:h-[38rem]">
        <PageHeader
          wand="islam"
          kennung={t('kennung')}
          titel={titel}
          untertitel={t('untertitel')}
          kante={NACHTKANTE}
          kinder={
            <section aria-labelledby="ramadan-stand" className="mt-2 flex flex-col gap-2 border-t-2 border-licht-text pt-5">
              <h2 id="ramadan-stand" className="text-24 leading-tight font-bold text-balance md:text-30">
                {laeuft && tagNr > 0
                  ? t('laeuft', { tag: tagNr })
                  : t('beginntVoraussichtlich', { jahr, datum: datumOhneWochentag(datumVon(zeitraum.von), sprache) })}
              </h2>
              {laeuft ? null : (
                <p className="text-18 md:text-20">
                  {t('endetVoraussichtlich', { datum: datumOhneWochentag(datumVon(zeitraum.bis), sprache) })}
                </p>
              )}
              <p className="inline-flex items-start gap-2 text-18 font-bold">
                <Info aria-hidden className="mt-1 size-5 shrink-0" />
                {t('vorlaeufig')}
              </p>
              {mitTabelle ? null : <p className="max-w-text text-18 md:text-20">{t('keineVorschau')}</p>}
            </section>
          }
          bild={<Ramadanrosette tage={anzahl} heute={tagNr} kadir={kadirNr} className="mx-auto h-auto w-full max-w-[34rem]" />}
        />
      </div>

      {bogenTage.length ? (
        <FastenbogenLive
          gross
          tage={bogenTage.map((d) => ({ datum: d.datum, imsak: d.imsak, aksam: d.aksam }))}
          referenz={laeuft ? heute.datum : bogenTage[0].datum}
          vorschau={!laeuft}
          texte={bogenTexte}
          kante={NACHTKANTE}
          stand={
            berechnet ? (
              <p className="inline-flex items-center gap-2 text-18 font-bold">
                <Info aria-hidden className="size-5 shrink-0" />
                {tg('berechnetVorlaeufig')}
              </p>
            ) : null
          }
          muster={{
            imsak: <Himmel id="ramadan-imsak" reihen={[6, 7, 8]} kante="var(--color-papier)" className={MUSTER} />,
            aksam: <Himmel id="ramadan-aksam" reihen={[6, 7, 8]} kante="var(--color-papier)" className={MUSTER} />,
          }}
          className="-mt-px print:hidden"
        />
      ) : null}

      {mitTabelle ? (
        <div className="mx-auto max-w-(--container-inhalt) px-4 py-abschnitt md:px-8 print:py-0">
          <section
            aria-labelledby="ramadan-imsakiye"
            className="druckblatt haus-mehr-raum grid grid-cols-1 items-start gap-x-14 gap-y-8 xl:grid-cols-[minmax(0,4fr)_minmax(0,9fr)]"
          >
            <DruckBand
              titel="Ramadan"
              jahr={jahr}
              zeile="IGMG Wetzlar"
              ton="zypresse"
              zierde={<Ramadanrosette tage={anzahl} heute={0} kadir={kadirNr} className="h-full w-auto" />}
            />
            <div className="flex min-w-0 flex-col gap-5 xl:haftet-8 print:gap-2">
              <div className="flex flex-col gap-2 print:hidden">
                <h2 id="ramadan-imsakiye" className="text-display-2 font-bold text-balance">
                  {t('imsakiye.titel', { jahr })}
                </h2>
                {laeuft ? null : <p className="font-display text-24 leading-tight font-bold text-gruen-700">{t('imsakiye.vorschau')}</p>}
              </div>
              <p className="text-20 leading-einleitung text-tinte-2 print:text-16 print:leading-tight">{t('imsakiye.untertitel')}</p>
              {berechnet ? (
                <p className="flex items-start gap-2 text-18 print:text-16 print:leading-tight">
                  <Info aria-hidden className="mt-1 size-5 shrink-0" />
                  {t('imsakiye.berechnetText')}
                </p>
              ) : null}
              <div>
                <DruckKnopf>
                  <Printer aria-hidden className="size-5" />
                  <span>{t('imsakiye.drucken')}</span>
                </DruckKnopf>
              </div>
            </div>
            {/* Unter 23 rem (starke Vergrößerung) rollt nur die Tabelle, nicht die Seite */}
            <div
              role="region"
              aria-label={t('imsakiye.tabelle', { jahr })}
              tabIndex={0}
              className="-mx-2 min-w-0 max-[23rem]:overflow-x-auto md:mx-0"
            >
              <table className="w-full border-collapse [print-color-adjust:exact] print:[&_:is(td,th,span)]:leading-none">
                <caption className="sr-only">{t('imsakiye.tabelle', { jahr })}</caption>
                <thead className="z-10 bg-papier max-[23rem]:sticky max-[23rem]:top-0 min-[23rem]:haftet-0 print:static">
                  <tr className="border-b-4 border-tinte text-left align-bottom text-16 md:text-18">
                    <th scope="col" className="py-3 pr-1 pl-2 md:px-2 lg:px-3">
                      <span className={SENKRECHT}>{t('imsakiye.tag')}</span>
                    </th>
                    <th scope="col" className="px-0.5 py-3 md:px-2 lg:px-3">
                      <span className={SENKRECHT}>{t('imsakiye.datum')}</span>
                    </th>
                    {GEBETE.map((g) => {
                      const name = g === 'imsak' ? t('imsakiye.imsak') : g === 'aksam' ? t('imsakiye.iftar') : tl(g);
                      return (
                        <th
                          key={g}
                          scope="col"
                          className={cn(
                            'relative px-0.5 pt-6 pb-3 text-end md:px-2 lg:px-3',
                            (g === 'imsak' || g === 'aksam') && 'text-gruen-700',
                          )}
                        >
                          <Zeitglasur gebet={g} />
                          <span className={SENKRECHT}>{name}</span>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {tage.map((d, i) => {
                    const istHeute = d.datum === heute.datum;
                    const istKadir = kadir?.datum === d.datum;
                    const wochentag = datumVon(d.datum).getUTCDay();
                    const zeit = 'px-0.5 py-2.5 text-end text-16 tabular-nums md:px-2 lg:px-3 md:py-3 md:text-20 print:py-1 print:text-16';
                    // Auf dem Gold der Kadir-Nacht reicht der Kontrast nur für Tinte
                    const betont = cn(zeit, 'font-bold', !istHeute && cn('bg-zypresse/10', istKadir ? 'text-tinte' : 'text-gruen-700'));
                    return (
                      <tr
                        key={d.datum}
                        data-weiter={Math.min(2, Math.floor(i / 10)) === drittel ? undefined : ''}
                        aria-current={istHeute ? 'date' : undefined}
                        className={cn(
                          wochentag === 0 ? 'border-b-2 border-tinte' : 'border-b border-linie',
                          istKadir && !istHeute && 'bg-gold/35',
                          istHeute && 'bg-zypresse font-bold text-weiss',
                        )}
                      >
                        <th
                          scope="row"
                          className="py-2.5 pr-1 pl-2 text-end zeit text-18 leading-none md:px-2 md:text-24 lg:px-3 print:py-1 print:text-18"
                        >
                          {i + 1}
                        </th>
                        <td className="px-0.5 py-2.5 text-16 md:px-2 md:text-18 lg:px-3 print:py-1 print:text-16">
                          <span className="flex flex-wrap items-center gap-x-3">
                            <time dateTime={d.datum} className="whitespace-nowrap">
                              <span className={cn('max-md:sr-only md:inline-block md:min-w-7', wochentag === 5 && 'font-bold')}>
                                {wochentagKurz(d.datum, sprache)}
                              </span>{' '}
                              <span className="max-md:hidden">{datumOhneWochentag(datumVon(d.datum), sprache)}</span>
                              <span className="md:hidden">{kurz(d.datum)}</span>
                            </time>
                            {istHeute ? <span className="max-md:sr-only">{t('imsakiye.heute')}</span> : null}
                            {istKadir ? (
                              <span className="inline-flex items-center gap-1.5 text-16 font-bold max-md:basis-full max-md:whitespace-nowrap">
                                <SternMarke vorlaeufig={kadir.vorlaeufig} className="size-5" />
                                <span className="max-md:sr-only">{t('imsakiye.kadir')}</span>
                              </span>
                            ) : null}
                          </span>
                        </td>
                        <td className={betont}>{d.imsak}</td>
                        <td className={zeit}>{d.gunes}</td>
                        <td className={zeit}>{d.ogle}</td>
                        <td className={zeit}>{d.ikindi}</td>
                        <td className={betont}>{d.aksam}</td>
                        <td className={zeit}>{d.yatsi}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <details className="haus-mehr mx-2 mt-5">
                <summary className="rounded-pill bg-gruen-950 px-7 text-20 font-bold text-weiss hover:bg-gruen-800">
                  {t('imsakiye.alleTage', { anzahl: tage.length })}
                  <ChevronDown aria-hidden className="size-5" />
                </summary>
              </details>
            </div>
          </section>
        </div>
      ) : null}

      {/* Bruch nach der langen Tabelle: Jede Nacht ist eine Lampe aus gelochtem Messing, ganz hell brennt die nächste; Gold bleibt der Kadir-Nacht wie in der Rosette */}
      <section aria-labelledby="ramadan-naechte" className="isolate overflow-clip bg-gruen-950 text-weiss print:hidden">
        <div className="haus-wisch-rahmen mx-auto flex max-w-(--container-inhalt) flex-col gap-8 px-4 py-abschnitt md:gap-12 md:px-8">
          <Abschnittskopf id="ramadan-naechte" titel={t('naechte.titel')} ziel="/kalender" zielText={t('kalenderLink')} ton="dunkel" />
          {/* Telefon: eine Lampe je Karte zum Wischen; ohne Links darin, darum selbst mit der Tastatur erreichbar */}
          <ul tabIndex={0} aria-labelledby="ramadan-naechte" className="haus-wisch kandil-reihe kandil-lauf outline-weiss">
            {naechte.map((b, i) => (
              <li
                key={b.id}
                data-naechste={b === naechsteNacht ? '' : undefined}
                className="kandil-tag"
                style={{ '--nr': i } as CSSProperties}
              >
                <Kandil kennung={b.id} lochung={lochungFuer(b)} />
                <div className="kandil-text flex min-w-0 flex-col items-center gap-2 px-3 text-center">
                  <time
                    dateTime={b.datum}
                    className={cn('flex items-baseline gap-2.5 zeit text-24 leading-none lg:text-30', b.id === kadir?.id && 'text-gold')}
                  >
                    <span className="text-ziffer font-bold">{Number(b.datum.slice(8))}</span>
                    <span>{monatKurz(b.datum)}</span>
                    <span className="sr-only">{b.datum.slice(0, 4)}</span>
                  </time>
                  <h3 className="mt-1 text-24 leading-tight font-bold text-balance md:text-30">{tagTitel(b, sprache, tv)}</h3>
                  <p className="text-18 text-balance text-gruen-100">
                    {datumLang(datumVon(b.datum), sprache)}
                    <span className="block">{hijriText(b.datum, locale)}</span>
                    {b.art === 'kandil' ? <span className="block">{t('naechte.nacht')}</span> : null}
                  </p>
                  {/* „Vorläufig“ steht einmal im Kopf; ein Zeichen tragen nur bestätigte Tage (wie im Kalender) */}
                  {b.vorlaeufig ? (
                    <p className="sr-only">{tkal('vorlaeufig')}</p>
                  ) : (
                    <p className="inline-flex items-center gap-2 text-16 font-bold">
                      <SternMarke vorlaeufig={false} className="size-5 text-gold" />
                      {tkal('bestaetigt')}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
          <span aria-hidden className="wisch-schnur -mt-4 [--perle:var(--color-gold)] [--schnur:var(--color-gruen-700)]" />
        </div>
      </section>

      <KalenderVerweis />

      {/* Die Tafel für alle, auf hellem Grund als Pause zwischen den Nächten und der Lichtschrift: links die Hinweise der Gemeinde,
          rechts der gedeckte Tisch, breiter als der Satzspiegel */}
      <section aria-labelledby="ramadan-gemeinde" className="overflow-clip bg-gruen-100 text-tinte print:hidden">
        <div className="mx-auto grid max-w-(--container-inhalt) grid-cols-1 items-center gap-x-14 gap-y-8 px-4 py-abschnitt md:grid-cols-2 md:gap-x-10 md:px-8 lg:gap-x-14">
          <Sofra className="-mt-28 h-auto w-[118%] max-w-none -translate-x-[7.5%] max-md:-mt-52 max-md:mb-2 max-md:w-[150%] max-md:-translate-x-[7%] md:order-2 md:-my-32 md:w-[172%] md:translate-x-0 lg:w-[128%]" />
          <div className="flex flex-col gap-8">
            <h2 id="ramadan-gemeinde" className="text-display-1 font-bold text-balance md:max-lg:text-display-2">
              {t('gemeinde.titel')}
            </h2>
            <dl className="border-b-2 border-gruen-700">
              {(['teravih', 'fitre', 'iftar'] as const).map((k) => (
                <div key={k} className="flex flex-col gap-1 border-t-2 border-gruen-700 py-5 md:py-6">
                  <dt className="font-display text-30 leading-tight font-bold">{t(`gemeinde.${k}Titel`)}</dt>
                  <dd className="text-18 text-pretty md:text-20">{t(`gemeinde.${k}`)}</dd>
                </div>
              ))}
            </dl>
            <Link
              href="/spenden"
              className="inline-flex min-h-14 druck items-center gap-3 self-start rounded-pill bg-gruen-950 px-7 text-20 font-bold text-weiss no-underline transition-colors duration-(--dauer-rueckmeldung) hover:bg-gruen-800 hover:text-weiss max-md:justify-center max-md:self-stretch max-md:px-5 max-md:text-18"
            >
              {t('gemeinde.spendenLink')}
              <ArrowRight aria-hidden className="size-5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Raster als Rahmen: Der Abstand über den Lichtern bleibt im Band, sonst stünde ein heller Streifen darüber */}
      <div className="grid">
        <Lichterband kante="var(--color-sand)" />
      </div>

      <Begleitung sprache={sprache} />
    </Seitenrahmen>
  );
}
