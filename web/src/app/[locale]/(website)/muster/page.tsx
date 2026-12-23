import { ArrowDown, ArrowRight, ArrowUpRight } from 'lucide-react';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { Leitsatz } from '@/components/website/Leitsatz';
import { Lichtschrift } from '@/components/website/lichtschrift/Lichtschrift';
import { Gewoelbe } from '@/components/website/muster/Gewoelbe';
import { Holztuer } from '@/components/website/muster/Holztuer';
import { Lupe } from '@/components/website/muster/Lupe';
import { Rolle } from '@/components/website/muster/Rolle';
import { Sternwand, SternwandZeichnung } from '@/components/website/muster/Sternwand';
import { Teppich } from '@/components/website/muster/Teppich';
import { Wandtafel } from '@/components/website/muster/Wandtafel';
import type { Ziel } from '@/components/website/navigation';
import { Gitter } from '@/components/website/ornament/Gitter';
import { Himmel } from '@/components/website/ornament/Himmel';
import { PageHeader } from '@/components/website/PageHeader';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { Bord } from '@/components/website/weiter/Bord';
import { Link } from '@/i18n/link';
import { lesbar } from '@/lib/ornament/lichtschrift';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { cn } from '@/lib/utils';

export const ensureStatic = 'navigation';

