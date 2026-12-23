import { ArrowLeft, Calendar, Clock, Languages, Newspaper } from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { FormularInsel } from '@/components/formular/FormularInsel';
import { FormularTestHinweis } from '@/components/formular/FormularTestHinweis';
import { FormularMosaik } from '@/components/website/formulare/FormularMosaik';
import { Formularblatt, FormularKopf, RUECKWEG } from '@/components/website/formulare/Formularseite';
import { MoscheeAnfrageFormular } from '@/components/website/formulare/MoscheeAnfrageFormular';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { sendeMoscheeAnfrage } from '@/server/actions/formulare/moschee-anfrage';

export const ensureStatic = 'navigation';

/**
 * Nutzen vor dem Formular: vier vorhandene Funktionstexte (`moscheeAnfrage.anforderung`) mit Symbol. Die Texte sind
 * dieselben, die das Formular abfragt; so wird nichts Neues behauptet. Weitere Nutzenpunkte brauchen eigene Texte.
 */
const NUTZEN = [
  { schluessel: 'prayer-times', Icon: Clock },
  { schluessel: 'events', Icon: Calendar },
  { schluessel: 'news', Icon: Newspaper },
  { schluessel: 'multilingual', Icon: Languages },
] as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('moscheeAnfrage');
  return metadatenFuer({ pfad: '/webseite-fuer-moscheen', titel: t('seite.titel'), beschreibung: t('seite.untertitel') });
}

/** Webseite für Moscheen (design/MosqueRequest.dc.html, Blatt S22, B07): Nutzen in vier großen Zeilen, daneben (am Telefon danach) der FormWizard (drei Schritte), Erfolgsbox. */
export default async function WebseiteFuerMoscheenSeite() {
  const sprache = (await getLocale()) as Locale;
  const [t, tf] = await Promise.all([getTranslations('moscheeAnfrage'), getTranslations('formulare')]);
  return (
    <Seitenrahmen bereich="keiner" seite="mosque-request" sprachZiel="/webseite-fuer-moscheen" pfad={[{ label: t('seite.brotkrumen') }]}>
      <FormularKopf
        titel={t('seite.titel')}
        untertitel={t('seite.untertitel')}
        oben={
          <Link href="/" className={RUECKWEG}>
            <ArrowLeft aria-hidden className="size-5" />
            {t('nav.zurueck')}
          </Link>
        }
      />
      <Formularblatt
        links={
          <>
            <ul className="border-b-2 border-tinte">
              {NUTZEN.map(({ schluessel, Icon }) => (
                <li
                  key={schluessel}
                  className="flex min-h-18 items-center gap-4 border-t-2 border-tinte py-4 font-display text-24 leading-tight font-bold"
                >
                  <Icon aria-hidden className="size-8 shrink-0 text-tuerkis" />
                  <span className="min-w-0 text-balance">{t(`anforderung.${schluessel}`)}</span>
                </li>
              ))}
            </ul>
            <FormularMosaik kennung="kontakt" schritte={3} className="mt-4 max-lg:hidden" />
          </>
        }
      >
        <FormularInsel aktion={sendeMoscheeAnfrage} ohneSkript={tf('ohneSkript')} hinweis={<FormularTestHinweis sprache={sprache} />}>
          <MoscheeAnfrageFormular sprache={sprache} />
        </FormularInsel>
      </Formularblatt>
    </Seitenrahmen>
  );
}
