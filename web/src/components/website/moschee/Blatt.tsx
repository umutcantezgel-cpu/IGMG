import '@/app/gestaltung/raum.css';
import type { Station } from './stationen';

/** Reihenfolge der Rätsel auf dem Blatt: gemischt, damit die Nummern im Bild nicht von selbst aufgehen */
const FOLGE: readonly Station[] = [
  'uhr',
  'tuer',
  'rahle',
  'mihrab',
  'brunnen',
  'mahfil',
  'fenster',
  'teppich',
  'kuersue',
  'minbar',
  'buecher',
  'leuchter',
];

/**
 * Nur im Druck: Kopf, zwölf Rätsel und Lösung um die Bühne herum. Das Bild selbst ist dieselbe Bühne, in `gestaltung/raum.css`
 * zur Strichzeichnung mit Nummern umgefärbt.
 */
export function Blattkopf({ titel, aufgabe, name, herkunft }: { titel: string; aufgabe: string; name: string; herkunft: string }) {
  return (
    <div className="raum-blattkopf hidden print:flex">
      <p className="font-display font-bold">{titel}</p>
      <p>{aufgabe}</p>
      <p>
        {name}: ____________________
        <small>{herkunft}</small>
      </p>
    </div>
  );
}

export function Blattfragen({
  fragen,
  nummer,
  loesung,
}: {
  fragen: Record<Station, string>;
  nummer: (s: Station) => number;
  loesung: string;
}) {
  return (
    <div className="raum-blattfragen hidden print:block">
      <ul>
        {FOLGE.map((s) => (
          <li key={s}>
            <svg viewBox="-10 -10 20 20" aria-hidden="true">
              <path d="M0-9 2.6-6.4 6.4-6.4 6.4-2.6 9 0 6.4 2.6 6.4 6.4 2.6 6.4 0 9-2.6 6.4-6.4 6.4-6.4 2.6-9 0-6.4-2.6-6.4-6.4-2.6-6.4Z" />
            </svg>
            {fragen[s]}
          </li>
        ))}
      </ul>
      <p>
        {loesung}: {FOLGE.map(nummer).join(' · ')}
      </p>
    </div>
  );
}
