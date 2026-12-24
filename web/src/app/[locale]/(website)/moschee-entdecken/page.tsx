import { ChevronDown, ExternalLink, Search } from 'lucide-react';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Blattfragen, Blattkopf } from '@/components/website/moschee/Blatt';
import { Fuehrung } from '@/components/website/moschee/Fuehrung';
import { Raetsel } from '@/components/website/moschee/Raetsel';
import { Raum, type Stationstext } from '@/components/website/moschee/Raum';
import { Raumkopf } from '@/components/website/moschee/Raumkopf';
import { STATIONEN, type Station } from '@/components/website/moschee/stationen';
import type { Ziel } from '@/components/website/navigation';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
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
      <Fuehrung />
      <section aria-labelledby="raum-quellen" className="mx-auto w-full max-w-(--container-inhalt) px-4 py-8 md:px-8 md:py-12">
        <p className="max-w-text text-18 text-pretty">{t('hinweis')}</p>
        <details className="group mt-4">
          <summary className="flex min-h-12 w-fit cursor-pointer list-none items-center gap-3 text-20 [&::-webkit-details-marker]:hidden">
            <h2 id="raum-quellen" className="leading-tight font-bold">
              {t('quellen')}
            </h2>
            <ChevronDown aria-hidden className="size-5 group-open:rotate-180" />
          </summary>
          <ul className="mt-2 grid gap-x-16 text-16 lg:grid-cols-2">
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
        </details>
      </section>
    </Seitenrahmen>
  );
}
