const knapp = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Berlin' });
const monat = new Intl.DateTimeFormat('de-DE', { month: 'short', timeZone: 'Europe/Berlin' });

/** „12. Okt. 2026“ – die knappe Form für die Zeile unter dem Titel (Verwaltung ist nur Deutsch) */
export const datumKnapp = (d: Date) => knapp.format(d);

/** „Okt“ für das Tagesblatt links in der Zeile */
export const monatKurz = (d: Date) => monat.format(d).replace('.', '');
