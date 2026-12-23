import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { FormularInsel } from '@/components/formular/FormularInsel';
import { FormularTestHinweis } from '@/components/formular/FormularTestHinweis';
import { FormularKopf } from '@/components/website/formulare/Formularseite';
import { Schulsachen } from '@/components/website/formulare/Schultasche';
import { VoranmeldungFormular } from '@/components/website/formulare/VoranmeldungFormular';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import type { Locale } from '@/i18n/routing';
import { funktionAn } from '@/lib/funktionen';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { sendeVoranmeldung } from '@/server/actions/formulare/voranmeldung';

export const ensureStatic = 'navigation';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('seo.voranmeldung');
  return metadatenFuer({ pfad: '/bildung/voranmeldung', titel: t('titel'), beschreibung: t('beschreibung') });
}

/**
 * Schüler-Voranmeldung (design/StudentRegistration.dc.html, Blatt S20, B05): FormWizard in vier Schritten, Warteliste.
 * Mit Schalter `anmeldung_beitrag` das digitale Anmeldeformular in sechs Schritten (ADR 0054) – beim Bau ausgewertet,
 * die Seite bleibt statisch; die Action prüft denselben Schalter je Anfrage. Knapper Kopf, dann nur das Formular (ADR 0055).
 */
export default async function VoranmeldungSeite() {
  const sprache = (await getLocale()) as Locale;
  const [t, tp, tf, beitrag] = await Promise.all([
    getTranslations('voranmeldung'),
    getTranslations('kopf'),
    getTranslations('formulare'),
    funktionAn('anmeldung_beitrag'),
  ]);
  return (
    <Seitenrahmen
      bereich="bildung"
      seite="voranmeldung"
      sprachZiel="/bildung/voranmeldung"
      pfad={[{ label: tp('bildung') }, { label: tp('voranmeldung') }]}
    >
      <FormularKopf
        kennung={t('kennung')}
        titel={t('titel')}
        untertitel={t('untertitel')}
        zierde={<Schulsachen schritte={beitrag ? 6 : 4} />}
        zierdeAbMd
      />
      <div className="mx-auto max-w-(--container-inhalt) px-4 pt-6 pb-abschnitt md:px-8 md:pt-abschnitt">
        <FormularInsel aktion={sendeVoranmeldung} ohneSkript={tf('ohneSkript')} hinweis={<FormularTestHinweis sprache={sprache} />}>
          <VoranmeldungFormular sprache={sprache} beitrag={beitrag} />
        </FormularInsel>
      </div>
    </Seitenrahmen>
  );
}
