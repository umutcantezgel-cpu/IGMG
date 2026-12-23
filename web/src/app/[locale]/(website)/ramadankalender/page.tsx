import '@/app/gestaltung/fenster.css';
import { ArrowRight, Printer } from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import type { CSSProperties } from 'react';
import { DruckKnopf } from '@/components/website/gebetszeiten/DruckKnopf';
import { datumVon, LOCALE } from '@/components/website/kalender/MonatsKalender';
import { Gitter } from '@/components/website/ornament/Gitter';
import { PageHeader } from '@/components/website/PageHeader';
import { Bild } from '@/components/website/ramadankalender/Bild';
import { LadenMuster } from '@/components/website/ramadankalender/FensterForm';
import { Fensterwand, type Fenster } from '@/components/website/ramadankalender/Fensterwand';
import { Sternenblatt } from '@/components/website/ramadankalender/Sternenblatt';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { Bord } from '@/components/website/weiter/Bord';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { buchstabeFuer } from '@/lib/elifbe/alphabet';
import { entscheide } from '@/lib/funktionen';
import { mondAmAbend } from '@/lib/kalender/mond';
import { ramadanUm, tageVonBis } from '@/lib/kalender/ramadan';
import { arabisch, fensterTage, type Tag, type Wort } from '@/lib/ramadankalender/tage';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { heuteBerlin } from '@/lib/zeit/heute';
import { ladeBesondereTage } from '@/server/queries/kalender';

export const ensureStatic = 'navigation';

const KNOPF =
  'mt-2 inline-flex min-h-14 druck items-center gap-2 rounded-pill bg-tinte px-6 text-20 font-bold text-weiss no-underline transition-colors duration-(--dauer-rueckmeldung) hover:bg-gruen-700 hover:text-weiss';

/** Die Wortkarte nennt jedes Wort in drei Sprachen; Arabisch aus dem Wortschatz der Lern-App */
const WORTKARTE: Record<Wort, { de: string; tr: string; en: string }> = {
  fenster: { de: 'Fenster', tr: 'pencere', en: 'window' },
  datteln: { de: 'Datteln', tr: 'hurma', en: 'dates' },
  suppe: { de: 'Suppe', tr: 'çorba', en: 'soup' },
  brot: { de: 'Brot', tr: 'ekmek', en: 'bread' },
  laterne: { de: 'Laterne', tr: 'fener', en: 'lantern' },
  stern: { de: 'Stern', tr: 'yıldız', en: 'star' },
};

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('ramadankalender');
  return metadatenFuer({ pfad: '/ramadankalender', titel: t('titel'), beschreibung: t('metaBeschreibung') });
}