const TEILE = ['fliese', 'tuer', 'gewoelbe', 'schrift', 'licht', 'teppich'] as const;
type Teil = (typeof TEILE)[number];
const ZIELE: Record<Teil, Ziel> = {
  fliese: '/fliesenwerkstatt',
  tuer: '/ueber-uns',
  gewoelbe: '/gebetszeiten',
  schrift: '/elifbe',
  licht: '/grusskarte',
  teppich: '/veranstaltungen',
};
const BOEGEN: Record<Teil, { flaeche: string; gitter: 'acht' | 'tuer72' | 'quadrat10' | 'vier' }> = {
  fliese: { flaeche: 'bg-salbei', gitter: 'acht' },
  tuer: { flaeche: 'bg-gruen-700', gitter: 'tuer72' },
  gewoelbe: { flaeche: 'bg-gruen-800', gitter: 'acht' },
  schrift: { flaeche: 'bg-zypresse', gitter: 'vier' },
  licht: { flaeche: 'bg-gruen-950', gitter: 'acht' },
  teppich: { flaeche: 'bg-salbei', gitter: 'quadrat10' },
};
const QUELLEN = [
  { name: 'Kubadabad Palace', haus: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Kubadabad_Palace' },
  {
    name: 'The Topkapi Scrolls',
    haus: 'Pattern in Islamic Art',
    url: 'https://patterninislamicart.com/n/topkapi-scrolls',
  },
  {
    name: 'The Kundekari Technique in Middle Age Anatolian Turkish Woodwork Art',
    haus: 'Prilozi za orijentalnu filologiju, Sarajevo',
    url: 'https://pof.ois.unsa.ba/index.php/pof/article/view/158',
  },
  {
    name: 'Muqarnas: Visualization of a 3D Vault',
    haus: 'Universität Heidelberg',
    url: 'https://vngg.iwr.uni-heidelberg.de/Muqarnas/',
  },
  { name: 'Muqarnas Harb', haus: 'fransvanschooten.nl', url: 'https://www.fransvanschooten.nl/muqarnas_Harb.htm' },
  { name: 'Muqarnas', haus: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Muqarnas' },
  {
    name: 'Early Qur’ans (8th–Early 13th Century)',
    haus: 'The Metropolitan Museum of Art',
    url: 'https://www.metmuseum.org/essays/early-qurans-8thearly-13th-centuries',
  },
  {
    name: 'Glowing messages lighting up Istanbul’s mosques',
    haus: 'Anadolu Ajansı',
    url: 'https://aa.com.tr/en/life/glowing-messages-lighting-up-istanbuls-mosques/149852',
  },
  {
    name: 'Woven Wonders: The Art of Ottoman Carpets',
    haus: 'Museum of Turkish and Islamic Arts, Google Arts & Culture',
    url: 'https://artsandculture.google.com/story/0AXRPF7xZCaWnQ',
  },
  {
    name: 'Turkish Carpet Weaving',
    haus: 'Turkish Cultural Foundation',
    url: 'https://www.turkishculture.org/carpets-and-kilims-62.htm',
  },
] as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('muster');
  return metadatenFuer({ pfad: '/muster', titel: t('titel'), beschreibung: t('metaBeschreibung') });
}

/** Text eines Handwerks: das Wort aus der Heimat groß, darunter der Titel, die Geschichte und wo es hier vorkommt. */
async function Handwerk({ teil, ton, klasse, kinder }: { teil: Teil; ton: 'hell' | 'dunkel'; klasse?: string; kinder?: ReactNode }) {
  const t = await getTranslations('muster');
  const dunkel = ton === 'dunkel';
  return (
    <div className={cn('flex flex-col items-start gap-4 md:gap-5', klasse)}>
      <h2 id={`${teil}-titel`} className="flex flex-col gap-2 text-24 leading-tight font-bold md:text-30">
        <span lang={teil === 'schrift' ? undefined : 'tr'} className="font-display text-buehne font-bold tracking-titel">
          {t(`${teil}.wort`)}
        </span>
        <span className="sr-only">: </span>
        {t(`${teil}.titel`)}
      </h2>
      <p className="max-w-text text-18 leading-normal text-pretty md:text-20">{t(`${teil}.text`)}</p>
      {kinder}
      <p className={cn('max-w-text border-l-4 pl-4 text-18 leading-snug font-bold', dunkel ? 'border-gold' : 'border-tinte')}>
        {t(`${teil}.hier`)}
      </p>
      <Link
        href={ZIELE[teil]}
        className={cn(
          'mt-2 inline-flex min-h-13 druck items-center gap-3 rounded-pill px-7 text-18 font-bold no-underline transition-colors duration-(--dauer-rueckmeldung)',
          dunkel ? 'bg-gold text-tinte hover:bg-weiss hover:text-tinte' : 'bg-tinte text-weiss hover:bg-gruen-700 hover:text-weiss',
        )}
      >
        {t(`${teil}.ziel`)}
        <ArrowRight aria-hidden className="size-5" />
      </Link>
    </div>
  );
}

/** Spaltbreite Hälfte bis zum Rand, Text im Raster der Seite */
const HAELFTE = 'px-4 py-abschnitt md:px-8 lg:max-w-(--container-inhalt)';

/**
 * „Woher die Muster kommen“ (ADR 0055): sechs Handwerke, sechs Bühnen – Fliesenwand, Holztür, Gewölbe, Schrift, Lichtschrift und
 * Teppich. Statisch, ohne eigenes JavaScript; die Bewegung hängt nur am Rollen. Angaben mit Quellen am Ende.
 */
export default async function MusterSeite() {
  const [t, tk, tg] = await Promise.all([getTranslations('muster'), getTranslations('kopf'), getTranslations('gestaltung')]);
  const licht = lesbar(t('licht.schrift'));
  return (
    <Seitenrahmen bereich="islam" seite="muster" sprachZiel="/muster" pfad={[{ label: tk('islam') }, { label: tk('muster') }]}>
      <PageHeader seite="muster" wand="islam" kennung={t('kennung')} titel={t('titel')} untertitel={t('untertitel')} />

      <nav aria-label={t('uebersicht')} className="mx-auto max-w-(--container-inhalt) px-4 pt-3 md:px-8 md:pt-abschnitt">
        <ul className="grid grid-cols-6 gap-1.5 sm:grid-cols-3 lg:grid-cols-6">
          {TEILE.map((teil) => (
            <li key={teil} className="max-sm:col-span-2">
              <a
                href={`#${teil}`}
                className={cn(
                  'group relative isolate flex druck flex-col items-center justify-end overflow-clip bogenform px-1 pb-3 text-center text-weiss no-underline outline-weiss hover:text-weiss focus-visible:-outline-offset-8 sm:px-3 sm:pb-5',
                  BOEGEN[teil].flaeche,
                  'aspect-4/5',
                )}
              >
                <Gitter
                  art={BOEGEN[teil].gitter}
                  groesse={110}
                  className="absolute inset-0 -z-10 size-full opacity-45 transition-opacity duration-(--dauer-wechsel) group-hover:opacity-90"
                />
                <span
                  lang={teil === 'schrift' ? undefined : 'tr'}
                  className="font-display text-20 leading-tight font-bold sm:text-24 md:text-30 lg:max-xl:text-24"
                >
                  {t(`${teil}.wort`)}
                </span>
                <span className="text-16 leading-snug sm:text-18">{t(`${teil}.titel`)}</span>
                <ArrowDown aria-hidden className="size-5 sm:mt-2 sm:size-6" />
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mx-auto max-w-(--container-inhalt) px-4 py-abschnitt-klein md:px-8 md:py-abschnitt">
        <Leitsatz>{t('leitsatz')}</Leitsatz>
      </div>

      <section id="fliese" aria-labelledby="fliese-titel" className="grid bg-gruen-950 text-weiss md:grid-cols-2">
        <div
          className={cn(
            HAELFTE,
            'flex items-center lg:justify-end wand:justify-start wand:pl-[calc((100vw-var(--container-inhalt))/2+2rem)]',
          )}
        >
          <Handwerk
            teil="fliese"
            ton="dunkel"
            klasse="lg:max-w-xl wand:max-w-3xl"
            kinder={<p className="max-w-text text-18 leading-normal text-pretty text-gruen-100 md:text-20">{t('fliese.lupe')}</p>}
          />
        </div>
        <Lupe className="max-md:aspect-square md:min-h-184 wand:min-h-[84svh]" unten={<SternwandZeichnung />}>
          <Sternwand />
        </Lupe>
        <div className="md:col-span-2">
          <Rolle />
        </div>
      </section>

      <div id="tuer">
        <Holztuer titelId="tuer-titel">
          <Handwerk teil="tuer" ton="hell" klasse="mx-auto max-w-3xl" />
        </Holztuer>
      </div>

      <section id="gewoelbe" aria-labelledby="gewoelbe-titel" className="bg-papier">
        <Gewoelbe />
        <div className="mx-auto max-w-(--container-inhalt) px-4 py-abschnitt md:px-8">
          <Handwerk teil="gewoelbe" ton="hell" klasse="max-w-3xl" />
        </div>
      </section>

      <section id="schrift" aria-labelledby="schrift-titel" className="bg-papier">
        <figure className="grid border-b-2 border-tinte md:grid-cols-2">
          {(['kufi', 'naschi'] as const).map((art) => (
            <div
              key={art}
              className={cn(
                'relative isolate flex flex-col justify-between gap-4 overflow-clip px-4 pt-10 pb-6 md:px-8',
                art === 'kufi' ? 'bg-zypresse text-weiss' : 'minzbuehne text-tinte',
              )}
            >
              <span
                lang="ar"
                dir="rtl"
                className={cn(
                  'block text-center text-[clamp(7rem,19vw,19rem)] leading-[1.45]',
                  art === 'kufi' ? 'font-kufi' : 'font-arabic',
                )}
              >
                خط
              </span>
              <span className="text-20 font-bold md:text-24">{t(`schrift.${art}`)}</span>
            </div>
          ))}
          <figcaption className="border-t-2 border-tinte px-4 py-4 text-18 md:col-span-2 md:px-8">{t('schrift.bedeutung')}</figcaption>
        </figure>
        <div className="mx-auto max-w-(--container-inhalt) px-4 py-abschnitt md:px-8">
          <Handwerk teil="schrift" ton="hell" klasse="lg:ml-auto lg:max-w-3xl" />
        </div>
      </section>

      <section
        id="licht"
        data-licht="yatsi"
        aria-labelledby="licht-titel"
        className="lichterband relative isolate overflow-clip bg-(image:--licht-himmel) text-licht-text"
      >
        {[
          { breite: 1600, hoehe: 320, klasse: 'max-md:hidden' },
          { breite: 700, hoehe: 460, klasse: 'md:hidden' },
        ].map((f) => (
          <svg
            key={f.breite}
            viewBox={`0 0 ${f.breite} ${f.hoehe}`}
            role="img"
            aria-label={t('licht.bild', { text: t('licht.schrift') })}
            className={cn(f.klasse, 'mt-6 block h-auto w-full md:mt-10')}
          >
            <Lichtschrift text={licht} kasten={{ x: 60, y: 20, breite: f.breite - 120, hoehe: f.hoehe - 30 }} rand={70} />
          </svg>
        ))}
        <div className="mx-auto max-w-(--container-inhalt) px-4 pt-6 pb-36 md:px-8 md:pt-14 md:pb-80">
          <Handwerk teil="licht" ton="dunkel" klasse="max-w-3xl" />
        </div>
        <Himmel
          id="muster-himmel"
          reihen={[6, 7, 8]}
          kante="var(--color-papier)"
          auslauf="himmel-auslauf"
          className="top-auto -z-10 h-36 md:h-80 [&_.buehne-schein]:hidden"
        />
      </section>

      <section id="teppich" aria-labelledby="teppich-titel" className="overflow-clip bg-papier pt-abschnitt">
        <div className="mx-auto max-w-(--container-inhalt) md:px-8">
          <Teppich>
            <Handwerk teil="teppich" ton="hell" />
          </Teppich>
        </div>
      </section>

      <Wandtafel />

      <section aria-labelledby="muster-quellen" className="mx-auto max-w-(--container-inhalt) px-4 py-abschnitt md:px-8">
        <div className="grid gap-x-16 gap-y-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
          <div className="flex flex-col gap-3">
            <h2 id="muster-quellen" className="text-30 leading-tight font-bold">
              {t('quellen.titel')}
            </h2>
            <p className="text-18 text-tinte-2">{t('quellen.text')}</p>
            <Link
              href="/gestaltung"
              className="group mt-4 flex max-w-text druck flex-col gap-1 self-start bg-zypresse p-5 text-weiss no-underline hover:text-weiss md:p-7"
            >
              <span className="flex items-center gap-3 font-display text-24 leading-tight font-bold md:text-30">
                {tg('titel')}
                <ArrowRight
                  aria-hidden
                  className="size-6 shrink-0 motion-safe:transition-transform motion-safe:group-hover:translate-x-1"
                />
              </span>
              <span className="text-18 leading-snug">{tg('untertitel')}</span>
            </Link>
          </div>
          <ul className="border-t-2 border-tinte">
            {QUELLEN.map((q) => (
              <li key={q.url} className="border-b-2 border-tinte">
                <a
                  href={q.url}
                  rel="noopener noreferrer"
                  className="group flex items-start justify-between gap-6 py-2.5 text-tinte no-underline hover:text-gruen-700 md:py-4"
                >
                  <span className="flex flex-col">
                    <span lang="en" className="text-18 leading-snug font-bold md:text-20">
                      {q.name}
                    </span>
                    <span className="text-16 text-tinte-2 md:text-18">
                      {q.haus} · {t('quellen.sprache')}
                      <span className="sr-only">, {t('quellen.extern')}</span>
                    </span>
                  </span>
                  <ArrowUpRight aria-hidden className="mt-1 size-6 shrink-0" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <Bord seiten={['fliesenwerkstatt', 'moschee-entdecken', 'tesbih', 'unser-jahr']} />
    </Seitenrahmen>
  );
}
