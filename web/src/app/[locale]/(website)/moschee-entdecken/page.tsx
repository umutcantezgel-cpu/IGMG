import { ArrowRight, ExternalLink, Printer, Search } from 'lucide-react';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { DruckKnopf } from '@/components/website/gebetszeiten/DruckKnopf';
import { Blattfragen, Blattkopf } from '@/components/website/moschee/Blatt';
import { Raetsel } from '@/components/website/moschee/Raetsel';
import { Raum, type Stationstext } from '@/components/website/moschee/Raum';
import { Raumkopf } from '@/components/website/moschee/Raumkopf';
import { STATIONEN, type Station } from '@/components/website/moschee/stationen';
import type { Ziel } from '@/components/website/navigation';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { Link } from '@/i18n/link';
import { metadatenFuer } from '@/lib/seo/metadaten';

export const ensureStatic = 'navigation';

/** Wohin es von einer Station aus weitergeht */
const MEHR = {
  tuer: '/muster',
  buecher: '/islamisches-wissen',
  leuchter: '/grusskarte',
  mihrab: '/gebetszeiten',
  uhr: '/gebetszeiten',
  rahle: '/quran',
} as const satisfies Partial<Record<Station, Ziel>>;
type MitZiel = keyof typeof MEHR;

const QUELLEN = [
  {
    name: 'Selimiye Mosque Complex, Edirne; Süleymaniye Complex, Istanbul',
    haus: 'Discover Islamic Art, Museum With No Frontiers',
    url: 'https://islamicart.museumwnf.org/database_item.php?id=monument;isl;tr;mon01;23;en',
    sprache: 'en',
  },
  {
    name: 'Prayer carpet; Qur’an stand',
    haus: 'Discover Islamic Art, Museum With No Frontiers',
    url: 'https://islamicart.museumwnf.org/database_item.php?id=object;ISL;tr;Mus01;17;en',
    sprache: 'en',
  },
  {
    name: 'Lamp from the Süleymaniye; Minbar',
    haus: 'Victoria and Albert Museum, London',
    url: 'https://collections.vam.ac.uk/item/O9232/lamp-unknown',
    sprache: 'en',
  },
  {
    name: 'Revzen, Şadırvan, Kürsü, Kütüphane',
    haus: 'DergiPark, Aufsätze türkischer Universitäten',
    url: 'https://dergipark.org.tr/tr/download/article-file/4360496',
    sprache: 'tr',
  },
  {
    name: 'The Kundekari Technique in Middle Age Anatolian Turkish Woodwork Art',
    haus: 'Prilozi za orijentalnu filologiju, Sarajevo',
    url: 'https://pof.ois.unsa.ba/index.php/pof/article/view/158',
    sprache: 'en',
  },
] as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('raum');
  return metadatenFuer({ pfad: '/moschee-entdecken', titel: t('titel'), beschreibung: t('metaBeschreibung') });
}

