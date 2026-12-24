import type { CSSProperties, RefObject } from 'react';
import { WOLLE } from './Fortschrittsleiste';
import type { SpielerTexte } from './typen';

/**
 * Halt in der Lektion (Welle 20, E2): Das gewebte Band vom oberen Rand wächst zum Webstuhl, der Kamm schlägt das Gewebte
 * einmal an. Weiter oder später – beides gleich groß, ohne Zeitangabe und ohne Lob (ADR 0043). Der Stand liegt schon auf dem
 * Gerät; „Später“ ist ein gewöhnlicher Verweis zum Lernpfad. Blasse Streifen sind Aufgaben, die am Ende noch einmal kommen.
 * Ohne `spaeterHref` fehlt nur noch „Weiter“ (wieder geöffnet nach der letzten Rückmeldung).
 */
export function Zwischenhalt({
  id,
  titelRef,
  gewebt,
  anzahl,
  stand,
  texte,
  spaeterHref,
  onWeiter,
}: {
  id: string;
  titelRef: RefObject<HTMLHeadingElement | null>;
  gewebt: readonly boolean[];
  anzahl: number;
  /** „8 von 23“ */
  stand: string;
  texte: Pick<SpielerTexte['spieler'], 'haltFrage' | 'haltText' | 'haltSpaeter' | 'weiter'>;
  spaeterHref?: string;
  onWeiter: () => void;
}) {
  return (
    <section aria-labelledby={id} className="spieler zwischenhalt" style={{ '--ab': gewebt.length, '--n': anzahl } as CSSProperties}>
      <div aria-hidden className="haltband">
        <span className="haltband-gewebt">
          {gewebt.map((da, i) => (
            <span key={i} className={`webband ${WOLLE[i % WOLLE.length]} ${da ? '' : 'webband-vorlage'}`} />
          ))}
        </span>
        {gewebt.length < anzahl ? <span className="haltkamm" /> : null}
      </div>
      <h2 id={id} ref={titelRef} tabIndex={-1} className="halt-titel outline-none">
        <span className="halt-stand zeit">{stand}</span>
        {spaeterHref ? (
          <>
            <span className="sr-only"> – </span>
            <span className="text-24 leading-ueberschrift font-bold text-balance md:text-36">{texte.haltFrage}</span>
          </>
        ) : null}
      </h2>
      <div className="halt-wege">
        <button type="button" onClick={onWeiter} className="bg-gruen-950 text-weiss hover:bg-gruen-800">
          {texte.weiter}
        </button>
        {spaeterHref ? (
          <a href={spaeterHref} className="border-2 border-tinte bg-weiss text-tinte no-underline hover:bg-gruen-100">
            {texte.haltSpaeter}
          </a>
        ) : null}
        {spaeterHref ? <p className="text-18 text-tinte-2">{texte.haltText}</p> : null}
      </div>
    </section>
  );
}
