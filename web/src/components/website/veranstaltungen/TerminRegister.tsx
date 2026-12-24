import { getTranslations } from 'next-intl/server';
import type { Sprache } from '@/lib/i18n/inhalt';
import type { VeranstaltungsDaten } from '@/server/queries/veranstaltungen';
import { kategorienVon, teileNachRhythmus } from './gruppen';
import type { FreieTeller } from './Tafelzeile';
import { TerminZeile } from './TerminZeile';
import { Wochenzeile } from './Wochenzeile';

const LOCALE: Record<Sprache, string> = { de: 'de-DE', tr: 'tr-TR', en: 'en-GB' };

const ABSCHNITT = 'grid gap-x-12 gap-y-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,9fr)]';
const NAME = 'self-start xl:sticky xl:top-28';

/**
 * Termine als Register (ADR 0055, Muster 14): zuerst „Jede Woche“ nach Wochentagen – der Rhythmus der Gemeinde, ab heute
 * (`abTag`) –, darunter die einzelnen Termine nach Monaten. Ab xl haftet der Name des Abschnitts links, solange seine Zeilen vorbeiziehen; darunter steht er
 * als Zwischentitel. `imTeppich`: Termine, die in den nächsten sieben Tagen liegen.
 */
export async function TerminRegister({
  liste,
  imTeppich,
  abTag,
  teller,
  sprache,
}: {
  liste: readonly VeranstaltungsDaten[];
  imTeppich: ReadonlySet<string>;
  /** Heutiger Wochentag (0 = Sonntag) */
  abTag: number;
  teller: FreieTeller;
  sprache: Sprache;
}) {
  const t = await getTranslations('terminliste');
  const { jedeWoche, einzeln } = teileNachRhythmus(liste, abTag);
  const monate = new Map<string, VeranstaltungsDaten[]>();
  const schluessel = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit' });
  for (const v of einzeln) {
    const m = schluessel.format(new Date(v.beginn));
    monate.set(m, [...(monate.get(m) ?? []), v]);
  }
  const name = new Intl.DateTimeFormat(LOCALE[sprache], { timeZone: 'Europe/Berlin', month: 'long' });
  return (
    <div className="mx-auto flex w-full max-w-(--container-inhalt) flex-col gap-14 px-4 md:px-8">
      {jedeWoche.length ? (
        <section aria-labelledby="jede-woche" className={ABSCHNITT}>
          <h3 id="jede-woche" data-gleitet="jede-woche" className={`${NAME} text-display-2 font-bold text-balance`}>
            {t('jedeWoche')}
          </h3>
          <ul className="border-b-2 border-tinte">
            {jedeWoche.map(({ v, tage }, i) => (
              <li key={v.id} data-gleitet={v.id} data-kategorie={kategorienVon(v).join(' ')}>
                <Wochenzeile
                  v={v}
                  tage={tage}
                  wiederholt={i > 0 && jedeWoche[i - 1].tage.join() === tage.join()}
                  spaeter={!imTeppich.has(v.id)}
                  teller={teller.get(v.id)}
                  sprache={sprache}
                />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {[...monate].map(([monat, termine]) => (
        <section key={monat} aria-labelledby={`monat-${monat}`} className={ABSCHNITT}>
          <h3 id={`monat-${monat}`} data-gleitet={monat} className={`${NAME} flex items-baseline gap-3 xl:flex-col xl:gap-1`}>
            <span className="text-display-2 font-bold">{name.format(new Date(termine[0].beginn))}</span>
            <span className="zeit text-24 text-tinte-2">{monat.slice(0, 4)}</span>
          </h3>
          <ul className="border-b-2 border-tinte">
            {termine.map((v) => (
              <li key={v.id} data-gleitet={v.id} data-kategorie={kategorienVon(v).join(' ')}>
                <TerminZeile v={v} sprache={sprache} register teller={teller.get(v.id)} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
