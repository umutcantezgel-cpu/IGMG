import { Mail, Phone } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { angabe } from '@/lib/inhalt/platzhalter';
import { telefonHref } from '@/lib/telefon';

/**
 * „Kontakt & Anmeldung“ (design/QuranCourses.dc.html Z36–48) als eine Zeile unter den Kursbüchern: Den Weg zur Anmeldung trägt
 * jedes Buch selbst (Welle 21), hier steht nur noch, wen man fragt – aus den zentralen Kontaktdaten (Seiteninhalt kontakt).
 */
export async function Kurskontakt({ kontakt }: { kontakt: { telefon: string; email: string } }) {
  const t = await getTranslations('korankurse');
  // Telefon nur mit Nummer: Ein Platzhalter der Gemeinde „[…]“ erscheint öffentlich nicht
  const telefon = angabe(kontakt.telefon);
  const telefonZiel = telefonHref(telefon);
  return (
    <section
      aria-labelledby="reg"
      className="flex flex-col gap-x-10 gap-y-2 border-t-2 border-tinte pt-6 lg:flex-row lg:items-center lg:justify-between lg:pt-8"
    >
      <div className="flex max-w-text flex-col gap-1">
        <h2 id="reg" className="text-24 leading-tight font-bold md:text-30">
          {t('kontaktUeberschrift')}
        </h2>
        <p className="text-18 text-pretty text-tinte-2 md:text-20">{t('kontaktText')}</p>
      </div>
      <div className="flex shrink-0 flex-col text-20 md:flex-row md:flex-wrap md:gap-x-10">
        <a href={`mailto:${kontakt.email}`} className={KONTAKT}>
          <Mail aria-hidden className="size-6 shrink-0" />
          <span className="sr-only">{t('email')} </span>
          {kontakt.email}
        </a>
        {telefon && telefonZiel ? (
          <a href={telefonZiel} className={KONTAKT}>
            <Phone aria-hidden className="size-6 shrink-0" />
            <span className="sr-only">{t('telefon')} </span>
            {telefon}
          </a>
        ) : null}
      </div>
    </section>
  );
}

const KONTAKT =
  'inline-flex min-h-14 items-center gap-3 font-bold wrap-anywhere text-gruen-800 underline decoration-minze decoration-2 underline-offset-6 hover:decoration-gruen-800';
