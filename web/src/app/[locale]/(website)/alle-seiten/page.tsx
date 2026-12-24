import { ExternalLink } from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { Beetliste, Beettitel, Beetwege, Garten, type Beetlink } from '@/components/website/garten/Garten';
import { baueMenues, menuesAusDb, type Bereich, type Ziel } from '@/components/website/navigation';
import { PageHeader } from '@/components/website/PageHeader';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { entscheide } from '@/lib/funktionen';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { ladeKopfMenue } from '@/server/queries/menues';

export const ensureStatic = 'navigation';

const VORBILD = 'https://www.metmuseum.org/perspectives/eternal-springtime-wagner-garden-carpet';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('alleSeiten');
  return metadatenFuer({ pfad: '/alle-seiten', titel: t('titel'), beschreibung: t('metaBeschreibung') });
}

/**
 * Alle Seiten (ADR 0055): das Verzeichnis der Website als Gartenteppich. Die Beete kommen aus derselben Quelle wie das Menü
 * (`baueMenues`); freie Seiten, die nur im Menü der Verwaltung stehen, kommen dazu.
 */
export default async function AlleSeiten() {
  const sprache = (await getLocale()) as Locale;
  const [t, tk, tf, tb, tq, tg, tu, ts, tko] = await Promise.all([
    getTranslations('alleSeiten'),
    getTranslations('kopf'),
    getTranslations('fuss'),
    getTranslations('barrierefreiheit'),
    getTranslations('quellen'),
    getTranslations('grusskarte'),
    getTranslations('urkunde'),
    getTranslations('suche'),
    getTranslations('koffer'),
  ]);
  const weg = (titel: string, ziel: Ziel, text?: string): Beetlink => ({ titel, href: pfadFuer(ziel, sprache), text });
  const menues = baueMenues(
    (k) => tk(k as 'moschee'),
    (ziel) => pfadFuer(ziel, sprache),
    {
      hatim: entscheide('hatim', process.env, null),
      newsletter: entscheide('newsletter', process.env, null),
      lernApp: entscheide('lernapp', process.env, null) ? `/lern-app/${sprache === 'tr' ? 'tr' : 'de'}` : undefined,
    },
  );
  const beet = (bereich: Bereich): Beetlink[] =>
    menues.find((m) => m.schluessel === bereich)?.punkte.map((p) => ({ titel: p.label, text: p.beschreibung, href: p.href })) ?? [];
  const bekannt = new Set(menues.flatMap((m) => m.punkte.map((p) => p.href)));
  const ausDb = await ladeKopfMenue(sprache);
  const freie: Beetlink[] = ausDb
    ? menuesAusDb(ausDb, menues)
        .flatMap((m) => m.punkte)
        .filter((p) => !bekannt.has(p.href))
        .map((p) => ({ titel: p.label, href: p.href }))
    : [];
  const kopf = (id: string, titel: string) => <Beettitel id={`beet-${id}`}>{titel}</Beettitel>;
  return (
    <Seitenrahmen bereich="keiner" seite="alle-seiten" sprachZiel="/alle-seiten" pfad={[{ label: t('titel') }]}>
      <PageHeader kennung={t('kennung')} titel={t('titel')} untertitel={t('untertitel')} kante="var(--color-gruen-950)" />
      <Garten
        label={t('titel')}
        moschee={
          <section aria-labelledby="beet-moschee">
            {kopf('moschee', tk('moschee'))}
            <Beetliste links={beet('moschee')} />
          </section>
        }
        islam={
          <section aria-labelledby="beet-islam">
            {kopf('islam', tk('islam'))}
            <Beetliste links={beet('islam')} spalten />
          </section>
        }
        bildung={
          <section aria-labelledby="beet-bildung">
            {kopf('bildung', tk('bildung'))}
            <Beetliste links={beet('bildung')} spalten />
          </section>
        }
        organisationen={
          <div className="flex flex-col gap-10">
            <section aria-labelledby="beet-organisationen">
              {kopf('organisationen', tk('organisationen'))}
              <Beetliste links={beet('organisationen')} />
            </section>
            <section aria-labelledby="beet-mitmachen">
              <Beettitel id="beet-mitmachen" klein>
                {t('mitmachen')}
              </Beettitel>
              <Beetwege
                links={[
                  weg(t('mitglied'), '/mitglied-werden'),
                  weg(t('meldung'), '/meldung'),
                  weg(tg('titel'), '/grusskarte'),
                  weg(tu('titel'), '/urkunde'),
                  weg(tko('titel'), '/zehn-fragen'),
                  weg(tf('moscheeWebseite'), '/webseite-fuer-moscheen'),
                ]}
              />
            </section>
            <section aria-labelledby="beet-service">
              <Beettitel id="beet-service" klein>
                {t('service')}
              </Beettitel>
              <Beetwege
                links={[
                  weg(tk('startseite'), '/'),
                  weg(ts('titel'), '/suche'),
                  weg(ts('todesfall'), '/todesfall'),
                  ...freie,
                  weg(tf('impressum'), '/impressum'),
                  weg(tf('datenschutz'), '/datenschutz'),
                  weg(tb('fussLink'), '/barrierefreiheit'),
                  weg(tq('fussLink'), '/quellen'),
                ]}
              />
            </section>
          </div>
        }
      />
      <aside aria-label={t('vorbild.titel')} className="mx-auto max-w-(--container-inhalt) px-4 py-abschnitt md:px-8">
        <p className="max-w-3xl text-24 leading-einleitung text-pretty">
          {t('vorbild.text')}{' '}
          <a href={VORBILD} rel="noopener noreferrer" className="font-bold">
            {t('vorbild.link')}
            <ExternalLink aria-hidden className="ml-1 inline size-5" />
          </a>
        </p>
      </aside>
    </Seitenrahmen>
  );
}
