import type { DingName } from '@/components/website/ornament/Dinge';

/**
 * Welche Zeichnung ein Beitrag ohne Foto trägt (ADR 0055, Welle 13): zuerst ein Stichwort im deutschen Titel, dann die Rubrik. Die
 * Zeichnung ordnet ein, sie behauptet nichts über das Ereignis; wo weder Stichwort noch Rubrik etwas hergeben, bleibt es bei
 * der Fliese (`null`). Reihenfolge der Stichwörter = Vorrang.
 */
const STICHWORT: readonly (readonly [RegExp, DingName])[] = [
  [/gebetszeit|uhrzeit|sommerzeit|winterzeit|öffnungszeit/, 'uhr'],
  [/ramadan|ramazan|iftar|fasten|sahur/, 'datteln'],
  [/spende|sadaka|zakat|zekat|fitra|fidya|bedürftig|hilfsaktion|hasene/, 'sadakastein'],
  [/küche|kochen|kochkurs|suppe|(?<!inter)essen\b|mahlzeit|aşure|aschure|kermes/, 'kessel'],
  [/hadsch|umra|pilger/, 'koffer'],
  [/imam|hodscha|predigt|hutba|khutba|freitagsgebet/, 'kanzel'],
  [/koran|quran|qur['’]an|hatim|rezitation/, 'buch'],
  [/bibliothek|bücher|buch\b|lesung/, 'regal'],
  [/camp\b|freizeit|ausflug|zelt|fahrt\b/, 'zelt'],
  [/bau\b|umbau|neubau|bauarbeit|erweiterung|renovier|sanier/, 'plan'],
  [/eröffnung|einweihung|offene[nr]? (moschee|tür)|willkommen/, 'tuer'],
  [/dialog|begegnung|nachbar|frühstück|\btee\b|treffen/, 'tee'],
  [/kurs(e|en|es)?\b|unterricht|schule|seminar|prüfung|nachhilfe/, 'tafel'],
  [/versammlung|\bwahl|einladung|rundbrief|newsletter/, 'brief'],
  [/kalender|termin|feiertag|\bbayram|opferfest|fest\b/, 'kalender'],
  [/teppich/, 'teppich'],
  [/waschraum|waschräume|brunnen/, 'brunnen'],
];
/** Trauerfall: Hier bleibt es bei der ruhigen Fliese, und nach dem Anlegen beim leisen Hinweis */
const TRAUER = /trauer|verstorben|beerdigung|todesfall|dschanaza|janaza|cenaze/;
export const istTrauer = (titel: string): boolean => TRAUER.test(titel.toLocaleLowerCase('de'));
const RUBRIK: Partial<Record<string, DingName>> = {
  ankuendigung: 'brief',
  bildung: 'tafel',
  religioes: 'teppich',
  soziales: 'tee',
  veranstaltung: 'kalender',
};

export function dingFuerNachricht({ titel, kategorie }: { titel: string; kategorie: string }): DingName | null {
  if (istTrauer(titel)) return null;
  const t = titel.toLocaleLowerCase('de');
  return STICHWORT.find(([muster]) => muster.test(t))?.[1] ?? RUBRIK[kategorie] ?? null;
}
