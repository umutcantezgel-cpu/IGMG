import '@/app/gestaltung/werkbuehne.css';
import '@/app/gestaltung/werkstueck.css';
import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Bild } from '../../Bild';
import { type Kuerzel, STIL } from '../stil';
import ebru from './ebru.webp';
import hinten from './kaati-hinten.svg';
import mitte from './kaati-mitte.svg';
import vorn from './kaati-vorn.svg';
import kilim from './kilim.svg';
import { HOLZ, SEITEN, TUERTEILE } from './Werkstueck';

/** AT: zwei Flügel aus gerahmten Feldern. Gezeichnet ist jedes Teil nur einmal, im Werkstück neben den Aktivitäten */
function Fluegel() {
  return SEITEN.map((seite) => (
    <span key={seite} data-seite={seite} className="buehnen-fluegel">
      {[0, 1, 2, 3].map((feld) => (
        <span key={feld} className="buehnen-feld">
          <svg {...HOLZ}>
            {TUERTEILE.map((teil) => (
              <use key={teil} href={`#tuer-${teil}`} />
            ))}
          </svg>
        </span>
      ))}
    </span>
  ));
}

/** KT: drei Lagen Papier, jede an der Mittelfalz geteilt und dort mit Spitze besetzt */
function Lagen() {
  return [hinten, mitte, vorn].flatMap((bogen, lage) =>
    SEITEN.map((seite) => (
      <span key={`${lage}${seite}`} data-seite={seite} style={{ '--lage': lage } as CSSProperties} className="buehnen-lage">
        <span className="buehnen-schnitt">
          <span style={{ backgroundImage: `url(${bogen.src})` }} />
        </span>
        <span className="buehnen-spitze">
          <span />
        </span>
      </span>
    )),
  );
}

/** GT: das Gewebe liegt fest, sein Fenster schrumpft vor dem Baum her; der Baum nimmt es auf und wird dicker */
function Gewebe() {
  const garn = { backgroundImage: `url(${kilim.src})` } as CSSProperties;
  return (
    <>
      <span className="buehnen-tuch">
        <span className="buehnen-garn" style={garn} />
      </span>
      <span className="buehnen-borte" style={garn} />
      <span className="buehnen-borte" style={garn} />
      <span className="buehnen-baum">
        <span className="buehnen-wickel">
          <span className="buehnen-garn" style={garn} />
        </span>
      </span>
    </>
  );
}

/** KGT: ein Bogen Marmorpapier, unten die helle Kante, an deren Ecke er abgehoben wird */
function Bogen() {
  return (
    <span className="buehnen-bogen">
      <span className="buehnen-marmor">
        <Bild src={ebru} alt="" loading="lazy" sizes="(min-width: 768px) 75vw, 100vw" />
      </span>
      <span className="buehnen-kante" />
    </span>
  );
}

const STUECK = { at: Fluegel, kt: Lagen, gt: Gewebe, kgt: Bogen } as const;

/**
 * Bühne der Organisation (ADR 0055): Das fertige Werkstück liegt groß und geschlossen vor dem Programm und geht beim Hineinrollen auf,
 * jedes auf seine Art. Der Text liegt fest darunter, immer auf der einfarbigen Fläche. Grundregel = offen; geschlossen ist das Stück nur, solange
 * die Bühne von unten ins Bild rollt. Ohne Rollzeitachsen, bei reduzierter Bewegung, im Druck und sobald etwas darin den Fokus hat, ist sie
 * offen. Rein dekorativ, ohne Browser-Programm.
 */
export function Werkbuehne({ org, titel, children }: { org: Kuerzel; titel: string; children: ReactNode }) {
  const Stueck = STUECK[org];
  return (
    <section aria-labelledby={titel} className={cn('werkbuehne', `werkbuehne-${org} werkstoff-${org}`, STIL[org].voll)}>
      {children}
      <div aria-hidden className="werkbuehne-stueck">
        <Stueck />
      </div>
    </section>
  );
}
