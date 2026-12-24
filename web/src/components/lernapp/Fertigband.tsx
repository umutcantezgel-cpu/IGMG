import '@/app/gestaltung/fertigband.css';
import { WOLLE } from './Fortschrittsleiste';

/**
 * Das eigene Band am Ende der Lektion (ADR 0055, Welle 23): Es steht im ersten Bild genau da, wo es während der Lektion am
 * oberen Rand stand, rollt sich zum Webstuhl auf, je Aufgabe ein Stück in seiner Wolle, und der goldene Kamm schlägt einmal an.
 * Nach einer Lektion eines Kurses legt es sich danach als schmaler Streifen in den Teppich der Einheit (`Knuepfmoment` sagt ihm
 * wohin, `data-gewebt`); lädt der Kursstand noch, oder gibt es keinen Teppich, bleibt der Webstuhl stehen. Nur Schmuck.
 */
export function Fertigband({ anzahl }: { anzahl: number }) {
  if (!anzahl) return null;
  return (
    <div aria-hidden className="fertigband">
      <span className="fertigband-lage">
        <span className="fertigband-tuch">
          <span className="fertigband-bahn">
            {Array.from({ length: anzahl }, (_, i) => (
              <span key={i} className={`webband ${WOLLE[i % WOLLE.length]}`} />
            ))}
          </span>
        </span>
      </span>
      <span className="fertigband-kamm">
        <span className="webkamm" />
      </span>
    </div>
  );
}
