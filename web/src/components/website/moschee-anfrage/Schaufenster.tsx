import '@/app/gestaltung/raum.css';
import { getTranslations } from 'next-intl/server';
import telefonbilder from './telefonbilder.json';

/** Motive mit Telefonfassung (780 × 1400, hochkant); die Liste schreibt `scripts/schau-aufnehmen.mjs`. Fehlt eine, bleibt es beim Querbild. */
const TELEFON: readonly string[] = telefonbilder;

/** Aufnahmen mit Beispieldaten (`scripts/schau-aufnehmen.mjs`), 1600 × 1000 und 800 × 500 */
const BILDER = ['tabelle', 'planer', 'aushang', 'anzeige', 'eltern', 'uebersicht'] as const;

/**
 * Ein Blick hinter die Anmeldung: sechs echte Bildschirme als große Tafeln zum Wischen. Bilder ohne `next/image`, damit die
 * Reihe kein Browser-Code braucht; sie laden erst in der Nähe.
 */
export async function Schaufenster() {
  const t = await getTranslations('moscheeAnfrage.schau');
  return (
    <section aria-labelledby="schau-innen" className="goldbuehne py-abschnitt text-tinte">
      <div className="mx-auto grid max-w-(--container-inhalt) items-end gap-x-16 gap-y-5 px-4 md:px-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <h2 id="schau-innen" className="text-display-1 font-bold text-balance">
          {t('innenTitel')}
        </h2>
        <p className="max-w-text text-20 leading-einleitung text-pretty">{t('innenText')}</p>
      </div>
      <ul
        tabIndex={0}
        aria-labelledby="schau-innen"
        className="schaufenster mt-10 flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4 outline-tinte md:mt-14 md:gap-8"
      >
        {BILDER.map((id) => (
          <li key={id} className="flex w-[min(88vw,64rem)] shrink-0 snap-center flex-col gap-5">
            <picture>
              {TELEFON.includes(id) ? (
                <source media="(width < 48rem)" srcSet={`/bilder/schau/${id}-telefon.webp`} width={780} height={1400} />
              ) : null}
              <img
                src={`/bilder/schau/${id}-1600.webp`}
                srcSet={`/bilder/schau/${id}-800.webp 800w, /bilder/schau/${id}-1600.webp 1600w`}
                sizes="(min-width: 73rem) 64rem, 88vw"
                width={1600}
                height={1000}
                loading="lazy"
                decoding="async"
                alt={t(`innen.${id}.bild`)}
                className="block h-auto w-full rounded-lg border-6 border-(--tag-tinte) bg-(--tag-papier) md:border-10"
              />
            </picture>
            <div className="grid gap-x-10 gap-y-1 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
              <h3 className="text-24 leading-tight font-bold text-balance md:text-36">{t(`innen.${id}.titel`)}</h3>
              <p className="text-18 leading-snug text-pretty md:text-20">{t(`innen.${id}.text`)}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