function Wortkarte({ wort, sprache, namen }: { wort: Wort; sprache: Locale; namen: Record<'de' | 'tr' | 'en' | 'ar', string> }) {
  const sprachen = sprache === 'en' ? (['en', 'tr', 'ar'] as const) : (['de', 'tr', 'ar'] as const);
  return (
    <dl className="grid w-full border-b-2 border-tinte">
      {sprachen.map((s) => (
        <div key={s} className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-x-4 border-t-2 border-tinte py-2">
          <dt className="text-16">{namen[s]}</dt>
          <dd
            lang={s}
            dir={s === 'ar' ? 'rtl' : undefined}
            className={s === 'ar' ? 'text-end font-arabic text-36 leading-tight' : 'font-display text-30 leading-tight font-bold'}
          >
            {s === 'ar' ? arabisch(wort) : WORTKARTE[wort][s]}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * Ramadankalender für Kinder (ADR 0055): eine Hauswand bei Nacht mit einem Fenster je Fastentag. Beginn, Länge und Kadir-Nacht
 * kommen aus dem Kalender der Gemeinde (berechnet, bis der Imam bestätigt). Dazu ein Blatt zum Ausmalen; gedruckt wird nur
 * dieses Blatt. Keine Anmeldung, nichts verlässt das Gerät.
 */
export default async function Ramadankalender() {
  const sprache = (await getLocale()) as Locale;
  const [t, tk, tr, heute] = await Promise.all([
    getTranslations('ramadankalender'),
    getTranslations('kopf'),
    getTranslations('ramadan'),
    heuteBerlin(),
  ]);
  const zeitraum = ramadanUm(heute.datum);
  if (!zeitraum) return null;
  const tage = tageVonBis(zeitraum.von, zeitraum.bis);
  const besondere = await ladeBesondereTage(zeitraum.von, zeitraum.bis);
  const kadir = tage.indexOf(besondere.find((b) => b.schluessel === 'kadir')?.datum ?? '') + 1;
  const jahr = zeitraum.von.slice(0, 4);
  const tagMonat = new Intl.DateTimeFormat(LOCALE[sprache], { day: 'numeric', month: 'long', timeZone: 'UTC' });
  const lernApp = entscheide('lernapp', process.env, null) ? `/lern-app/${sprache === 'tr' ? 'tr' : 'de'}` : null;
  const namen = { de: t('sprachen.de'), tr: t('sprachen.tr'), en: t('sprachen.en'), ar: t('sprachen.ar') };

  const weiter = (tag: Tag) => {
    const inhalt = (text: string) => (
      <>
        {text}
        <ArrowRight aria-hidden className="size-5" />
      </>
    );
    if (tag.art === 'buchstabe')
      return (
        <Link href={{ pathname: '/elifbe/buchstaben/[buchstabe]', params: { buchstabe: tag.buchstabe } }} className={KNOPF}>
          {inhalt(t('ziel.buchstabe'))}
        </Link>
      );
    if (tag.art === 'mond')
      return (
        <Link href="/kalender" className={KNOPF}>
          {inhalt(t('ziel.mond'))}
        </Link>
      );
    if (tag.art !== 'weg') return null;
    if (tag.ziel === 'lern-app')
      return lernApp ? (
        <a href={lernApp} className={KNOPF}>
          {inhalt(t(`ziel.${tag.schluessel}` as 'ziel.lernwort'))}
        </a>
      ) : null;
    return (
      <Link href={tag.ziel} className={KNOPF}>
        {inhalt(t(`ziel.${tag.schluessel}` as 'ziel.himmel'))}
      </Link>
    );
  };

  const fenster: Fenster[] = fensterTage(tage.length, kadir).map((tag, i) => {
    const datum = tage[i] as string;
    const tagText = tagMonat.format(datumVon(datum));
    const nr = i + 1;
    return {
      nr,
      datum,
      name: `${t('fenster', { nr })}, ${tagText}`,
      zu: t('gehtAuf', { datum: tagText }),
      bild: <Bild tag={tag} phase={mondAmAbend(datum)} />,
      inhalt: (
        <>
          <p className="text-18 font-bold">
            {t('fenster', { nr })} · {tagText}
          </p>
          <h3 id={`fk-titel-${nr}`} className="text-36 leading-tight font-bold text-balance md:text-48">
            {tag.art === 'buchstabe' ? buchstabeFuer(tag.buchstabe)?.name[sprache] : t(`tag.${tag.schluessel}.titel` as 'tag.tisch.titel')}
          </h3>
          <p className="text-20 leading-einleitung text-pretty md:text-24">{t(`tag.${tag.schluessel}.text` as 'tag.tisch.text')}</p>
          {tag.art === 'wort' ? <Wortkarte wort={tag.wort} sprache={sprache} namen={namen} /> : null}
          {weiter(tag)}
        </>
      ),
    };
  });
  const bis = tageVonBis(heute.datum, zeitraum.von).length - 1;
  const tagNr = tage.indexOf(heute.datum) + 1;
  const blatt = { titel: t('blatt.titel'), name: t('blatt.name'), hinweis: t('blatt.hinweis'), bayram: t('blatt.bayram') };
  return (
    <Seitenrahmen
      bereich="islam"
      seite="ramadankalender"
      sprachZiel="/ramadankalender"
      pfad={[{ label: tk('islam') }, { label: tr('titelOhneJahr'), ziel: '/ramadan' }, { label: t('titel') }]}
    >
      <PageHeader
        seite="ramadankalender"
        kennung={t('kennung')}
        titel={t('titel')}
        untertitel={t('untertitel')}
        kante="var(--color-gruen-950)"
        kinder={
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t-2 border-licht-text pt-4">
            {zeitraum.laeuft ? (
              <span className="font-display text-30 leading-tight font-bold">{t('heute', { nr: tagNr })}</span>
            ) : (
              <>
                <span className="font-display text-ziffer font-bold tabular-nums">{bis}</span>
                <span className="flex flex-col text-20 leading-snug">
                  <span className="font-bold">{t('noch', { anzahl: bis })}</span>
                  <span>{t('probe')}</span>
                </span>
              </>
            )}
          </p>
        }
      />
      <section aria-labelledby="fk-wand" className="relative isolate overflow-clip bg-gruen-950 pt-6 pb-abschnitt text-weiss print:hidden">
        <Gitter art="acht" groesse={112} className="absolute inset-0 -z-10 size-full text-weiss/8" />
        <h2 id="fk-wand" className="sr-only">
          {t('wand')}
        </h2>
        <LadenMuster />
        <Fensterwand
          fenster={fenster}
          von={zeitraum.von}
          heute={heute.datum}
          texte={{
            oeffnen: t('oeffnen'),
            offen: t('offen'),
            schliessen: t('schliessen'),
            offenZahl: t.raw('offenZahl') as string,
            alle: t('eltern.alle'),
            alleZu: t('eltern.alleZu'),
            neu: t('eltern.neu'),
          }}
          eltern={
            <>
              <h2 className="text-30 font-bold">{t('eltern.titel')}</h2>
              <p className="mt-2 max-w-text text-18 text-pretty">
                {t('eltern.text')} {t('vorlaeufig')}
              </p>
            </>
          }
        />
      </section>
      <section
        aria-labelledby="fk-sternenblatt"
        className="mx-auto grid max-w-(--container-inhalt) items-center gap-x-16 gap-y-10 px-4 py-abschnitt md:grid-cols-2 md:px-8"
      >
        <div className="flex flex-col items-start gap-5 print:hidden">
          <h2 id="fk-sternenblatt" className="text-display-2 font-bold text-balance">
            {t('eltern.blattTitel')}
          </h2>
          <p className="max-w-text text-20 leading-einleitung text-pretty">{t('eltern.blattText')}</p>
          <DruckKnopf>
            <Printer aria-hidden className="size-5" />
            <span>{t('eltern.drucken')}</span>
          </DruckKnopf>
        </div>
        <div data-taglicht aria-hidden="true" className="druckblatt fk-papier" style={{ '--tage': tage.length } as CSSProperties}>
          <Sternenblatt tage={tage.length} jahr={jahr} texte={blatt} className="block h-auto w-full" />
        </div>
      </section>
      <Bord seiten={['fliesenwerkstatt', 'tesbih', 'elifbe', 'moschee-entdecken']} />
    </Seitenrahmen>
  );
}
