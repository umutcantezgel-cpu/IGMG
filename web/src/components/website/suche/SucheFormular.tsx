import { Search } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import { klassen } from '@/lib/klassen';
import { Sofortliste } from './Sofortliste';

/** Bereichsfilter der Suche (Feld `bereich`), z. B. „Allen Bereichen“ | „Hadith“; ohne JavaScript Teil des GET-Formulars. */
export type SuchFilter = { legende: string; aktiv: string; optionen: { wert: string; label: string }[] };

/** Texte der Vorschläge; `raw`, weil die Insel Zahl und Begriff selbst einsetzt */
export function sofortTexte(t: { (k: 'sofort.liste' | 'sofort.keine'): string; raw: (k: string) => unknown }) {
  return { liste: t('sofort.liste'), keine: t('sofort.keine'), anzahl: String(t.raw('sofort.anzahl')), alle: String(t.raw('sofort.alle')) };
}

/**
 * Suchformular (GET, Feld `q`): lädt die Seite mit dem Begriff in der Adresse neu, ohne JavaScript nutzbar. Das Feld ist das
 * Bild der Seite (ADR 0055): so groß wie eine Überschrift, mit dem Knopf im Feld. Am Telefon ist es eine Zeile mit der Lupe, in die
 * zwanzig Zeichen passen (`suche-feldzeile` in `suchseite.css`), und mit Begriff entfällt die sichtbare Beschriftung. Mit `filter` folgt
 * eine Auswahl der Bereiche als Optionsfelder (Klickziel 48 px, Zustand nicht nur über Farbe: der Punkt), am Telefon klein ohne Fläche.
 * Beim Tippen erscheinen darunter Vorschläge (`Sofortliste`). Der Hinweis zum Feld (`SucheHinweis`) steht außerhalb des Himmels auf Papier, damit er in jedem Licht gut lesbar ist.
 */
export async function SucheFormular({ begriff, filter }: { begriff: string; filter?: SuchFilter }) {
  const [t, sprache] = await Promise.all([getTranslations('suche'), getLocale()]);
  const mitBegriff = begriff.length >= 2;
  return (
    <form
      id="suche-feld-formular"
      method="get"
      role="search"
      className={klassen('flex w-full flex-col gap-1 md:mt-4 md:gap-4', !mitBegriff && 'mt-4')}
    >
      <label htmlFor="suche-feld" className={klassen('text-20 font-bold', mitBegriff ? 'max-md:sr-only' : 'max-md:mb-2')}>
        {t('feld')}
      </label>
      <div className="suche-feldzeile relative flex flex-col">
        <input
          id="suche-feld"
          type="search"
          name="q"
          defaultValue={begriff}
          minLength={2}
          maxLength={100}
          aria-describedby="suche-hinweis"
          className="w-full min-w-0 font-display font-bold"
        />
        <button
          type="submit"
          className="absolute inline-flex druck cursor-pointer items-center justify-center gap-3 rounded-pill px-7 text-20 font-bold transition duration-(--dauer-rueckmeldung)"
        >
          <Search aria-hidden="true" className="size-6" />
          <span className="max-md:sr-only">{t('absenden')}</span>
        </button>
      </div>
      <Sofortliste feld="suche-feld" quelle={`/suchindex/${sprache}.json`} texte={{ ...sofortTexte(t), alle: undefined }} />
      {filter ? (
        <fieldset className="flex flex-wrap items-center gap-x-3 md:gap-y-2">
          {/* `float` nimmt der Legende ihren festen Platz am Rand: Sie steht vor der Auswahl in derselben Zeile */}
          <legend className="float-left text-16 md:me-2 md:text-18 md:font-bold">{filter.legende}</legend>
          {filter.optionen.map((o) => (
            <label
              key={o.wert}
              className="inline-flex min-h-12 cursor-pointer items-center gap-1.5 rounded-pill px-5 font-bold transition duration-(--dauer-rueckmeldung) max-md:px-0 max-md:text-16 md:gap-2.5 md:border-2 md:border-tinte md:bg-weiss md:text-18 md:text-tinte md:hover:bg-sand md:has-checked:border-weiss md:has-checked:bg-tinte md:has-checked:text-weiss"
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
