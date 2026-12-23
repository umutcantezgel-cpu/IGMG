/** Aussehen einer Antwort in den Radiogruppen (`Auswahl`, `Optionsgruppe`, `Wahlgruppe`): Platte und Ziffer im Stern */
export const OPTION =
  'option flex min-h-14 items-center gap-4 border-2 px-4 py-2 text-20 md:text-24 transition-colors duration-(--dauer-rueckmeldung) peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-gruen-950 md:min-h-16 md:px-5';
export const OPTION_ZIFFER =
  'option-ziffer inline-flex size-9 shrink-0 items-center justify-center font-display text-18 font-bold sternform md:size-11';

/** [Platte, Ziffer] nach dem Stand: richtig, daneben, gewählt, offen – nach dem Prüfen tritt der Rest zurück */
export function optionsfarben(gewaehlt: boolean, richtig: boolean | null): readonly [string, string] {
  if (richtig) return ['border-gruen-700 bg-gruen-700 text-weiss', 'bg-weiss text-tinte'];
  if (richtig === false)
    return gewaehlt
      ? ['border-fehler bg-fehler-toenung text-fehler', 'bg-fehler text-weiss']
      : ['border-linie text-tinte-2', 'bg-gruen-100 text-tinte'];
  return gewaehlt
    ? ['border-gruen-950 bg-gruen-950 text-weiss', 'bg-gold text-tinte']
    : ['border-rand bg-weiss hover:border-tinte', 'bg-gruen-100 text-tinte'];
}

/** Bühne einer Aufgabe: ab `lg` links die Vorgabe, rechts die Antworten und darunter der Knopf (lernapp.css) */
export const NEBENEINANDER = 'nebeneinander';
