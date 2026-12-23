import '@/app/gestaltung/register.css';
import type { Sprache } from '@/lib/i18n/inhalt';
import type { NachrichtDaten } from '@/server/queries/nachrichten';
import { NachrichtZeile } from './Aufmacher';

/**
 * Ähnliche Artikel (ADR 0055): vollbreiter Schlussabschnitt mit den Zeilen aus dem Nachrichtenregister.
 * Die Auswahl kommt aus ladeAehnlicheNachrichten (gleiche Kategorie, neueste zuerst).
 */
export function AehnlicheArtikel({ titel, artikel, sprache }: { titel: string; artikel: NachrichtDaten[]; sprache: Sprache }) {
  return (
    <section aria-labelledby="nd-aehnlich" className="bg-sand">
      <div className="mx-auto grid max-w-(--container-inhalt) gap-x-12 gap-y-8 px-4 py-abschnitt md:px-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,9fr)]">
        <h2 id="nd-aehnlich" className="self-start text-display-2 font-bold text-balance lg:sticky lg:top-28">
          {titel}
        </h2>
        <div className="randrose-feld randrose-fuge">
          <ul className="border-b-2 border-tinte">
            {artikel.map((a) => (
              <li key={a.id} className="randrose-zeile">
                <NachrichtZeile n={a} sprache={sprache} mitJahr />
              </li>
            ))}
          </ul>
          <span aria-hidden className="randrose" />
        </div>
      </div>
    </section>
  );
}
