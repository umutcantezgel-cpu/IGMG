import { klassen } from '@/lib/klassen';
import { tageZwischen } from '@/lib/lernapp/ereignisse/serie';
import { formatiere, intlSprache, type Ziffern, zahl } from '@/lib/lernapp/format';
import type { Oberflaeche } from '@/lib/lernapp/kurse';
import { Fliesenwand } from './Leerfeld';
import { kalenderblatt, ortstag, type Rundentag } from './rundentage';

/** „heute, 18:30“, „morgen“ oder „Dienstag, 19. Januar“ in der Sprache der Oberfläche (alles aus Intl) */
function wann({ tag, ab }: Rundentag, heute: string, sprache: string): string {
  const fern = tageZwischen(heute, tag);
  if (fern > 1) return new Intl.DateTimeFormat(sprache, { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(ab));
  const wort = new Intl.RelativeTimeFormat(sprache, { numeric: 'auto' }).format(fern, 'day');
  if (fern === 1) return wort;
  return `${wort}, ${new Intl.DateTimeFormat(sprache, { hour: 'numeric', minute: '2-digit' }).format(new Date(ab))}`;
}

/** Nächster Tag mit fälligen Karten und wie viele es dann sind; beides aus dem Stand auf dem Gerät. */
export function NaechsteRunde({
  tage,
  faelligText,
  ui,
  ziffern,
}: {
  tage: readonly Rundentag[];
  /** „{n} Wiederholungen fällig“ */
  faelligText: string;
  ui: Oberflaeche;
  ziffern: Ziffern;
}) {
  const naechster = tage[0];
  if (!naechster) return null;
  return (
    <p className="naechste-runde">
      <span className="text-24 leading-tight font-bold text-gold first-letter:uppercase md:text-30">
        {wann(naechster, ortstag(new Date()), intlSprache(ui, ziffern))}
      </span>
      <span className="text-18 text-gruen-100">{formatiere(faelligText, { n: naechster.anzahl }, ui, ziffern)}</span>
    </p>
  );
}

/**
 * Kalender als Sternwand (ADR 0055): diese und die nächsten Wochen, ein Stern je Tag. Heute steht in Weiß, der nächste
 * Rundentag leuchtet golden, spätere in Minze. Bild zur Zeile daneben, für Vorleseprogramme stumm.
 */
export function Rundenkalender({ tage, ui, ziffern }: { tage: readonly Rundentag[]; ui: Oberflaeche; ziffern: Ziffern }) {
  const naechster = tage[0]?.tag;
  if (!naechster) return null;
  const heute = ortstag(new Date());
  const blatt = kalenderblatt(heute, naechster);
  // der nächste Tag liegt mehr als fünf Wochen weit weg: Die fertige Wand steht für alles, was schon sitzt
  if (!blatt) return <Fliesenwand lage="fertig" />;
  const dran = new Set(tage.map((t) => t.tag));
  const sprache = intlSprache(ui, ziffern);
  const tagName = new Intl.DateTimeFormat(sprache, { weekday: ui === 'ar' ? 'narrow' : 'short', timeZone: 'UTC' });
  const monat = new Intl.DateTimeFormat(sprache, { month: 'short', timeZone: 'UTC' });
  return (
    <div aria-hidden className="rundenkalender">
      {blatt.slice(0, 7).map((tag) => (
        <span key={tag} className="rundenkalender-kopf">
          {tagName.format(new Date(`${tag}T00:00:00Z`))}
        </span>
      ))}
      {blatt.map((tag) => (
        <span
          key={tag}
          className={klassen(
            'rundenstern sternform',
            tag === naechster ? 'rundenstern-naechster' : dran.has(tag) ? 'rundenstern-dran' : null,
            tag === heute && tag !== naechster && 'rundenstern-heute',
            tag < heute && 'rundenstern-vorbei',
          )}
        >
          {tag.endsWith('-01') ? <small>{monat.format(new Date(`${tag}T00:00:00Z`))}</small> : zahl(+tag.slice(8), ui, ziffern)}
        </span>
      ))}
    </div>
  );
}
