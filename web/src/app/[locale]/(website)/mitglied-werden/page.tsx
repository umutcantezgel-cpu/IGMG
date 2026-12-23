import { ArrowLeft, Clock, Mail, MessageSquare, Phone } from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { FormularInsel } from '@/components/formular/FormularInsel';
import { FormularTestHinweis } from '@/components/formular/FormularTestHinweis';
import { FoerdermitgliedKasten } from '@/components/website/formulare/FoerdermitgliedKasten';
import { Bildplatzhalter } from '@/components/website/Bildplatzhalter';
import { FormularMosaik } from '@/components/website/formulare/FormularMosaik';
import { Formularblatt, FormularKopf, RUECKWEG } from '@/components/website/formulare/Formularseite';
import { MitgliedsantragFormular } from '@/components/website/formulare/MitgliedsantragFormular';
import { Safteppich, Teppichrolle } from '@/components/website/formulare/Safteppich';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { angabe } from '@/lib/inhalt/platzhalter';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { telefonHref } from '@/lib/telefon';
import { sendeMitgliedsantrag } from '@/server/actions/formulare/mitgliedsantrag';
import { ladeSeiteninhalt } from '@/server/queries/seiteninhalte';

export const ensureStatic = 'navigation';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('seo.mitgliedWerden');
  return metadatenFuer({ pfad: '/mitglied-werden', titel: t('titel'), beschreibung: t('beschreibung') });
}

/**
 * Anmeldung zur Gemeinde (Blatt S21, design/JoinUs.dc.html): knapper Kopf, dann sofort das Formular in drei Schritten mit
 * dem Kontakt für Fragen daneben (am Telefon danach). Vorteile als Reihenteppich, in dem ein Platz frei ist, zuletzt
 * „Fördermitglied der IGMG“ (Plan Marktstart P7) – getrennt von der Anmeldung, weil es ein anderer Verein ist.
 *
 * Gemeindekontakt ist nicht mehrsprachig (LB:226, 227, 242). Angaben, die die Gemeinde noch nicht bestätigt hat,
 * erscheinen nicht (MENSCHEN M-011, M-012, M-019): Die Telefonzeile entfällt, solange die Nummer ein Platzhalter „[…]“
 * ist; Bürozeiten und die Karte „Unsere Gemeinde“ (Zahl der Familien) waren Beispielinhalte aus dem Design und
 * erscheinen wieder, sobald `mitglied.fragen.zeiten` bzw. `mitglied.bild.text` mit bestätigtem Text in den
 * Sprachdateien stehen.
 */
