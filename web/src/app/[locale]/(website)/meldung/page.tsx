import '@/app/gestaltung/post.css';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { FormularInsel } from '@/components/formular/FormularInsel';
import { FormularTestHinweis } from '@/components/formular/FormularTestHinweis';
import { Formularblatt, FormularKopf } from '@/components/website/formulare/Formularseite';
import { MeldungFormular } from '@/components/website/formulare/MeldungFormular';
import { Meldezettel } from '@/components/website/formulare/Meldezettel';
import { Anliegenkasten } from '@/components/website/formulare/Zierden';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import type { Locale } from '@/i18n/routing';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { sendeMeldung } from '@/server/actions/formulare/meldung';

export const ensureStatic = 'navigation';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('meldung');
  return metadatenFuer({ pfad: '/meldung', titel: t('titel'), beschreibung: t('untertitel') });
}

/**
 * Meldung von Gemeindemitgliedern (design/TicketDialog.dc.html, Blätter C14 und V10): als eigene Seite statt Dialog im
 * Kopf (E-034), damit der Kopf auf jeder Seite schlank bleibt (K-12). Statisch, ohne Cookies (K-01).
 */
export default async function MeldungSeite() {
  const sprache = (await getLocale()) as Locale;
  const [t, tf] = await Promise.all([getTranslations('meldung'), getTranslations('formulare')]);
  return (
    <Seitenrahmen bereich="keiner" seite="meldung" sprachZiel="/meldung" pfad={[{ label: t('titel') }]}>
      <FormularKopf kennung={t('kennung')} titel={t('titel')} untertitel={t('untertitel')} zierde={<Anliegenkasten />} />
      <section id="meldung" aria-labelledby="meldung-titel" className="zettel-rahmen">
        <Formularblatt
          links={
            <>
              <h2 id="meldung-titel" className="text-display-2 text-balance">
                {t('titelFormular')}
              </h2>
              <Meldezettel
                className="post-links mt-6 max-lg:hidden"
                teile={(['person', 'anliegen', 'rueckmeldung', 'einwilligung'] as const).map((k) => ({ k, titel: t(`gruppe.${k}`) }))}
              />
            </>
          }
        >
          <FormularInsel aktion={sendeMeldung} ohneSkript={tf('ohneSkript')} hinweis={<FormularTestHinweis sprache={sprache} />}>
            <MeldungFormular sprache={sprache} />
          </FormularInsel>
        </Formularblatt>
      </section>
    </Seitenrahmen>
  );
}
