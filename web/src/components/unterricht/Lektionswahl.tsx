import { ArrowLeft, Eye, X } from 'lucide-react';
import { FELD, KNOPF_PRIMAER, KNOPF_SEKUNDAER } from '@/components/mein-bereich/Bausteine';
import { Link } from '@/i18n/link';
import type { Ziel } from '@/i18n/navigation';
import { type RichtungId, richtung, type Sprache, zerlegeRichtung } from '@/lib/lernapp/kurse';
import { buchStil } from './Aufgabenregal';

export type Lektionsplatte = {
  schluessel: string;
  nr: number;
  /** „Lektion 3“ */
  name: string;
  /** „Geschichte“, „Prüfstein“ …; gewöhnliche Lektionen ohne */
  art?: string;
  /** Titel in der Ausgangssprache des Kurses */
  titel: string | null;
  worte: { ziel: string; ausgang: string | null }[];
  ansehenAria: string;
};

/**
 * Zweiter Schritt beim Geben einer Aufgabe (Welle 20, E1): ganze Einheit oder eine Lektion, Frist, fertig. „Ansehen“ öffnet ein
 * Blatt mit den Wörtern und Sätzen der Lektion aus dem Kurspaket (natives `popover`), nicht den Spieler: Der Lernstand der
 * Lehrkraft ändert sich dadurch nicht.
 */
