import { ArrowRight, Mail, MapPin, Phone } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { zielFuer } from '@/components/website/CourseCard';
import { Text } from '@/components/website/Text';
import { Link } from '@/i18n/link';
import type { Sprache } from '@/lib/i18n/inhalt';
import { angabe } from '@/lib/inhalt/platzhalter';
import { telefonHref } from '@/lib/telefon';
import type { KursDaten } from '@/server/queries/kurse';

/**
 * Abschnitt „Jetzt anmelden“ (design/QuranCourses.dc.html Z36–48, Blatt S19 Abschnitt 4) als ganze Fläche: links die offenen
 * Kurse als große Zeilen (abgeleitet aus dem Anmeldeweg), rechts der Kontakt aus den zentralen Kontaktdaten (Seiteninhalt
 * kontakt). H-B14: Der Status der offenen Kurse nennt dieselben Worte wie das Register; Beschriftungen („Telefon:“,
 * „E-Mail:“) stehen außerhalb des Links. Die Voranmeldung übergibt den Kurs (F-44, `zielFuer`).
 */
export async function AnmeldeKarte({
  kurse,
  kontakt,
  sprache,
}: {
  kurse: KursDaten[];
  kontakt: { telefon: string; email: string };
  sprache: Sprache;
}) {
  const t = await getTranslations('korankurse');
  const tk = await getTranslations('kurskarte');
  const offen = kurse.flatMap((kurs) => {
    const ziel = zielFuer(kurs.anmeldeweg, kurs.slug);
    return ziel ? [{ kurs, ziel }] : [];
  });
  // Telefonzeile nur mit Nummer: Ein Platzhalter der Gemeinde „[…]“ erscheint öffentlich nicht
  const telefon = angabe(kontakt.telefon);
  const telefonZiel = telefonHref(telefon);

  return (
    <section aria-labelledby="reg" className="bg-zypresse text-weiss">
      <div className="mx-auto grid max-w-(--container-inhalt) gap-x-16 gap-y-8 px-4 py-abschnitt md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:gap-x-10 md:gap-y-12 md:px-8 lg:gap-x-16">
        <div className="flex flex-col gap-4">
          <h2 id="reg" className="text-display-1">
            {t('anmeldungUeberschrift')}
          </h2>
          <p className="max-w-text text-18 leading-normal text-pretty md:text-20 md:leading-einleitung">{t('anmeldungText')}</p>
          <h3 className="mt-4 text-24">{t('verfuegbar')}</h3>
          {offen.length ? (
            <ul className="border-b-2 border-weiss">
              {offen.map(({ kurs, ziel }) => {
                const Icon = kurs.anmeldeweg === 'join' ? MapPin : ArrowRight;
                return (
                  <li key={kurs.id} className="border-t-2 border-weiss">
                    <Link
                      href={ziel}
                      className="group flex min-h-20 druck items-center justify-between gap-5 py-4 text-weiss no-underline outline-weiss transition-colors duration-(--dauer-rueckmeldung) hover:bg-weiss hover:text-tinte md:-mx-4 md:px-4"
                    >
                      <span className="flex flex-col gap-1">
                        <Text
                          feld={kurs.titel}
                          sprache={sprache}
                          als="strong"
                          className="font-display text-24 leading-tight text-balance lg:text-36"
                        />
                        <span className="text-18">
                          {kurs.anmeldeweg === 'join' ? tk('statusKeineAnmeldung') : tk('statusVoranmeldung')}
                        </span>
                      </span>
                      <span className="flex size-14 shrink-0 items-center justify-center rounded-pill bg-gold text-tinte">
                        <Icon aria-hidden className="size-7" />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-20">{t('keineVerfuegbar')}</p>
          )}
        </div>
        <div className="flex flex-col items-start gap-4 md:pt-6">
          <h3 className="text-30">{t('kontaktUeberschrift')}</h3>
          <p className="max-w-text text-18 leading-normal text-pretty md:text-20 md:leading-einleitung">{t('kontaktText')}</p>
          <div className="flex flex-col text-20">
            {telefon ? (
              <p className="flex min-h-12 flex-wrap items-center gap-x-3">
                <Phone aria-hidden className="size-6 shrink-0" />
                {t('telefon')}
                {telefonZiel ? (
                  <a href={telefonZiel} className={KONTAKT}>
                    {telefon}
                  </a>
                ) : (
                  <span>{telefon}</span>
                )}
              </p>
            ) : null}
            <p className="flex min-h-12 flex-wrap items-center gap-x-3">
              <Mail aria-hidden className="size-6 shrink-0" />
              {t('email')}
              <a href={`mailto:${kontakt.email}`} className={KONTAKT}>
                {kontakt.email}
              </a>
            </p>
          </div>
          <Link
            href="/kontakt"
            className="inline-flex min-h-14 druck items-center justify-center gap-3 rounded-pill border-2 border-weiss px-7 text-20 font-bold text-weiss no-underline outline-weiss transition duration-(--dauer-rueckmeldung) hover:bg-weiss hover:text-tinte"
          >
            {t('kontaktKnopf')}
            <ArrowRight aria-hidden className="size-5" />
          </Link>
        </div>
      </div>
    </section>
  );
}

const KONTAKT =
  'inline-flex min-h-12 items-center font-bold wrap-anywhere text-weiss underline decoration-gold decoration-2 underline-offset-6 outline-weiss hover:text-weiss hover:decoration-weiss';
