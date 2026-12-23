import { ArrowDown, ArrowLeft, ArrowRight, Calendar, Clock, GraduationCap, HandCoins, Mail, Newspaper } from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { FormularInsel } from '@/components/formular/FormularInsel';
import { FormularTestHinweis } from '@/components/formular/FormularTestHinweis';
import { FormularMosaik } from '@/components/website/formulare/FormularMosaik';
import { Formularblatt, FormularKopf, RUECKWEG } from '@/components/website/formulare/Formularseite';
import { MoscheeAnfrageFormular } from '@/components/website/formulare/MoscheeAnfrageFormular';
import { Film } from '@/components/website/moschee-anfrage/Film';
import { Lichtgruss } from '@/components/website/moschee-anfrage/Lichtgruss';
import { Namensfliesen } from '@/components/website/moschee-anfrage/Namensfliesen';
import { Schaufenster } from '@/components/website/moschee-anfrage/Schaufenster';
import { SechsHimmel } from '@/components/website/moschee-anfrage/SechsHimmel';
import { RaumBand } from '@/components/website/moschee/RaumBand';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { sendeMoscheeAnfrage } from '@/server/actions/formulare/moschee-anfrage';

export const ensureStatic = 'navigation';

/**
 * Funktionen, die diese Website schon hat, mit dem Weg zur echten Seite. Die Texte sind dieselben, die das Formular abfragt
 * (`moscheeAnfrage.anforderung`); Funktionen ohne öffentliche Seite stehen nur im Formular.
 */
const FUNKTIONEN = [
  { schluessel: 'prayer-times', ziel: '/gebetszeiten', Icon: Clock },
  { schluessel: 'events', ziel: '/veranstaltungen', Icon: Calendar },
  { schluessel: 'news', ziel: '/nachrichten', Icon: Newspaper },
  { schluessel: 'education', ziel: '/bildung/korankurse', Icon: GraduationCap },
  { schluessel: 'donations', ziel: '/spenden', Icon: HandCoins },
  { schluessel: 'contact', ziel: '/kontakt', Icon: Mail },
] as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('moscheeAnfrage');
  return metadatenFuer({ pfad: '/webseite-fuer-moscheen', titel: t('seite.titel'), beschreibung: t('seite.untertitel') });
}

/**
 * Webseite für Moscheen (design/MosqueRequest.dc.html, Blatt S22, B07). Die Seite zeigt statt zu versprechen (ADR 0055): die sechs
 * Himmel der Gebetszeiten, Muster aus dem Namen und Schrift aus Licht sind die eingebauten Bauteile selbst, danach die Funktionen
 * mit Weg zur echten Seite und das Formular (FormWizard, drei Schritte, Erfolgsbox).
 */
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
        weiter={
          <a
            href="#anfrage"
            className="inline-flex min-h-14 druck items-center gap-3 rounded-pill bg-licht-knopf px-7 text-20 font-bold text-licht-knopf-text no-underline outline-licht-text transition-colors duration-(--dauer-rueckmeldung) hover:bg-weiss hover:text-tinte max-md:w-full max-md:justify-center"
          >
            {t('schau.zumFormular')}
            <ArrowDown aria-hidden className="size-5" />
          </a>
        }
      />
      <Film />
      <SechsHimmel />
      <Namensfliesen />
      <Lichtgruss />
      <Schaufenster />
      <RaumBand />
      <section aria-labelledby="schau-funktionen" className="bg-sand">
        <div className="mx-auto grid max-w-(--container-inhalt) gap-x-16 gap-y-8 px-4 pt-abschnitt-klein pb-abschnitt md:px-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
          <div className="flex flex-col gap-4 lg:sticky lg:top-10 lg:self-start">
            <h2 id="schau-funktionen" className="text-display-2 font-bold text-balance">
              {t('schau.funktionenTitel')}
            </h2>
            <p className="text-20 leading-einleitung text-pretty text-tinte-2">{t('schau.funktionenText')}</p>
          </div>
          <ul className="border-b-2 border-tinte">
            {FUNKTIONEN.map(({ schluessel, ziel, Icon }) => (
              <li key={schluessel} className="border-t-2 border-tinte">
                <Link
                  href={ziel}
                  className="group flex min-h-20 druck items-center gap-5 py-4 font-display text-24 leading-tight font-bold text-tinte no-underline transition-colors duration-(--dauer-rueckmeldung) hover:bg-tinte hover:text-weiss md:-mx-4 md:px-4 md:text-36"
                >
                  <Icon aria-hidden className="size-9 shrink-0 text-gruen-700 group-hover:text-gold" />
                  <span className="min-w-0 flex-1 text-balance">{t(`anforderung.${schluessel}`)}</span>
                  <ArrowRight aria-hidden className="size-7 shrink-0" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section id="anfrage" aria-labelledby="anfrage-titel" className="scroll-mt-4">
        <Formularblatt
          links={
            <>
              <h2 id="anfrage-titel" className="text-display-1 font-bold text-balance">
                {t('schau.anfrageTitel')}
              </h2>
              <FormularMosaik kennung="kontakt" schritte={3} className="mt-4 max-lg:hidden" />
            </>
          }
        >
          <FormularInsel aktion={sendeMoscheeAnfrage} ohneSkript={tf('ohneSkript')} hinweis={<FormularTestHinweis sprache={sprache} />}>
            <MoscheeAnfrageFormular sprache={sprache} />
          </FormularInsel>
        </Formularblatt>
      </section>
    </Seitenrahmen>
  );
}
