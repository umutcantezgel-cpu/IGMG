import '@/app/gestaltung/vorstand.css';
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
  /** Laufende Amtszeit: Medaillon in Koralle. */
  aktuell?: boolean;
  /** Dauer der Amtszeit in Jahren: Größe des Medaillons, je Jahr ein Blatt. */
  jahre?: number | null;
  /** Aufgaben (Vorstand) oder Errungenschaften (Chronik). */
  liste?: Mehrsprachig[];
  email?: string;
  /** Wird nur zusammen mit einer E-Mail-Adresse angezeigt (Design). */
  telefon?: string;
};

/**
 * Medaillon einer Amtszeit: so groß wie ihre Dauer, ringsum ein Blatt je Jahr. Die laufende steht in Koralle.
 * Vorbild: osmanische Stammtafeln auf Rollen (Silsilenâme), Kreis an Kreis auf einer Linie.
 */
function Medaillon({ zeitraum, jahre, aktuell }: { zeitraum: string; jahre: number; aktuell?: boolean }) {
  const n = Math.max(1, jahre);
  // Blätter außen, nie dichter als bei zwölf Jahren
  const winkel = 360 / Math.max(n, 12);
  return (
    <div className="silsile-medaillon" style={{ '--jahre': Math.min(n, 14) } as CSSProperties}>
      <svg aria-hidden="true" viewBox="-100 -100 200 200" className="absolute inset-0 size-full overflow-visible">
        <circle r={78} className={aktuell ? 'fill-koralle' : 'fill-zypresse'} />
        <circle r={71} className="fill-none stroke-gold" strokeWidth={2} />
        <circle r={84} className="fill-none stroke-gold" strokeWidth={2} />
        {Array.from({ length: n }, (_, i) => (
          <path
            key={i}
            d="M0-86c7 4 8 12 0 19c-8-7-7-15 0-19z"
            transform={`rotate(${(i - (n - 1) / 2) * winkel}) translate(0 -14)`}
            className="fill-gold"
          />
        ))}
      </svg>
      <p className="relative zeit leading-none! font-bold text-balance text-weiss">
        {/* Umbruch erst nach dem Strich, auch bei „2025 – Heute“ */}
        {zeitraum.replace(' –', '\u00a0–')}
      </p>
    </div>
  );
}

/**
 * Eine Person (ADR 0055, vorher Karte C10). Varianten: board (ein Sitzkissen im Rund: das Amt groß, Aufgaben, E-Mail)
 * und leader (ein Medaillon der Stammtafel mit dem Zeitraum, daneben Name oder Rolle und Errungenschaften).
 * Server-Komponente ohne Interaktion außer dem Mail-Link. Platzhalter „[…]“ erscheinen nicht (`angabe`): Fehlt der Name,
 * trägt das Amt die Hauptzeile (dann nicht noch einmal darunter); fehlt die Telefonnummer, entfällt ihre Zeile. Ohne Namen
 * und ohne Amt gibt es keine Zeile. Farbe und Linien erbt sie von ihrer Fläche (`currentColor`).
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

  // Chronik ohne Namen: Die Rolle ist in jeder Zeile gleich – sie bleibt Überschrift für Vorlesehilfen, zu sehen sind die Jahre
  const leise = leader && !name;

  const kopf = (
    <div className={leise ? 'sr-only' : 'flex flex-col gap-1'}>
      <h3
        lang={name ? undefined : rollenSprache}
        className={cn('font-bold text-balance break-words', leader ? 'text-24 leading-snug' : 'kissen-titel')}
      >
        {titel}
      </h3>
      {name && rolle ? (
        <p lang={rollenSprache} className={cn('font-medium', leader ? 'text-18' : 'text-20 leading-tight md:text-24')}>
          {rolle}
        </p>
      ) : null}
    </div>
  );

  if (leader) {
    return (
      <article data-variante={variante} className="silsile-glied">
        {person.zeitraum ? <Medaillon zeitraum={person.zeitraum} jahre={person.jahre ?? 1} aktuell={person.aktuell} /> : <span />}
        <div className="silsile-text">
          {/* Ab 64rem trägt die Zeile ihre Jahre selbst (links), das Medaillon gibt es nur darunter */}
          {person.zeitraum ? <p className="amtsliste-jahre zeit text-30 leading-none! font-bold">{person.zeitraum}</p> : null}
          <div className="flex min-w-0 flex-col gap-1">
            {kopf}
            {eintraege.length ? (
              <>
                <h4 className="sr-only">{t('errungenschaften')}</h4>
                {/* Stichworte als laufende Zeile mit Punkten */}
                <ul className="silsile-werke text-18 leading-snug font-medium md:text-20">
                  {eintraege.map((e, i) => (
                    <li key={i} lang={e.lang}>
                      {e.text}
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
          </div>
        </div>
      </article>
    );
  }

  return (
    <article data-variante={variante} className="kissen">
      {person.seit ? <p className="zeit text-18 font-bold md:text-20">{t('seit', { jahr: person.seit })}</p> : null}
      {kopf}
      {eintraege.length ? (
        <>
          <h4 className="sr-only">{t('aufgaben')}</h4>
          <ul className="flex flex-col gap-0.5 text-18 leading-snug">
            {eintraege.map((e, i) => (
              <li key={i} lang={e.lang} className="text-pretty">
                {e.text}
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {person.email ? (
        <div className="mt-auto flex flex-col gap-1 text-18">
          <h4 className="sr-only">{t('kontakt')}</h4>
          <a
            href={`mailto:${person.email}`}
            aria-label={`${person.email}: ${titel}`}
            className="flex min-h-12 items-center gap-2 font-bold wrap-anywhere text-current underline decoration-gold decoration-2 underline-offset-6 outline-current hover:text-current hover:decoration-current"
          >
            <Mail aria-hidden className="size-5 shrink-0" />
            {person.email}
          </a>
          {telefon ? (
            <span className="flex min-h-8 items-center gap-2">
              <Phone aria-hidden className="size-5 shrink-0" />
              {telefon}
            </span>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}