/** Gezeichneter Gebetsraum zum Umschauen (ADR 0055, Welle 10): ein gedachter Raum, keine Aussage über die eigene Moschee. */
export default async function MoscheeEntdecken() {
  const t = await getTranslations('raum');
  const stationen = Object.fromEntries(
    STATIONEN.map(({ id }) => [
      id,
      {
        name: t(`stationen.${id}.name`),
        wort: t(`stationen.${id}.wort`),
        text: t(`stationen.${id}.text`),
        schau: t(`stationen.${id}.schau`),
        mehr: [
          ...(id in MEHR ? [{ text: t(`stationen.${id as MitZiel}.mehr`), ziel: MEHR[id as MitZiel] }] : []),
          ...(id === 'rahle' ? [{ text: t('stationen.rahle.tesbih'), ziel: '/tesbih' as const }] : []),
        ],
      },
    ]),
  ) as Record<Station, Stationstext>;
  const fragen = Object.fromEntries(STATIONEN.map(({ id }) => [id, t(`raetsel.fragen.${id}`)])) as Record<Station, string>;
  return (
    <Seitenrahmen bereich="moschee" seite="moschee-entdecken" sprachZiel="/moschee-entdecken" pfad={[{ label: t('titel') }]}>
      <Raumkopf titel={t('titel')} satz={t('untertitel')} />
      <Raum
        texte={{
          auswahl: t('auswahl'),
          uebersicht: t('uebersicht'),
          zurueck: t('zurueck'),
          weiter: t('weiter'),
          schau: t('schau'),
          von: (nr) => t('von', { nr, alle: STATIONEN.length }),
          besucht: t('glasur.besucht'),
          glasur: {
            leer: t('glasur.leer'),
            stand: t('glasur.stand', { nr: '{nr}', alle: STATIONEN.length }),
            fertig: t('glasur.fertig'),
            ganz: t('glasur.ganz'),
            neu: t('glasur.neu'),
          },
          stationen,
        }}
        oben={<Blattkopf titel={t('blatt.ueberschrift')} aufgabe={t('blatt.aufgabe')} name={t('blatt.name')} herkunft="igmg-wetzlar.de" />}
        raetsel={
          <Raetsel
            dinge={STATIONEN.map(({ id }) => ({ id, name: stationen[id].name, frage: fragen[id] }))}
            zeichen={<Search aria-hidden className="size-5" />}
            texte={{
              titel: t('raetsel.titel'),
              text: t('raetsel.text'),
              start: t('raetsel.start'),
              naechstes: t('raetsel.naechstes'),
              ende: t('raetsel.ende'),
              nochmal: t('raetsel.nochmal'),
              falsch: t('raetsel.falsch', { name: '{name}' }),
              richtig: t('raetsel.richtig', { name: '{name}' }),
              fertig: t('raetsel.fertig'),
              stand: t('raetsel.stand', { nr: '{nr}', alle: STATIONEN.length }),
            }}
          />
        }
        unten={<Blattfragen fragen={fragen} nummer={(s) => STATIONEN.findIndex((x) => x.id === s) + 1} loesung={t('blatt.loesung')} />}
      />
      <section
        aria-labelledby="raum-blatt"
        className="mx-auto grid w-full max-w-(--container-inhalt) gap-x-16 gap-y-12 px-4 py-abschnitt md:px-8 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,0.5fr)]"
      >
        <div className="fuge flex flex-col items-start gap-5">
          <h2 id="raum-blatt" className="text-36 leading-tight font-bold text-balance md:text-48">
            {t('blatt.titel')}
          </h2>
          <p className="max-w-text text-20 leading-einleitung text-pretty text-tinte-2">{t('blatt.text')}</p>
          <DruckKnopf voll>
            <Printer aria-hidden className="size-6" />
            {t('blatt.drucken')}
          </DruckKnopf>
        </div>
        <div className="fuge flex flex-col items-start gap-5">
          <h2 className="text-30 leading-tight font-bold text-balance">{t('besuch.titel')}</h2>
          <p className="max-w-text text-18 text-pretty text-tinte-2">{t('besuch.text')}</p>
          <Link
            href={{ pathname: '/kontakt', hash: 'kontakt-besuch' }}
            className="inline-flex min-h-12 items-center gap-2 text-18 font-bold text-gruen-800 underline decoration-minze decoration-2 underline-offset-6 hover:decoration-current"
          >
            {t('besuch.ziel')}
            <ArrowRight aria-hidden className="size-5" />
          </Link>
        </div>
      </section>
      <section aria-labelledby="raum-quellen" className="mx-auto w-full max-w-(--container-inhalt) px-4 pb-abschnitt md:px-8">
        <h2 id="raum-quellen" className="text-20 leading-tight font-bold">
          {t('quellen')}
        </h2>
        <ul className="mt-4 grid gap-x-16 text-16 lg:grid-cols-2">
          {QUELLEN.map((q) => (
            <li key={q.url} className="border-t border-linie">
              <a
                href={q.url}
                rel="noopener noreferrer"
                className="flex min-h-12 items-center justify-between gap-6 py-2.5 text-tinte no-underline hover:text-gruen-700"
              >
                <span className="flex flex-col">
                  <span lang={q.sprache} className="font-bold">
                    {q.name}
                  </span>
                  <span className="text-tinte-2">{q.haus}</span>
                </span>
                <ExternalLink aria-hidden className="size-5 shrink-0" />
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-6 max-w-text text-16 text-pretty text-tinte-2">{t('hinweis')}</p>
      </section>
    </Seitenrahmen>
  );
}
