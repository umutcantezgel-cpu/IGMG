import { formatiere, type Ziffern } from '@/lib/lernapp/format';
import { type Oberflaeche, zerlegeRichtung } from '@/lib/lernapp/kurse';
import type { StufenJeKurs } from '@/lib/lernapp/oberflaeche/fortschritt';
import type de from '../../../messages/lernapp/de.json';

/** Texte: `ansichten.stufen`, Kursnamen aus `kurse.ziel`/`kurse.fuer`, Namen der Stufen aus `lernpfad.stufe`. */
export type AbgeschlosseneStufenTexte = {
  stufen: (typeof de)['ansichten']['stufen'];
  ziel: (typeof de)['kurse']['ziel'];
  fuer: (typeof de)['kurse']['fuer'];
  namen: (typeof de)['lernpfad']['stufe'];
};

/**
 * Abgeschlossene Stufen je Sprachkurs (ADR 0043 Nr. 5 „Stufe je Kurs abgeschlossen (A1–C1)“, L4-03) auf der Seite
 * „Fortschritt“: je Kurs die Stufen, deren Prüfsteine alle geschafft sind (`stufen.ts`), jede eine gesetzte Fliese. Das Abzeichen „Stufe A1“ gibt es
 * einmal, gleich in welchem Kurs; diese Liste nennt den Kurs. Kein Zeugnis, kein Zertifikat, kein Vergleich mit anderen.
 * Ohne abgeschlossene Stufe erscheint nichts.
 */
export function AbgeschlosseneStufen({
  stufen,
  texte,
  ui,
  ziffern,
}: {
  stufen: readonly StufenJeKurs[];
  texte: AbgeschlosseneStufenTexte;
  ui: Oberflaeche;
  ziffern: Ziffern;
}) {
  if (!stufen.length) return null;
  return (
    <section aria-labelledby="fortschritt-stufen" className="flex flex-col gap-3">
      <h2 id="fortschritt-stufen" className="text-display-2 font-bold">
        {texte.stufen.titel}
      </h2>
      <p className="text-18 text-tinte-2">{texte.stufen.text}</p>
      <ul className="mt-3 flex flex-col border-t-2 border-tinte md:mt-6">
        {stufen.map(({ kurs, stufen: fertig }) => {
          const { ziel, ausgang } = zerlegeRichtung(kurs);
          return (
            <li
              key={kurs}
              data-kurs={kurs}
              className="flex flex-col gap-4 border-b-2 border-tinte py-6 md:flex-row md:items-center md:justify-between md:gap-10"
            >
              <span className="text-30 leading-tight font-bold text-balance">
                {formatiere(texte.stufen.kurs, { ziel: texte.ziel[ziel], fuer: texte.fuer[ausgang] }, ui, ziffern)}
              </span>
              <ul className="stufenfeld">
                {fertig.map((s, i) => (
                  <li key={s} data-stufe={s} className={`fliese fliese-gesetzt glasur-feld-${i % 5}`}>
                    {texte.namen[s]}
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