export default async function MitgliedWerdenSeite() {
  const sprache = (await getLocale()) as Locale;
  // Telefon und E-Mail aus den Kontaktdaten (Seiteninhalte); Bürozeiten nur mit bestätigtem Text (Tor B/C R-BC-D1, Frage 4)
  const [t, tf, kontakt] = await Promise.all([getTranslations('mitglied'), getTranslations('formulare'), ladeSeiteninhalt('kontakt')]);
  const nummer = angabe(kontakt.telefon);
  const telefon = telefonHref(nummer);
  return (
    <Seitenrahmen bereich="keiner" seite="mitglied-werden" sprachZiel="/mitglied-werden" pfad={[{ label: t('brotkrume') }]}>
      <FormularKopf
        kennung={t('kennung')}
        titel={t('titel')}
        untertitel={t('untertitel')}
        zierde={<Teppichrolle />}
        oben={
          <Link href="/" className={RUECKWEG}>
            <ArrowLeft aria-hidden="true" className="size-5" />
            {t('zurueck')}
          </Link>
        }
      />
      <Formularblatt
        links={
          <>
            <h2 id="mitglied-anmeldung" className="scroll-mt-10 text-display-2 text-balance">
              {t('formularTitel')}
            </h2>
            {/* Telefon: die Wand als Band zwischen Kopf und Formular */}
            <div className="mt-4 max-md:order-first max-md:-mx-4 max-md:-mt-abschnitt max-md:mb-4 max-md:h-40 max-md:overflow-clip md:max-lg:hidden">
              <FormularMosaik
                kennung="meldung"
                schritte={3}
                className="max-md:-mt-[69vw] max-md:-ml-[40%] max-md:w-[180%] max-md:max-w-none max-md:rounded-none"
              />
            </div>
          </>
        }
        danach={
          <section aria-labelledby="mitglied-fragen" className="flex flex-col items-start gap-3 border-t-2 border-tinte pt-5 lg:mt-8">
            <h2 id="mitglied-fragen" className="text-30 leading-tight">
              {t('fragen.titel')}
            </h2>
            <p className="text-18 text-pretty text-tinte-2">{t('fragen.text')}</p>
            {nummer ? (
              <span className="flex min-h-12 items-center gap-3 text-20">
                <Phone aria-hidden="true" className="size-6 shrink-0 text-gruen-700" />
                {telefon ? (
                  <a href={telefon} className={KONTAKT}>
                    {nummer}
                  </a>
                ) : (
                  nummer
                )}
              </span>
            ) : null}
            <span className="flex min-h-12 max-w-full items-center gap-3 text-20">
              <Mail aria-hidden="true" className="size-6 shrink-0 text-gruen-700" />
              <a href={`mailto:${kontakt.email}`} className={KONTAKT}>
                {kontakt.email}
              </a>
            </span>
            {t.has('fragen.zeiten') ? (
              <span className="flex items-start gap-3 text-18">
                <Clock aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-gruen-700" />
                <span>{t('fragen.zeiten')}</span>
              </span>
            ) : null}
            <Link
              href="/kontakt"
              className="mt-2 inline-flex min-h-14 druck items-center gap-3 rounded-pill border-2 border-tinte px-6 text-20 font-bold text-tinte no-underline transition duration-(--dauer-rueckmeldung) hover:bg-tinte hover:text-weiss max-md:w-full max-md:justify-center"
            >
              <MessageSquare aria-hidden="true" className="size-5" />
              {t('fragen.nachricht')}
            </Link>
          </section>
        }
      >
        <FormularInsel aktion={sendeMitgliedsantrag} ohneSkript={tf('ohneSkript')} hinweis={<FormularTestHinweis sprache={sprache} />}>
          <MitgliedsantragFormular sprache={sprache} />
        </FormularInsel>
      </Formularblatt>

      {/* Was die Gemeinde bietet: die eine laute Fläche der Seite, erst nach dem Formular */}
      <section aria-labelledby="mitglied-vorteile" className="overflow-clip bg-gruen-950 text-weiss">
        <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-8 py-abschnitt md:gap-10 md:px-8">
          <h2 id="mitglied-vorteile" className="text-display-1 max-md:px-4">
            {t('vorteile.titel')}
          </h2>
          <Safteppich titelId="mitglied-vorteile" ziel="#mitglied-anmeldung" />
          <p className="max-w-text text-18 text-pretty text-gruen-100 max-md:px-4">{t('vorteile.saf')}</p>
        </div>
      </section>

      <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-abschnitt px-4 py-abschnitt md:px-8">
        <FoerdermitgliedKasten />
        {t.has('bild.text') ? (
          <section className="flex max-w-text flex-col gap-4">
            <Bildplatzhalter beschriftung={t('bild.foto')} className="h-60 rounded-lg" />
            <h2 className="text-30">{t('bild.titel')}</h2>
            <p className="text-18 text-tinte-2">{t('bild.text')}</p>
          </section>
        ) : null}
      </div>
    </Seitenrahmen>
  );
}

const KONTAKT =
  'inline-flex min-h-12 min-w-0 items-center font-bold wrap-anywhere text-tinte underline decoration-gold decoration-2 underline-offset-6 hover:text-gruen-700';
