import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Gitter } from '@/components/website/ornament/Gitter';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { Tesbih, type TesbihTexte } from '@/components/website/tesbih/Tesbih';
import { Bord } from '@/components/website/weiter/Bord';
import { Link } from '@/i18n/link';
import { metadatenFuer } from '@/lib/seo/metadaten';

export const ensureStatic = 'navigation';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('tesbih');
  return metadatenFuer({ pfad: '/tesbih', titel: t('titel'), beschreibung: t('metaBeschreibung') });
}

/**
 * Tesbih (ADR 0055): eine Gebetskette zum Antippen. Die Seite zählt nur; was gezählt wird, sagt sie bewusst nicht (KI-Regel,
 * ADR 0030). Aufbau der Kette nach der gebräuchlichen Form, Quelle unten auf der Seite.
 */
export default async function TesbihSeite() {
  const [t, tk] = await Promise.all([getTranslations('tesbih'), getTranslations('kopf')]);
  const texte: TesbihTexte = {
    weiter: t('weiter'),
    tippen: t('tippen'),
    ansage: t('ansage', { zahl: '{zahl}', ziel: '{ziel}', runde: '{runde}' }),
    von: t('von', { ziel: '{ziel}' }),
    runde: t('runde', { runde: '{runde}' }),
    ziel: t('ziel'),
    farbe: t('farbe'),
    farben: {
      tuerkis: t('farben.tuerkis'),
      koralle: t('farben.koralle'),
      bernstein: t('farben.bernstein'),
      kobalt: t('farben.kobalt'),
    },
    zurueck: t('zurueck'),
    neu: t('neu'),
    zurueckholen: t('zurueckholen'),
    geleert: t('geleert'),
    ton: t('ton'),
  };
  return (
    <Seitenrahmen bereich="islam" seite="tesbih" sprachZiel="/tesbih" pfad={[{ label: tk('islam') }, { label: t('titel') }]}>
      <Tesbih
        texte={texte}
        schmuck={
          <Gitter
            art="acht"
            winkel={67.5}
            groesse={260}
            strich={2}
            className="absolute inset-0 -z-10 size-full mask-l-from-10% mask-l-to-70% opacity-15"
          />
        }
        titel={
          <h1 className="relative py-4 text-center text-48 font-bold lg:self-end lg:py-0 lg:pt-16 lg:text-left lg:text-buehne">
            {t('titel')}
          </h1>
        }
        einleitung={<p className="max-w-text text-20 leading-einleitung text-pretty md:text-24">{t('untertitel')}</p>}
      />
      <section className="bg-papier py-16 md:py-24">
        <div className="mx-auto grid max-w-(--container-inhalt) gap-x-16 gap-y-10 px-4 md:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <h2 className="text-display-2 font-bold text-balance">{t('aufbau.titel')}</h2>
          <div className="flex flex-col">
            <dl className="flex flex-col">
              {(['perlen', 'pul', 'imame'] as const).map((k) => (
                <div key={k} className="grid gap-x-8 gap-y-1 border-t-2 border-tinte py-5 md:grid-cols-[12rem_minmax(0,1fr)]">
                  <dt className="font-display text-24 font-bold">{t(`aufbau.${k}.name`)}</dt>
                  <dd className="max-w-text text-18 leading-normal">{t(`aufbau.${k}.text`)}</dd>
                </div>
              ))}
            </dl>
            <div className="flex flex-col gap-3 border-t-2 border-tinte pt-5 text-18">
              <p className="max-w-text">
                {t.rich('frage', { a: (k) => <Link href="/kontakt">{k}</Link>, m: (k) => <Link href="/moschee-entdecken">{k}</Link> })}
              </p>
              <p className="text-16 text-tinte-2">
                {t('quelle')}{' '}
                <a
                  href="https://tr.wikipedia.org/wiki/Tespih"
                  target="_blank"
                  rel="noopener noreferrer"
                  lang="tr"
                  className="underline underline-offset-4"
                >
                  Vikipedi, „Tespih“
                </a>
                , CC BY-SA 4.0
              </p>
            </div>
          </div>
        </div>
      </section>
      <Bord seiten={['moschee-entdecken', 'gebetszeiten', 'fliesenwerkstatt', 'kalender']} />
    </Seitenrahmen>
  );
}
