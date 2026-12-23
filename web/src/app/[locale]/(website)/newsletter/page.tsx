import '@/app/gestaltung/post.css';
import { Check, LockKeyhole } from 'lucide-react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import { FormularInsel } from '@/components/formular/FormularInsel';
import { FormularTestHinweis } from '@/components/formular/FormularTestHinweis';
import { Formularblatt, FormularKopf } from '@/components/website/formulare/Formularseite';
import { NewsletterFormular } from '@/components/website/newsletter/NewsletterFormular';
import { NewsletterMeldung } from '@/components/website/newsletter/NewsletterMeldung';
import { Postumschlag } from '@/components/website/newsletter/Post';
import { DreiBriefe } from '@/components/website/formulare/Zierden';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import type { Locale } from '@/i18n/routing';
import { funktionAn } from '@/lib/funktionen';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { meldeNewsletterAn } from '@/server/actions/formulare/newsletter';

export const ensureStatic = 'navigation';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('newsletter');
  return metadatenFuer({ pfad: '/newsletter', titel: t('titel'), beschreibung: t('metaBeschreibung') });
}

/**
 * Newsletter (AUFTRAG 3.10, K-B): Anmeldung mit Double-Opt-in als öffentliches Formular (E-028: Felder vom Server,
 * FormularInsel, ALTCHA, Honigtopf, Ratenbegrenzung). Die Meldungen nach Bestätigen/Abmelden zeigt eine kleine Insel
 * aus dem Anker. Statisch; ohne Funktionsschalter „newsletter“ (zur Bauzeit) gibt es die Seite nicht.
 */
export default async function NewsletterSeite() {
  if (!(await funktionAn('newsletter'))) notFound();
  const sprache = (await getLocale()) as Locale;
  const [t, tf] = await Promise.all([getTranslations('newsletter'), getTranslations('formulare')]);
  const liste = (k: 'info' | 'daten') => (['eins', 'zwei', 'drei'] as const).map((s) => t(`${k}.${s}`));
  return (
    <Seitenrahmen bereich="moschee" seite="newsletter" sprachZiel="/newsletter" pfad={[{ label: t('titel') }]}>
      <FormularKopf kennung={t('kennung')} titel={t('titel')} untertitel={t('untertitel')} zierde={<DreiBriefe />} />
      {/* Nur nach Bestätigen oder Abmelden gefüllt; leer nimmt die Zeile keinen Platz ein */}
      <div className="mx-auto max-w-(--container-inhalt) px-4 not-empty:pt-8 md:px-8">
        <NewsletterMeldung
          texte={{ bestaetigt: t('meldung.bestaetigt'), abgemeldet: t('meldung.abgemeldet'), ungueltig: t('meldung.ungueltig') }}
        />
      </div>
      <section id="anmelden" aria-labelledby="newsletter-formular" className="post scroll-mt-6">
        <Formularblatt
          links={
            <>
              <h2 id="newsletter-formular" className="text-display-2 text-balance">
                {t('formularTitel')}
              </h2>
              <p className="max-w-einleitung text-20 leading-einleitung text-pretty text-tinte-2">{t('formularEinleitung')}</p>
              <Postumschlag absender={t('absender')} className="post-links mt-6 -rotate-2 max-lg:hidden" />
            </>
          }
        >
          <FormularInsel aktion={meldeNewsletterAn} ohneSkript={tf('ohneSkript')} hinweis={<FormularTestHinweis sprache={sprache} />}>
            <NewsletterFormular sprache={sprache} />
          </FormularInsel>
        </Formularblatt>
      </section>
      {/* Ein Band über die ganze Breite; darunter bleibt Papier für die Zacken des Fußes */}
      <div className="mb-abschnitt-klein bg-zypresse text-weiss">
        <div className="mx-auto grid max-w-(--container-inhalt) gap-x-16 gap-y-12 px-4 py-10 md:grid-cols-2 md:px-8 md:py-20">
          {(
            [
              ['info', Check],
              ['daten', LockKeyhole],
            ] as const
          ).map(([k, Icon]) => (
            <section key={k} aria-labelledby={`newsletter-${k}`} className="flex flex-col gap-5">
              <h2 id={`newsletter-${k}`} className="text-display-2">
                {t(`${k}.titel`)}
              </h2>
              <ul className="border-t-2 border-weiss">
                {liste(k).map((p) => (
                  <li key={p} className="flex items-start gap-3 border-b border-weiss/40 py-4 text-20 leading-snug text-pretty">
                    <Icon aria-hidden className="mt-0.5 size-6 shrink-0 text-gold" />
                    {p}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </Seitenrahmen>
  );
}
