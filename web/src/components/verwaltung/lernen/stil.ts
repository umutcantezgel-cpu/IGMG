/** Gemeinsame Klassen der Verwaltung „Lernen und Aufnahme“ (nur Tokens aus globals.css). */
/** Abschnitt einer Detailseite: ein Strich statt eines weißen Kastens (ADR 0055) */
export const karte = 'flex min-w-0 flex-col gap-4 border-t-2 border-tinte pt-5 pb-2';
const pilleBasis = 'inline-flex items-center rounded-pill px-3 py-0.5 text-16 font-bold';
export const pille = `${pilleBasis} whitespace-nowrap`;
export const pilleGut = `${pille} bg-gruen-50 text-gruen-800`;
export const pilleWarnung = `${pille} bg-warnung-toenung text-warnung`;
export const pilleFehler = `${pille} bg-fehler-toenung text-fehler`;
export const pilleNeutral = `${pille} bg-sand text-tinte-2`;
/** Für längere Angaben (z. B. „Widerrufen am …“): darf umbrechen, damit nichts über den Rand ragt. */
export const pilleFehlerLang = `${pilleBasis} bg-fehler-toenung text-fehler text-pretty`;
export const feldKlein = 'min-h-12 w-full min-w-0 rounded-md border border-rand bg-weiss px-3 text-18';
export const ansichtLink = 'inline-flex min-h-12 items-center rounded-pill border px-4 font-bold no-underline';
export const ansichtAktiv = 'border-gruen-950 bg-gruen-950 text-weiss hover:text-weiss';
export const ansichtInaktiv = 'border-rand bg-weiss text-tinte hover:bg-gruen-50 hover:text-tinte';

/** Kalendertag „JJJJ-MM-TT“ als Date (Mittag UTC), damit die Berliner Formatierung den richtigen Tag zeigt. */
export const alsTag = (datum: string) => new Date(`${datum}T12:00:00Z`);
