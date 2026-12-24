/**
 * Alle Cache-Tags (ADR 0004). Keine Freitext-Tags im Code – nur diese Funktionen.
 * Server Actions der Verwaltung rufen `updateTag(...)` mit genau diesen Werten auf.
 */
export const TAG = {
  veranstaltungen: 'veranstaltungen',
  veranstaltung: (id: string) => `veranstaltung:${id}`,
  /** Anmeldezahlen (Platzzählung) – alle bzw. je Veranstaltung */
  anmeldungen: 'anmeldungen',
  anmeldungenVon: (id: string) => `anmeldungen:${id}`,
  nachrichten: 'nachrichten',
  nachricht: (id: string) => `nachricht:${id}`,
  ankuendigungen: 'ankuendigungen',
  kurse: 'kurse',
  wissen: 'wissen',
  seiteninhalt: (bereich: string) => `seiteninhalt:${bereich}`,
  gebetszeiten: 'gebetszeiten',
  gebetszeitenMonat: (jahrMonat: string) => `gebetszeiten:${jahrMonat}`,
  medien: 'medien',
  einstellungen: 'einstellungen',
  quran: 'quran',
  // Lauf Gemeinde-Plattform
  hadith: 'hadith',
  elifbe: 'elifbe',
  tajwid: 'tajwid',
  seiten: 'seiten',
  seite: (id: string) => `seite:${id}`,
  menue: 'menue',
  weiterleitungen: 'weiterleitungen',
  anzeige: 'anzeige',
  kalender: 'kalender',
  hatim: 'hatim',
  hatimVon: (id: string) => `hatim:${id}`,
  /** Dienste und Zusagen (Ehrenamt): freie Plätze auf den öffentlichen Seiten */
  dienste: 'dienste',
  rezitation: (id: string) => `rezitation:${id}`,
  rezitationen: 'rezitationen',
  /** Reihenfolge und Sichtbarkeit der Startseiten-Abschnitte (F-40) */
  startseite: 'startseite',
  // Lauf Lern-App (ADR 0039 Nr. 2, KERN 4.0 §2.3): Kursverzeichnis und Pakete tragen beide Tags; jede Freigabe,
  // Veröffentlichung und jedes Zurückziehen ruft `updateTag(TAG.lernappKurs(id))`, der Import `updateTag(TAG.lernapp)`.
  lernapp: 'lernapp',
  /**
   * je Kurs der Datenbank (`de`, `tr`, `ar`, `islam`, `koran`). Gleiche Schreibweise wie der CDN-Tag `Vercel-Cache-Tag`
   * der Paket-Routen (ADR 0039, Fortschreibung S5 Nr. 7) – deshalb Bindestrich statt Doppelpunkt.
   */
  lernappKurs: (id: string) => `lernapp-kurs-${id}`,
} as const;

/** Tags, die beim Start verfallen (ADR 0017) – alle inhaltsbezogenen Listen-Tags. */
export const START_TAGS = [
  TAG.veranstaltungen,
  TAG.anmeldungen,
  TAG.nachrichten,
  TAG.ankuendigungen,
  TAG.kurse,
  TAG.wissen,
  TAG.gebetszeiten,
  TAG.medien,
  TAG.einstellungen,
  TAG.quran,
  TAG.hadith,
  TAG.elifbe,
  TAG.tajwid,
  TAG.seiten,
  TAG.menue,
  TAG.weiterleitungen,
  TAG.anzeige,
  TAG.kalender,
  TAG.hatim,
  TAG.dienste,
  TAG.rezitationen,
  TAG.startseite,
  TAG.lernapp,
  'seiteninhalt',
] as const;
