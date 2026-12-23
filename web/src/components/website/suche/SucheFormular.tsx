import { Search } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import { Sofortliste } from './Sofortliste';

/** Bereichsfilter der Suche (Feld `bereich`), z. B. „Allen Bereichen“ | „Hadith“; ohne JavaScript Teil des GET-Formulars. */
export type SuchFilter = { legende: string; aktiv: string; optionen: { wert: string; label: string }[] };

/** Texte der Vorschläge; `raw`, weil die Insel Zahl und Begriff selbst einsetzt */
export function sofortTexte(t: { (k: 'sofort.liste' | 'sofort.keine'): string; raw: (k: string) => unknown }) {
  return { liste: t('sofort.liste'), keine: t('sofort.keine'), anzahl: String(t.raw('sofort.anzahl')), alle: String(t.raw('sofort.alle')) };
}

/**
 * Suchformular (GET, Feld `q`): lädt die Seite mit dem Begriff in der Adresse neu, ohne JavaScript nutzbar. Das Feld ist das
 * Bild der Seite (ADR 0055): so groß wie eine Überschrift, mit dem Knopf im Feld; am Telefon steht der Knopf darunter. Mit
 * `filter` folgt eine Auswahl der Bereiche als Optionsfelder (Klickziel 48 px, Zustand nicht nur über Farbe: der Punkt).
 * Beim Tippen erscheinen darunter Vorschläge (`Sofortliste`). Der Hinweis zum Feld (`SucheHinweis`) steht außerhalb des Himmels auf Papier, damit er in jedem Licht gut lesbar ist.
 */
export async function SucheFormular({ begriff, filter }: { begriff: string; filter?: SuchFilter }) {
  const [t, sprache] = await Promise.all([getTranslations('suche'), getLocale()]);
  return (
    <form id="suche-feld-formular" method="get" role="search" className="mt-4 flex w-full flex-col gap-4">
      <label htmlFor="suche-feld" className="text-20 font-bold">
        {t('feld')}
      </label>
      <div className="relative flex flex-col gap-3">
        <input
          id="suche-feld"
          type="search"
          name="q"
          defaultValue={begriff}
          minLength={2}
          maxLength={100}
          aria-describedby="suche-hinweis"
          className="min-h-18 w-full min-w-0 rounded-lg border-4 border-tinte bg-weiss px-4 font-display text-30 font-bold text-tinte md:min-h-28 md:pr-56 md:pl-8 md:text-48"
        />
        <button
          type="submit"
          className="inline-flex min-h-14 druck cursor-pointer items-center justify-center gap-3 rounded-pill px-7 text-20 font-bold transition duration-(--dauer-rueckmeldung) max-md:bg-licht-knopf max-md:text-licht-knopf-text md:absolute md:inset-y-5 md:right-5 md:bg-tinte md:text-weiss md:hover:bg-gruen-950"
        >
          <Search aria-hidden="true" className="size-6" />
          {t('absenden')}
        </button>
      </div>
      <Sofortliste feld="suche-feld" quelle={`/suchindex/${sprache}.json`} texte={{ ...sofortTexte(t), alle: undefined }} />
      {filter ? (
        <fieldset className="flex flex-wrap items-center gap-x-2 gap-y-2 md:gap-x-3">
          {/* Am Telefon steht die Legende über der Auswahl, ab md davor */}
          <legend className="mb-1.5 text-18 font-bold md:float-left md:me-2 md:mb-0">{filter.legende}</legend>
          {filter.optionen.map((o) => (
            <label
              key={o.wert}
              className="inline-flex min-h-12 cursor-pointer items-center gap-2.5 rounded-pill border-2 border-tinte bg-weiss px-4 text-18 font-bold text-tinte transition duration-(--dauer-rueckmeldung) hover:bg-sand has-checked:border-weiss has-checked:bg-tinte has-checked:text-weiss md:px-5"
            >
              <input
                type="radio"
                name="bereich"
                value={o.wert}
                defaultChecked={o.wert === filter.aktiv}
                className="size-5 accent-tuerkis-hell"
              />
              {o.label}
            </label>
          ))}
        </fieldset>
      ) : null}
    </form>
  );
}

/** Hinweis zum Suchfeld (`aria-describedby`): Mindestlänge, Wortgruppen, Hadith-Nummern */
export async function SucheHinweis({ zusatz }: { zusatz?: string }) {
  const t = await getTranslations('suche');
  return (
    <p id="suche-hinweis" className="max-w-(--container-lesen) text-18 leading-relaxed text-pretty text-tinte-2">
      {t('hinweis')}
      {zusatz ? ` ${zusatz}` : null}
    </p>
  );
}
