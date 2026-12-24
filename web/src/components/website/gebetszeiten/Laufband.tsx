import '@/app/gestaltung/tageslauf.css';
import { GEBETE, type Tageszeiten } from '@/lib/gebetszeiten/typen';
import { abschnittsDauern } from './zeiten';

/** Am Telefon: der Tag als Band seiner sechs Himmel, jeder so lang, wie er dauert. Darauf fährt der Stern (`Tageslauf`). */
export function Laufband({ zeiten }: { zeiten: Tageszeiten }) {
  const dauern = abschnittsDauern(zeiten);
  return (
    <div className="tageslauf">
      <span aria-hidden className="tageslauf-band">
        {GEBETE.map((g, i) => (
          <span key={g} data-licht={g} className="bg-linear-to-r from-licht-1 to-licht-2" style={{ flexGrow: dauern[i] }} />
        ))}
      </span>
    </div>
  );
}
