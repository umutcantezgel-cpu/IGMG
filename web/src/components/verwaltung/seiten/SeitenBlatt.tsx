import { getTranslations } from 'next-intl/server';
import { Statusstern, type SternTon } from '@/components/verwaltung/register/Statusstern';
import { FreieSeiteInhalt } from '@/components/website/bloecke/FreieSeiteInhalt';
import type { schema } from '@/lib/db';
import { seitenPfad } from '@/lib/cms/slugs';
import { datumLang, uhrzeit } from '@/lib/i18n/format';
import { seiteMitMedien } from '@/server/queries/seiten';
import { anzeigeStatus, type FreigabeStand } from '@/server/queries/verwaltung/seiten';

const STERN: Record<ReturnType<typeof anzeigeStatus>, SternTon> = {
  entwurf: 'offen',
  zur_pruefung: 'warnung',
  geplant: 'warnung',
  veroeffentlicht: 'gut',
};

/**
 * Eine Seite ohne Schreibrecht oder im Papierkorb: kein gesperrtes Formular, sondern die Seite selbst, wie sie auf der Website
 * steht. Darüber die Angaben, die man auf der Seite nicht sieht.
 */
export async function SeitenBlatt({
  zeile,
  stand,
  jetzt,
}: {
  zeile: typeof schema.seite.$inferSelect;
  stand: FreigabeStand | undefined;
  jetzt: Date;
}) {
  const [t, tk, seite] = await Promise.all([getTranslations('verwaltung.seiten'), getTranslations('karten'), seiteMitMedien(zeile)]);
  const status = anzeigeStatus(zeile, stand, jetzt);
  const am = status === 'geplant' ? zeile.veroeffentlichenAm : null;
  const angaben = [
    {
      name: t('blatt.stand'),
      wert: (
        <Statusstern ton={STERN[status]}>
          {t(`status.${status}`)}
          {am ? ` ${t('geplantAb', { datum: datumLang(am, 'de'), zeit: uhrzeit(am, 'de') })}` : null}
        </Statusstern>
      ),
    },
    {
      name: t('blatt.adresse'),
      wert: <span className="wrap-anywhere">{seitenPfad({ de: zeile.slugDe, tr: zeile.slugTr, en: zeile.slugEn }, 'de')}</span>,
    },
    { name: t('blatt.gehoertZu'), wert: zeile.organisation ? tk(`orgName_${zeile.organisation}`) : t('allgemein') },
    { name: t('blatt.geaendert'), wert: datumLang(zeile.aktualisiertAm, 'de') },
  ];
  return (
    <article className="flex flex-col gap-10">
      <section aria-labelledby="blatt-angaben">
        <h2 id="blatt-angaben" className="sr-only">
          {t('blatt.titel')}
        </h2>
        <dl className="grid gap-x-10 border-t-2 border-tinte max-md:divide-y max-md:divide-linie md:grid-cols-2 md:gap-y-5 md:py-5 xl:grid-cols-4">
          {angaben.map((a) => (
            <div key={a.name} className="flex min-w-0 flex-col gap-0.5 max-md:py-3">
              <dt className="text-16 text-tinte-2">{a.name}</dt>
              <dd className="font-bold">{a.wert}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section aria-label={t('blatt.seite')} className="overflow-clip bg-papier shadow-s2 max-md:-mx-4">
        <FreieSeiteInhalt eingebettet sprache="de" seite={seite} />
        {seite.bloecke.length ? null : <p className="px-4 pb-10 text-18 text-tinte-2 md:px-8">{t('blatt.ohneBausteine')}</p>}
      </section>
    </article>
  );
}
