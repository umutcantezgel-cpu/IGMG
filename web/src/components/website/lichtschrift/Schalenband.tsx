import '@/app/gestaltung/lichtschrift.css';
import { ArrowRight, ArrowUp, ExternalLink } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import { oeffnungszeitText } from '@/components/website/fuss/zeiten';
import { Gitter } from '@/components/website/ornament/Gitter';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { freitagsgruss, type Festgruss } from '@/lib/kalender/festgruss';
import type { SeitenInhalt } from '@/server/queries/seiteninhalte';
import { NurZwischen } from './NurZwischen';
import { Schale } from './Schale';

const STUECKE = [
  { name: 'Bowl, 10th century', haus: 'The Metropolitan Museum of Art', url: 'https://www.metmuseum.org/art/collection/search/452778' },
  {
    name: 'Samanid Bowl with Inscription',
    haus: 'Museum of Islamic Art, Qatar',
    url: 'https://collections.qm.org.qa/en/objects/samanid-bowl-with-inscription-po4302006',
  },
] as const;

/** „Der Gruß am Rand“: eine große Schale, die sich beim Rollen dreht, und woher sie kommt. Führt zur Vorlage „Schriftschale“. */
export async function Schalenband() {
  const t = await getTranslations('grusskarte.schale');
  return (
    <section aria-labelledby="schalenband-titel" className="overflow-clip bg-zypresse text-weiss print:hidden">
      <div className="schalenband mx-auto grid max-w-(--container-inhalt) items-center gap-x-16 px-4 md:px-8 lg:grid-cols-2">
        <svg aria-hidden="true" viewBox="-540 -540 1080 1080" className="schalenband-bild overflow-visible">
          <Schale id="sb" text="KANDİLİNİZ MÜBAREK OLSUN" r={500} />
        </svg>
        <div className="flex flex-col items-start gap-5 pt-4 pb-abschnitt-klein md:gap-6 md:pt-6 md:pb-abschnitt lg:py-abschnitt">
          <h2 id="schalenband-titel" className="text-display-1 font-bold text-balance">
            {t('titel')}
          </h2>
          <p className="max-w-text text-18 leading-normal text-pretty md:text-20 md:leading-einleitung">{t('text')}</p>
          <a
            href="#schale"
            className="inline-flex min-h-14 druck items-center gap-3 rounded-pill bg-gold px-7 text-20 font-bold text-tinte no-underline transition-colors duration-(--dauer-rueckmeldung) hover:bg-weiss hover:text-tinte"
          >
            {t('knopf')}
            <ArrowUp aria-hidden className="size-5" />
          </a>
          <div className="mt-4 w-full max-w-text">
            <h3 className="text-18 font-bold">{t('quellen')}</h3>
            <ul className="mt-2 border-t-2 border-weiss">
              {STUECKE.map((s) => (
                <li key={s.url} className="border-b-2 border-weiss">
                  <a
                    href={s.url}
                    rel="noopener noreferrer"
                    className="flex items-start justify-between gap-6 py-3 text-weiss no-underline hover:text-weiss hover:underline"
                  >
                    <span className="flex flex-col">
                      <span lang="en" className="text-18 leading-snug font-bold">
                        {s.name}
                      </span>
                      <span className="text-16">
                        {s.haus}
                        <span className="sr-only">, {t('extern')}</span>
                      </span>
                    </span>
                    <ExternalLink aria-hidden className="mt-0.5 size-5 shrink-0" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * Startseite am Freitag: „Hayırlı Cumalar“ am Rand einer Schale, daneben die Öffnungszeit und der Weg zur eigenen Karte –
 * der Gruß, der freitags ohnehin von Telefon zu Telefon geht. An Kandil und Bayram hat das Festband Vorrang.
 */
export async function Freitagsband({ heute, fest, kontakt }: { heute: string; fest: Festgruss | null; kontakt: SeitenInhalt<'kontakt'> }) {
  const freitag = freitagsgruss(heute, fest);
  if (!freitag) return null;
  const [t, tk, sprache] = await Promise.all([
    getTranslations('grusskarte.freitag'),
    getTranslations('kontakt.oeffnungszeiten'),
    getLocale() as Promise<Locale>,
  ]);
  const zeit = kontakt.oeffnungszeiten.find((z) => z.von.includes(5));
  return (
    <NurZwischen von={freitag} bis={freitag} heute={heute}>
      <section aria-labelledby="freitag-titel" className="relative isolate overflow-clip bg-salbei text-weiss print:hidden">
        <Gitter
          art="acht"
          groesse={150}
          winkel={67.5}
          strich={1.6}
          className="absolute inset-0 -z-10 size-full platte-auslauf text-minze/45"
        />
        <div className="schalenband mx-auto grid max-w-(--container-inhalt) items-center gap-x-16 px-4 md:grid-cols-[minmax(0,7fr)_minmax(0,6fr)] md:px-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <div className="flex flex-col items-start gap-5 pb-abschnitt-klein max-md:order-2 md:py-abschnitt">
            <h2 id="freitag-titel" className="text-display-1 font-bold text-balance">
              {t('titel')}
            </h2>
            <p className="flex flex-col gap-1">
              <span className="text-20">{t('offen')}</span>
              <span className="font-display text-30 leading-tight font-bold tabular-nums md:text-48">
                {zeit ? oeffnungszeitText(zeit, sprache) : tk('freitagZeit')}
              </span>
            </p>
            <Link
              href={{ pathname: '/grusskarte', hash: sprache === 'de' ? 'freitag' : 'cuma' }}
              className="mt-2 inline-flex min-h-14 druck items-center gap-3 rounded-pill bg-gold px-7 text-20 font-bold text-tinte no-underline outline-weiss transition-colors duration-(--dauer-rueckmeldung) hover:bg-weiss hover:text-tinte"
            >
              {t('knopf')}
              <ArrowRight aria-hidden className="size-5" />
            </Link>
          </div>
          <svg aria-hidden="true" viewBox="-540 -540 1080 1080" className="schale-freitag overflow-visible">
            <Schale id="fr" text="HAYIRLI CUMALAR" r={500} />
          </svg>
        </div>
      </section>
    </NurZwischen>
  );
}
