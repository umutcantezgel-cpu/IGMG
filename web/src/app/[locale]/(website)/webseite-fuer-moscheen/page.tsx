import { ArrowRight } from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { FormularInsel } from '@/components/formular/FormularInsel';
import { FormularTestHinweis } from '@/components/formular/FormularTestHinweis';
import { FormularMosaik } from '@/components/website/formulare/FormularMosaik';
import { Formularblatt } from '@/components/website/formulare/Formularseite';
import { MoscheeAnfrageFormular } from '@/components/website/formulare/MoscheeAnfrageFormular';
import { Entwurfsblatt } from '@/components/website/moschee-anfrage/Entwurfsblatt';
import { Film } from '@/components/website/moschee-anfrage/Film';
import { Modell } from '@/components/website/moschee-anfrage/Modell';
import { Lichtgruss } from '@/components/website/moschee-anfrage/Lichtgruss';
import { Namensfliesen } from '@/components/website/moschee-anfrage/Namensfliesen';
import { Schaufenster } from '@/components/website/moschee-anfrage/Schaufenster';
import { SechsHimmel } from '@/components/website/moschee-anfrage/SechsHimmel';
import { Ding } from '@/components/website/ornament/Dinge';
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
  { schluessel: 'prayer-times', ziel: '/gebetszeiten', ding: 'uhr' },
  { schluessel: 'events', ziel: '/veranstaltungen', ding: 'kalender' },
  { schluessel: 'news', ziel: '/nachrichten', ding: 'handschrift' },
  { schluessel: 'education', ziel: '/bildung/korankurse', ding: 'buch' },
  { schluessel: 'donations', ziel: '/spenden', ding: 'sadakastein' },
  { schluessel: 'contact', ziel: '/kontakt', ding: 'brief' },
] as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('moscheeAnfrage');
  return metadatenFuer({ pfad: '/webseite-fuer-moscheen', titel: t('seite.titel'), beschreibung: t('seite.untertitel') });
}

/**
 * Webseite für Moscheen (design/MosqueRequest.dc.html, Blatt S22, B07). Die Seite zeigt statt zu versprechen (ADR 0055): Oben entsteht aus
 * dem Namen der eigenen Moschee ein Entwurf (`Modell`), der sich verschicken und gleich anfragen lässt; dann liegt er als Blatt vor dem
 * Formular (`Entwurfsblatt`). Darunter die sechs
 * Himmel der Gebetszeiten, Muster aus dem Namen und Schrift aus Licht sind die eingebauten Bauteile selbst, danach die Funktionen
 * mit Weg zur echten Seite und das Formular (FormWizard, drei Schritte, Erfolgsbox). Laut ist nur das goldene Schaufenster mit den
 * echten Bildschirmen; die übrigen Abschnitte stehen ruhig auf Papier und Sand (Welle 21).
 */
export default async function WebseiteFuerMoscheenSeite() {
  const sprache = (await getLocale()) as Locale;
  const [t, tf] = await Promise.all([getTranslations('moscheeAnfrage'), getTranslations('formulare')]);
  return (
    <Seitenrahmen bereich="keiner" seite="mosque-request" sprachZiel="/webseite-fuer-moscheen" pfad={[{ label: t('seite.brotkrumen') }]}>
      <Modell />
      <Film />
      <SechsHimmel />
      <Namensfliesen />
      <Lichtgruss />
      <Schaufenster />
      <section aria-labelledby="schau-funktionen" className="bg-sand">
        <div className="mx-auto grid max-w-(--container-inhalt) gap-x-16 gap-y-8 px-4 pt-abschnitt-klein pb-abschnitt md:px-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
          <div className="flex flex-col gap-4 lg:sticky lg:top-10 lg:self-start">
            <h2 id="schau-funktionen" className="text-display-2 font-bold text-balance">
              {t('schau.funktionenTitel')}
            </h2>
            <p className="text-20 leading-einleitung text-pretty text-tinte-2">{t('schau.funktionenText')}</p>
          </div>
          <ul className="border-b-2 border-tinte">
            {FUNKTIONEN.map(({ schluessel, ziel, ding }) => (
              <li key={schluessel} className="border-t-2 border-tinte">
                <Link
                  href={ziel}
                  className="flex min-h-20 druck items-center gap-5 py-3 font-display text-24 leading-tight font-bold text-tinte no-underline transition-colors duration-(--dauer-rueckmeldung) hover:bg-gruen-950 hover:text-weiss md:-mx-4 md:px-4 md:text-36"
                >
                  <Ding name={ding} className="size-11 shrink-0 md:size-14" />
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
              <Entwurfsblatt titel={t('modell.ihrEntwurf')} aendern={t('modell.aendern')}>
                <FormularMosaik kennung="kontakt" schritte={3} className="mt-4 max-lg:hidden" />
              </Entwurfsblatt>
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
