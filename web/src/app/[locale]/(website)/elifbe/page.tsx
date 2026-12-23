import { ArrowDown, ArrowRight } from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { Buchstabenheft } from '@/components/website/elifbe/Buchstabenraster';
import { Buehne } from '@/components/website/elifbe/Buehne';
import { ElifbeBild } from '@/components/website/elifbe/ElifbeBild';
import { elifbeStationen } from '@/components/website/elifbe/stationen';
import { Weg } from '@/components/website/elifbe/Weg';
import { UrkundenBand } from '@/components/website/urkunde/UrkundenBand';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { metadatenFuer } from '@/lib/seo/metadaten';

export const ensureStatic = 'navigation';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('elifbe');
  return metadatenFuer({ pfad: '/elifbe', titel: t('titel'), beschreibung: t('untertitel') });
}

/**
 * Elifbe-Einstieg: Die Buchstaben sind das Bild. Bühne mit Elif und Be, dann das Buchstabenheft (alle 29, Morph
 * Buchstabenkarte → Glyphe), dann der Lernweg als eine große Linie nach der Elifbe-Systematik (B-24, Reihenfolge vorläufig
 * bis MN-07). Vollständig statisch.
 */
export default async function ElifbeSeite() {
  const sprache = (await getLocale()) as Locale;
  const t = await getTranslations('elifbe');
  return (
    <Seitenrahmen
      bereich="bildung"
      seite="elifbe"
      sprachZiel="/elifbe"
      pfad={[{ label: t('pfadLernen'), ziel: '/lernen' }, { label: t('titel') }]}
    >
      <Buehne titel={t('titel')} text={t('untertitel')} gross bild={<ElifbeBild className="h-auto w-full" />}>
        <div className="mt-2 flex flex-wrap items-center gap-x-8 gap-y-3">
          <Link
            href="/elifbe/ueben"
            className="inline-flex min-h-14 druck items-center gap-3 rounded-pill bg-gold px-7 text-20 font-bold text-tinte no-underline outline-weiss transition-colors duration-(--dauer-rueckmeldung) hover:bg-weiss hover:text-tinte"
          >
            {t('ueben.starten')}
            <ArrowRight aria-hidden className="size-5" />
          </Link>
          <a
            href="#elifbe-weg"
            className="inline-flex min-h-12 items-center gap-2 text-20 font-bold text-weiss underline decoration-gold decoration-2 underline-offset-6 outline-weiss hover:text-weiss hover:decoration-weiss"
          >
            {t('weg.titel')}
            <ArrowDown aria-hidden className="size-5" />
          </a>
        </div>
      </Buehne>

      <section
        aria-labelledby="elifbe-raster"
        className="mx-auto flex max-w-(--container-inhalt) flex-col gap-4 px-4 pt-4 pb-abschnitt md:gap-8 md:px-8 md:pt-abschnitt-klein"
      >
        <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-3">
          <div className="flex flex-col gap-1 md:gap-3">
            <h2 id="elifbe-raster" className="text-display-2">
              {t('raster.titel')}
            </h2>
            <p className="max-w-text text-18 leading-normal text-pretty text-tinte-2 md:text-20 md:leading-einleitung">
              {t('raster.einleitung')}
            </p>
          </div>
          <Link
            href={{ pathname: '/elifbe/buchstaben', hash: 'formen' }}
            className="inline-flex min-h-12 items-center gap-2 text-18 font-bold"
          >
            {t('raster.alle')}
            <ArrowRight aria-hidden className="size-5" />
          </Link>
        </div>
        <Buchstabenheft sprache={sprache} label={(b) => t('raster.karte', { name: b.elifbe, nr: b.nr })} />
      </section>

      <section aria-labelledby="elifbe-weg" className="overflow-clip bg-gruen-950 text-weiss">
        <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-8 px-4 py-abschnitt md:gap-12 md:px-8 lg:gap-16">
          <div className="grid gap-x-12 gap-y-4 lg:grid-cols-2 lg:items-end">
            <h2 id="elifbe-weg" className="scroll-mt-8 text-display-1 text-balance">
              {t('weg.titel')}
            </h2>
            <div className="flex max-w-text flex-col gap-2">
              <p className="text-18 leading-normal text-pretty md:text-20 md:leading-einleitung">{t('weg.einleitung')}</p>
              <p className="text-16 text-pretty text-gruen-100">{t('weg.hinweis')}</p>
            </div>
          </div>
          <Weg stationen={elifbeStationen(t)} beschriftung={t('weg.titel')} />
        </div>
      </section>
      <UrkundenBand />
    </Seitenrahmen>
  );
}