export function Lektionswahl({
  id,
  kurs,
  einheit,
  thema,
  themaLang,
  zeile,
  zurueck,
  lektionen,
  umfang,
  faellig,
  heute,
  hinweisFrist,
  aktion,
  verborgen,
  quellen,
  texte,
}: {
  id: string;
  kurs: RichtungId;
  einheit: string;
  thema: string;
  themaLang?: string;
  /** „A1 · Einheit 3“ */
  zeile: string;
  zurueck: Ziel;
  lektionen: Lektionsplatte[];
  /** „8 Lektionen“ */
  umfang: string;
  /** Vorschlag für die Frist („JJJJ-MM-TT“), leerbar */
  faellig: string | null;
  heute: string;
  hinweisFrist?: string;
  aktion: (fd: FormData) => Promise<void>;
  verborgen: Record<string, string>;
  /** Seite „Quellen und Lizenzen“ der Lern-App */
  quellen: string;
  texte: {
    andere: string;
    wahl: string;
    ganze: string;
    faellig: string;
    knopf: string;
    ansehen: string;
    inhalt: string;
    quellen: string;
    schliessen: string;
  };
}) {
  const { ziel, ausgang } = zerlegeRichtung(kurs);
  const schrift = (s: Sprache) => ({ lang: s, dir: richtung(s), className: s === 'ar' ? 'font-arabic' : undefined });
  const titelVon = (l: Lektionsplatte) =>
    l.titel ? (
      <span {...schrift(ausgang)} className={`block leading-snug font-bold text-pretty ${ausgang === 'ar' ? 'font-arabic' : ''}`}>
        {l.titel}
      </span>
    ) : null;
  return (
    <section id={id} aria-labelledby={`${id}-titel`} className="aufgabenbuch-offen" style={buchStil(kurs)}>
      <div className="buchkopf">
        <p className="text-18 font-bold">{zeile}</p>
        <h3 id={`${id}-titel`} lang={themaLang} className="text-24 leading-tight font-bold text-pretty md:text-30">
          {thema}
        </h3>
      </div>
      <Link href={zurueck} scroll={false} prefetch={false} className="inline-flex min-h-12 items-center gap-2 font-bold">
        <ArrowLeft aria-hidden className="size-5 rtl:-scale-x-100" />
        {texte.andere}
      </Link>
      <form action={aktion} className="flex flex-col gap-6">
        <input type="hidden" name="kurs" value={kurs} />
        <input type="hidden" name="einheit" value={einheit} />
        {Object.entries(verborgen).map(([name, wert]) => (
          <input key={name} type="hidden" name={name} value={wert} />
        ))}
        <fieldset className="min-w-0">
          <legend className="mb-3 text-20 font-bold">{texte.wahl}</legend>
          <div className="lektionsplatten">
            <div className="lektionsplatte">
              <label>
                <input type="radio" name="lektion" value="" defaultChecked className="sr-only" />
                <span aria-hidden className="aufgabenstern sternform">
                  {lektionen.length}
                </span>
                <span className="min-w-0">
                  <span className="block leading-snug font-bold">{texte.ganze}</span> <span className="block text-16">{umfang}</span>
                </span>
              </label>
            </div>
            {lektionen.map((l) => (
              <div key={l.schluessel} className="lektionsplatte">
                <label>
                  <input type="radio" name="lektion" value={l.schluessel} className="sr-only" />
                  <span aria-hidden className="aufgabenstern sternform">
                    {l.nr}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-16">
                      {l.name}
                      {l.art ? ` · ${l.art}` : ''}
                    </span>{' '}
                    {titelVon(l)}
                  </span>
                </label>
                {l.worte.length ? (
                  <button type="button" popoverTarget={`${id}-${l.nr}`} aria-haspopup="dialog" aria-label={l.ansehenAria}>
                    <Eye aria-hidden className="size-6" />
                    {texte.ansehen}
                  </button>
                ) : null}
              </div>
            ))}
          </div>
        </fieldset>
        <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end">
          <div className="flex min-w-0 flex-col gap-1.5 sm:min-w-72">
            <label htmlFor="lernapp-faellig" className="font-bold">
              {texte.faellig}
            </label>
            <input
              key={faellig}
              id="lernapp-faellig"
              type="date"
              name="faellig"
              min={heute}
              defaultValue={faellig ?? undefined}
              aria-describedby={hinweisFrist ? 'lernapp-faellig-hinweis' : undefined}
              className={FELD}
            />
          </div>
          <button type="submit" className={`${KNOPF_PRIMAER} min-h-14 text-20 max-sm:order-1 sm:px-8`}>
            {texte.knopf}
          </button>
          {hinweisFrist ? (
            <p id="lernapp-faellig-hinweis" className="text-tinte-2 max-sm:-mt-2 sm:w-full">
              {hinweisFrist}
            </p>
          ) : null}
        </div>
      </form>
      {lektionen
        .filter((l) => l.worte.length)
        .map((l) => (
          <div
            key={l.schluessel}
            id={`${id}-${l.nr}`}
            popover="auto"
            role="dialog"
            aria-labelledby={`${id}-${l.nr}-titel`}
            className="tageszettel"
          >
            <div className="lektionsblatt-kopf">
              <h4 id={`${id}-${l.nr}-titel`} className="min-w-0 flex-1 py-3 text-20">
                <span className="block text-16">{l.art ? `${l.name} · ${l.art}` : l.name}</span> {titelVon(l)}
              </h4>
              <button
                type="button"
                popoverTarget={`${id}-${l.nr}`}
                popoverTargetAction="hide"
                className="grid size-12 shrink-0 cursor-pointer place-items-center rounded-pill"
              >
                <X aria-hidden className="size-6" />
                <span className="sr-only">{texte.schliessen}</span>
              </button>
            </div>
            <div className="flex flex-col gap-3 p-5">
              <p className="font-bold">{texte.inhalt}</p>
              <dl className="lektionsworte">
                {l.worte.map((w) => (
                  <div key={w.ziel}>
                    <dt {...schrift(ziel)}>{w.ziel}</dt>
                    <dd {...schrift(ausgang)}>{w.ausgang}</dd>
                  </div>
                ))}
              </dl>
              <a href={quellen} className={`${KNOPF_SEKUNDAER} self-start`}>
                {texte.quellen}
              </a>
            </div>
          </div>
        ))}
    </section>
  );
}
