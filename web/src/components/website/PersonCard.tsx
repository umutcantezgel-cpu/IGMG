import { Mail, Phone } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import type { CSSProperties } from 'react';
import type { Mehrsprachig } from '@/lib/db/schema/typen';
import type { Sprache } from '@/lib/i18n/inhalt';
import { angabe } from '@/lib/inhalt/platzhalter';
import { cn } from '@/lib/utils';
import { textMitSprache } from './Text';

/** Angaben zu einer Person; mehrsprachige Texte mit sichtbarem Rückfall auf Deutsch (K-02). */
export type PersonKarte = {
  name: string;
  /** Funktion, z. B. im aktuellen Vorstand. */
  funktion?: Mehrsprachig;
  /** Rollenzeile als fertiger Text, z. B. „Aktueller Vorsitzender“ (Chronik). Hat Vorrang vor `funktion`. */
  rolle?: string;
  /** Jahr des Amtsbeginns: „Seit …“. */
  seit?: string;
  /** Zeitraum, z. B. „1978–1979“ oder „2025 – Heute“. */
  zeitraum?: string;
  /** Laufende Amtszeit: Zeitraum und Balken in Koralle. */
  aktuell?: boolean;
  /** Lage des Balkens auf der gemeinsamen Achse der Amtszeiten (0…1). */
  strecke?: { anfang: number; laenge: number } | null;
  /** Aufgaben (Vorstand) oder Errungenschaften (Chronik). */
  liste?: Mehrsprachig[];
  email?: string;
  /** Wird nur zusammen mit einer E-Mail-Adresse angezeigt (Design). */
  telefon?: string;
};

/**
 * Eine Person als Zeile eines Registers (ADR 0055, vorher Karte C10). Varianten: board (das Amt groß, Aufgaben, E-Mail)
 * und leader (Zeitraum groß, Errungenschaften, darüber der Balken der Amtszeit auf der Achse, die alle Zeilen teilen).
 * Server-Komponente ohne Interaktion außer dem Mail-Link. Platzhalter „[…]“ erscheinen nicht (`angabe`): Fehlt der Name,
 * trägt das Amt die Hauptzeile (dann nicht noch einmal darunter); fehlt die Telefonnummer, entfällt ihre Zeile. Ohne Namen
 * und ohne Amt gibt es keine Zeile. Farbe und Linien erbt die Zeile von ihrer Fläche (`currentColor`).
 */
export async function PersonCard({ person, variante, sprache }: { person: PersonKarte; variante: 'board' | 'leader'; sprache: Sprache }) {
  const t = await getTranslations('personCard');
  const funktion = person.funktion ? textMitSprache(person.funktion, sprache) : null;
  const rolle = person.rolle ?? funktion?.text ?? '';
  const rollenSprache = person.rolle ? undefined : funktion?.lang;
  const eintraege = (person.liste ?? []).map((e) => textMitSprache(e, sprache));
  const name = angabe(person.name);
  const telefon = angabe(person.telefon);
  const leader = variante === 'leader';
  // Hauptzeile: der Name, sonst das Amt (mit seiner Sprachkennung, falls es auf Deutsch zurückfällt)
  const titel = name ?? rolle;
  if (!titel) return null;

  // Chronik ohne Namen: Die Rolle ist in jeder Zeile gleich – sie steht leise neben dem Zeitraum, die Arbeit trägt die Zeile
  const leise = leader && !name;

  const kopf = (
    <div className={cn('flex flex-col gap-1', leise && 'max-lg:self-center max-lg:justify-self-end max-lg:text-right')}>
      <h3
        lang={name ? undefined : rollenSprache}
        className={cn(
          'text-balance break-words',
          leise
            ? 'font-text text-16 leading-tight font-normal tracking-normal text-tinte-2 md:text-18'
            : cn('font-bold', leader ? 'text-24 leading-snug md:text-30' : 'text-display-2'),
        )}
      >
        {titel}
      </h3>
      {name && rolle ? (
        <p lang={rollenSprache} className={cn('font-medium', leader ? 'text-18' : 'text-24 leading-tight')}>
          {rolle}
        </p>
      ) : null}
    </div>
  );
  const liste =
    eintraege.length > 0 ? (
      <>
        <h4 className="sr-only">{leader ? t('errungenschaften') : t('aufgaben')}</h4>
        {/* Trennpunkte vor jedem Eintrag; am Zeilenanfang liegen sie außerhalb und sind abgeschnitten */}
        <div className="overflow-clip">
          <ul
            className={cn('-ml-6 flex flex-wrap', leader ? 'text-18 leading-snug md:text-20 md:leading-normal' : 'text-18 leading-normal')}
          >
            {eintraege.map((e, i) => (
              <li key={i} lang={e.lang} className="relative pl-6 before:absolute before:left-2.5 before:font-bold before:content-['·']">
                {e.text}
              </li>
            ))}
          </ul>
        </div>
      </>
    ) : null;

  if (leader) {
    return (
      <article
        data-variante={variante}
        className={cn(
          'relative grid gap-x-10 gap-y-2.5 border-t-2 border-linie pt-6 pb-8 md:pt-8 md:pb-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:grid-rows-[auto_1fr] lg:gap-y-2',
          leise && 'max-lg:grid-cols-[auto_minmax(0,1fr)]',
        )}
      >
        {person.strecke ? (
          <span
            aria-hidden
            className={cn('absolute -top-1.75 h-3 rounded-pill', person.aktuell ? 'bg-koralle' : 'bg-kobalt')}
            style={{ left: `${person.strecke.anfang * 100}%`, width: `${person.strecke.laenge * 100}%` } as CSSProperties}
          />
        ) : null}
        {person.zeitraum ? (
          <p
            className={cn(
              'zeit text-display-2 leading-none! font-bold whitespace-nowrap lg:row-span-2 lg:text-[clamp(3rem,4.2vw,4rem)]',
              person.aktuell && 'text-koralle',
            )}
          >
            {person.zeitraum}
          </p>
        ) : null}
        {kopf}
        {liste ? <div className={cn('min-w-0 lg:col-start-2', leise && 'max-lg:col-span-2')}>{liste}</div> : null}
      </article>
    );
  }

  return (
    <article
      data-variante={variante}
      className="grid items-baseline gap-x-10 gap-y-3 border-t-2 border-current py-7 md:py-9 lg:grid-cols-[minmax(0,2fr)_minmax(0,6fr)_minmax(0,4fr)]"
    >
      {person.seit ? (
        <p className="zeit text-20 font-bold md:text-24">{t('seit', { jahr: person.seit })}</p>
      ) : (
        <span className="max-lg:hidden" />
      )}
      <div className="flex min-w-0 flex-col gap-3">
        {kopf}
        {liste}
      </div>
      {person.email ? (
        <div className="flex flex-col gap-1 text-18 lg:items-end">
          <h4 className="sr-only">{t('kontakt')}</h4>
          <a
            href={`mailto:${person.email}`}
            aria-label={`${person.email}: ${titel}`}
            className="flex min-h-12 items-center gap-3 font-bold wrap-anywhere text-current underline decoration-2 underline-offset-6 outline-current hover:text-current hover:decoration-4"
          >
            <Mail aria-hidden className="size-5 shrink-0" />
            {person.email}
          </a>
          {telefon ? (
            <span className="flex min-h-8 items-center gap-3">
              <Phone aria-hidden className="size-5 shrink-0" />
              {telefon}
            </span>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}
