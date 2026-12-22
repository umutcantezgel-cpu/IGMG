import { ArrowLeft, BookOpen, Calendar, Clock, Heart, Info, Mail, MessageSquare, Phone, Users } from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { FormularInsel } from '@/components/formular/FormularInsel';
import { FormularTestHinweis } from '@/components/formular/FormularTestHinweis';
import { FoerdermitgliedKasten } from '@/components/website/formulare/FoerdermitgliedKasten';
import { Bildplatzhalter } from '@/components/website/Bildplatzhalter';
import { MitgliedsantragFormular } from '@/components/website/formulare/MitgliedsantragFormular';
import { PageHeader } from '@/components/website/PageHeader';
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
 * Gemeindekontakt ist nicht mehrsprachig (LB:226, 227, 242). Angaben, die die Gemeinde noch nicht bestätigt hat,
 * erscheinen nicht (MENSCHEN M-011, M-012, M-019): Die Telefonzeile entfällt, solange die Nummer ein Platzhalter „[…]“
 * ist; Bürozeiten und die Karte „Unsere Gemeinde“ (Zahl der Familien) waren Beispielinhalte aus dem Design und
 * erscheinen wieder, sobald `mitglied.fragen.zeiten` bzw. `mitglied.bild.text` mit bestätigtem Text in den
 * Sprachdateien stehen.
 */
const VORTEILE = [
  { Icon: Users, schluessel: 'gemeinschaft' },
  { Icon: BookOpen, schluessel: 'bildung' },
  { Icon: Calendar, schluessel: 'programme' },
  { Icon: Heart, schluessel: 'wachstum' },
] as const;

/**
 * Anmeldung zur Gemeinde (Blatt S21, design/JoinUs.dc.html): drei Schritte, Vorteile und Kontakt daneben. In der Seitenspalte
 * zusätzlich „Fördermitglied der IGMG“ (Plan Marktstart P7) – getrennt von der Anmeldung, weil es ein anderer Verein ist.
 */
export default async function MitgliedWerdenSeite() {
  const sprache = (await getLocale()) as Locale;
  // Telefon und E-Mail aus den Kontaktdaten (Seiteninhalte); Bürozeiten nur mit bestätigtem Text (Tor B/C R-BC-D1, Frage 4)
  const [t, tf, kontakt] = await Promise.all([getTranslations('mitglied'), getTranslations('formulare'), ladeSeiteninhalt('kontakt')]);
  const nummer = angabe(kontakt.telefon);
  const telefon = telefonHref(nummer);
  return (
    <Seitenrahmen bereich="keiner" seite="mitglied-werden" sprachZiel="/mitglied-werden" pfad={[{ label: t('brotkrume') }]}>
      <PageHeader kennung={t('kennung')} titel={t('titel')} untertitel={t('untertitel')} />
      <div className="mx-auto flex w-full max-w-(--container-inhalt) flex-col gap-6 px-4 pt-4 pb-abschnitt md:px-8 md:pt-8">
        <Link
          href="/"
          className="inline-flex min-h-12 items-center gap-2 self-start font-bold text-gruen-700 underline underline-offset-4 transition duration-(--dauer-rueckmeldung) hover:text-gruen-800"
        >
          <ArrowLeft aria-hidden="true" className="size-5" />
          {t('zurueck')}
        </Link>
        <div className="grid gap-8 lg:grid-cols-3 lg:items-start">
          <div className="flex min-w-0 flex-col gap-4 lg:col-span-2">
            <h2 className="flex items-center gap-2.5 text-display-2 text-gruen-800">
              <MessageSquare aria-hidden="true" className="size-7 shrink-0 text-gruen-700" />
              {t('formularTitel')}
            </h2>
            <FormularInsel aktion={sendeMitgliedsantrag} ohneSkript={tf('ohneSkript')} hinweis={<FormularTestHinweis sprache={sprache} />}>
              <MitgliedsantragFormular sprache={sprache} />
            </FormularInsel>
          </div>
          <aside className="flex min-w-0 flex-col gap-6">
            <section aria-labelledby="mitglied-vorteile" className="flex flex-col gap-4 rounded-lg border border-linie bg-weiss p-6">
              <h2 id="mitglied-vorteile" className="flex items-center gap-2.5 text-24 leading-ueberschrift">
                <Heart aria-hidden="true" className="size-6 shrink-0 text-gruen-700" />
                {t('vorteile.titel')}
              </h2>
              <ul className="m-0 flex list-none flex-col gap-4 p-0">
                {VORTEILE.map(({ Icon, schluessel }) => (
                  <li key={schluessel} className="flex items-start gap-3">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-gruen-50 text-gruen-800">
                      <Icon aria-hidden="true" className="size-5" />
                    </span>
                    <div className="flex min-w-0 flex-col">
                      <h3 className="text-18 font-bold">{t(`vorteile.${schluessel}.titel`)}</h3>
                      <p className="text-16 text-tinte-2">{t(`vorteile.${schluessel}.text`)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
            <FoerdermitgliedKasten />
            <section aria-labelledby="mitglied-fragen" className="flex flex-col gap-3 rounded-lg bg-gruen-950 p-6 text-weiss">
              <h2 id="mitglied-fragen" className="flex items-center gap-2.5 text-24 leading-ueberschrift">
                <Info aria-hidden="true" className="size-6 shrink-0 text-gruen-100" />
                {t('fragen.titel')}
              </h2>
              <p className="text-gruen-100">{t('fragen.text')}</p>
              {nummer ? (
                <span className="flex items-center gap-2.5">
                  <Phone aria-hidden="true" className="size-5 shrink-0" />
                  {telefon ? (
                    <a
                      href={telefon}
                      className="inline-flex min-h-12 items-center text-weiss underline underline-offset-3 transition duration-(--dauer-rueckmeldung) hover:text-gruen-100"
                    >
                      {nummer}
                    </a>
                  ) : (
                    nummer
                  )}
                </span>
              ) : null}
              <span className="flex items-center gap-2.5">
                <Mail aria-hidden="true" className="size-5 shrink-0" />
                <a
                  href={`mailto:${kontakt.email}`}
                  className="inline-flex min-h-12 min-w-0 items-center wrap-anywhere text-weiss underline underline-offset-3 transition duration-(--dauer-rueckmeldung) hover:text-gruen-100"
                >
                  {kontakt.email}
                </a>
              </span>
              {t.has('fragen.zeiten') ? (
                <span className="flex items-start gap-2.5">
                  <Clock aria-hidden="true" className="mt-1 size-5 shrink-0" />
                  <span>{t('fragen.zeiten')}</span>
                </span>
              ) : null}
              <Link
                href="/kontakt"
                className="mt-1 inline-flex min-h-12 druck items-center gap-2 self-start rounded-pill bg-weiss px-5 font-bold text-gruen-950 no-underline transition duration-(--dauer-rueckmeldung) hover:bg-gruen-50 hover:text-gruen-950"
              >
                <MessageSquare aria-hidden="true" className="size-5" />
                {t('fragen.nachricht')}
              </Link>
            </section>
            {t.has('bild.text') ? (
              <section className="flex flex-col overflow-hidden rounded-lg border border-linie bg-weiss">
                <Bildplatzhalter beschriftung={t('bild.foto')} className="h-40 border-b border-linie" />
                <div className="flex flex-col gap-1 p-5">
                  <h2 className="text-20 font-bold">{t('bild.titel')}</h2>
                  <p className="text-16 text-tinte-2">{t('bild.text')}</p>
                </div>
              </section>
            ) : null}
          </aside>
        </div>
      </div>
    </Seitenrahmen>
  );
}
