import '@/app/gestaltung/torweg.css';
import { AudioLines, Play, X } from 'lucide-react';
import NextLink from 'next/link';
import { getLocale, getTranslations } from 'next-intl/server';
import { routing, type Locale } from '@/i18n/routing';
import { ablauf, minuten, PRAESENTATION_SPRACHEN } from '@/lib/praesentation/drehbuch';
import { vorfuehrung } from '@/lib/vorfuehrung/modus';

/** Am Telefon öffnet auch der kleine Stern neben dem Gruß die Tafel: Die Wege stehen dort erst hinter dem Tor */
export async function AssistentStern() {
  if (!vorfuehrung()) return null;
  const t = await getTranslations('praesentation.assistent');
  return (
    <button
      type="button"
      popoverTarget="assistent"
      aria-label={t('kicker')}
      className="assistent-stern absolute -top-2.5 right-0 grid size-12 druck cursor-pointer place-items-center md:hidden"
    >
      <span aria-hidden className="grid size-8 place-items-center bg-gold text-tinte sternform">
        <Play className="size-3.5 translate-x-px fill-current" />
      </span>
    </button>
  );
}

/**
 * Assistent der Startseite (ADR 0053 Nr. 9): bietet an, die Website vorzustellen. Ein Knopf neben den Wegen der Startbühne
 * öffnet eine Tafel mit beiden Sprachen (natives `popover`, kein Browser-Programm); ein Klick übergibt an die
 * Selbstpräsentation (`/praesentation?start=de|tr`, Direktstart). Er schwebt nicht über der Seite und meldet sich nicht von
 * selbst. Nur in der Vorführung (ADR 0052): Im echten Betrieb mit Datenbank gibt es ihn nicht. Im Rahmen der Präsentation
 * blendet ihn die Regie aus. Die Präsentation behält die Sprache der Seite für ihre Bedienung; gewählt wird nur die Stimme.
 */
export async function StartAssistent() {
  if (!vorfuehrung()) return null;
  const locale = (await getLocale()) as Locale;
  const [t, ts, sprachnamen] = await Promise.all([
    getTranslations('praesentation.assistent'),
    getTranslations('praesentation.start'),
    getTranslations('sprachwahl'),
  ]);
  const basis = locale === routing.defaultLocale ? '' : `/${locale}`;
  return (
    <div data-assistent>
      <button
        type="button"
        popoverTarget="assistent"
        className="assistent-knopf inline-flex min-h-14 druck cursor-pointer items-center gap-3 text-20 font-bold text-licht-text underline decoration-licht-linie decoration-2 underline-offset-8 hover:decoration-licht-text max-menu:text-18 max-md:min-h-12"
      >
        <span aria-hidden className="grid size-11 place-items-center bg-gold text-tinte sternform max-md:size-10">
          <Play className="size-4 translate-x-px fill-current" />
        </span>
        {t('kicker')}
      </button>
      <div
        id="assistent"
        popover="auto"
        role="dialog"
        aria-labelledby="assistent-titel"
        className="assistent-tafel max-w-assistent flex-col gap-4 rounded-lg bg-gruen-950 p-5 text-weiss shadow-s3"
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id="assistent-titel" className="text-30 leading-tight font-bold text-balance">
            {t('titel')}
          </h2>
          <button
            type="button"
            popoverTarget="assistent"
            popoverTargetAction="hide"
            aria-label={t('schliessen')}
            title={t('schliessen')}
            className="-mt-1 -mr-1 grid size-12 shrink-0 cursor-pointer place-items-center rounded-pill outline-weiss transition-colors duration-(--dauer-rueckmeldung) hover:bg-gruen-800"
          >
            <X aria-hidden className="size-5" />
          </button>
        </div>
        <p className="text-18 leading-snug">{t('text')}</p>
        <p id="assistent-sprache" className="text-18 font-bold">
          {t('waehlen')}
        </p>
        <ul aria-labelledby="assistent-sprache" className="grid grid-cols-2 gap-1.5">
          {PRAESENTATION_SPRACHEN.map((s) => (
            <li key={s} className="contents">
              <NextLink
                href={`${basis}/praesentation?start=${s}`}
                prefetch={false}
                className={`flex min-h-16 druck items-center justify-between gap-2 rounded-md px-4 py-2 text-weiss no-underline outline-weiss transition-colors duration-(--dauer-rueckmeldung) hover:bg-weiss hover:text-tinte max-sm:px-3 ${s === 'tr' ? 'bg-salbei' : 'bg-gruen-700'}`}
              >
                <span className="flex flex-col">
                  <span lang={s} className="text-20 font-bold">
                    {sprachnamen(s)}
                  </span>
                  <span className="text-16 whitespace-nowrap">{ts('minuten', { minuten: minuten(ablauf(s, { vorfuehrung: true })) })}</span>
                </span>
                <Play aria-hidden className="size-6 shrink-0 translate-x-0.5 fill-current max-sm:size-4" />
              </NextLink>
            </li>
          ))}
        </ul>
        <p className="flex items-center gap-2 text-16 text-gruen-100">
          <AudioLines aria-hidden className="size-4 shrink-0" />
          {t('ton')}
        </p>
      </div>
    </div>
  );
}
