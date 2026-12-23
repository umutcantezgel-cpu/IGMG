import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { HofTermine } from '@/components/website/organisation/HofTermine';
import { Torhof } from '@/components/website/organisation/Torhof';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import type { Locale } from '@/i18n/routing';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { ladeVeranstaltungen } from '@/server/queries/veranstaltungen';

export const ensureStatic = 'navigation';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('organisation');
  return metadatenFuer({ pfad: '/organisationen', titel: t('orgs.title'), beschreibung: t('hof.meta') });
}

/** Übersicht der vier Organisationen (ADR 0055): der Hof mit den Toren, darunter der nächste Termin jeder Organisation. */
export default async function OrganisationenSeite() {
  const [sprache, t, veranstaltungen] = await Promise.all([getLocale(), getTranslations('organisation'), ladeVeranstaltungen()]);
  return (
    <Seitenrahmen bereich="organisationen" seite="organisationen" sprachZiel="/organisationen" pfad={[{ label: t('orgs.title') }]}>
      {/* Schmaler Kopf: Die Tore stehen schon im ersten Bild */}
      <div className="bg-licht-1 text-licht-text">
        <div className="mx-auto flex max-w-(--container-inhalt) flex-wrap items-baseline gap-x-12 gap-y-2 px-4 pt-4 pb-6 md:px-8 md:pt-7 md:pb-8">
          <h1 className="text-display-1 leading-none font-bold">{t('orgs.title')}</h1>
          <p className="max-w-text flex-1 basis-80 text-18 leading-einleitung text-pretty text-licht-text-2 md:text-24">{t('hof.untertitel')}</p>
        </div>
      </div>
      <Torhof />
      <HofTermine veranstaltungen={veranstaltungen} sprache={sprache as Locale} />
    </Seitenrahmen>
  );
}
