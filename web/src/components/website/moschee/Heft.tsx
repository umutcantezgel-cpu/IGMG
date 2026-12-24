import '@/app/gestaltung/fuehrung.css';
import { Dingbild } from './Dingbild';
import type { Station } from './stationen';

export type Heftding = { id: Station; name: string; wort: string; aufgabe: string };
export type Hefttexte = Record<'titel' | 'name' | 'datum' | 'bild' | 'echt' | 'fragen' | 'hinweis', string>;

/**
 * Das Heft zum Besuch: ein Blatt A4 quer, beidseitig, einmal gefaltet. Auf dem Bildschirm steht nur der Umschlag und füllt sich mit
 * den gewählten Dingen; im Druck kommen die Rückseite und innen je Ding eine Aufgabe dazu: erst auf der Zeichnung schauen, dann in
 * der echten Moschee. Was es dort gibt, behauptet das Heft nicht.
 */
export function Heft({ dinge, texte }: { dinge: Heftding[]; texte: Hefttexte }) {
  return (
    <div aria-hidden data-druckbild="besuchsheft" className="besuchsheft" data-taglicht>
      <div className="besuchsheft-bogen">
        <div className="besuchsheft-seite besuchsheft-innen">
          <p className="besuchsheft-frage font-display">{texte.fragen}</p>
          <span className="besuchsheft-linien" />
          <p className="font-bold">{texte.hinweis}</p>
          <p>igmg-wetzlar.de</p>
        </div>
        <div className="besuchsheft-seite besuchsheft-umschlag">
          <p className="besuchsheft-titel font-display">{texte.titel}</p>
          <div className="besuchsheft-bilder" data-anzahl={dinge.length}>
            {dinge.map((d) => (
              <Dingbild key={d.id} id={d.id} />
            ))}
          </div>
          <p className="besuchsheft-zeile">{texte.name}</p>
          <p className="besuchsheft-zeile">{texte.datum}</p>
        </div>
      </div>
      <div className="besuchsheft-bogen besuchsheft-innen">
        {dinge.map((d) => (
          <div key={d.id} className="besuchsheft-ding">
            <Dingbild id={d.id} />
            <div>
              <p className="besuchsheft-frage font-display">{d.name}</p>
              {d.wort === d.name ? null : <p lang="tr">{d.wort}</p>}
            </div>
            <p className="font-bold">{d.aufgabe}</p>
            <p className="besuchsheft-zeile">{texte.bild}</p>
            <p className="besuchsheft-zeile">{texte.echt}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
