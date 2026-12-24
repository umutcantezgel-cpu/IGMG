import type { Aktion } from '@/lib/rechte/matrix';

/** Funktionsschalter (ADR 0035), ohne den ein Modul nicht erscheint (Seiten antworten dann mit 404). */
export type ModulFunktion = 'lernplattform' | 'konten' | 'lernapp' | 'ehrenamt';

/**
 * Module der Verwaltung (V01–V14 + Einstellungen) in der Reihenfolge der Seitenleiste. Ein Modul erscheint nur, wenn
 * es gebaut ist (`gebaut`, setzt der Orchestrator bei der Abnahme) und die Rolle eines der Leserechte hat (`recht`).
 * Alle Module sind vorab eingetragen, damit parallele Pakete (Welle C) diese Datei nicht ändern (E-027, E-031).
 * Die Fächer (`fach`) gliedern die Seitenleiste; innerhalb eines Fachs gilt die Reihenfolge dieser Liste, das Häufigste zuerst.
 */
export type ModulSchluessel =
  | 'uebersicht'
  | 'veranstaltungen'
  | 'neuigkeiten'
  | 'ankuendigungen'
  // Aushänge, Beiträge und Story-Bilder aus Terminen (ADR 0055)
  | 'aushang'
  // Türschilder, Namensschilder, Briefbogen … zum Drucken (ADR 0055)
  | 'druckwerkstatt'
  | 'seiteninhalte'
  | 'seiten'
  | 'menues'
  | 'startseite'
  | 'weiterleitungen'
  | 'wissen'
  | 'freigaben'
  | 'kurse'
  | 'gruppen'
  | 'lernende'
  | 'lehrplan'
  | 'gebetszeiten'
  | 'eingaenge'
  | 'postfach'
  | 'tickets'
  | 'kinderschutz'
  | 'gemeindeImBlick'
  | 'koran'
  | 'medien'
  | 'rezitationen'
  | 'benutzer'
  | 'gemeindeKonten'
  | 'audit'
  | 'styleguide'
  | 'startklar'
  | 'einstellungen'
  // Lauf Gemeinde-Plattform, Kür A (H-K01–H-K04)
  | 'hatim'
  | 'besondereTage'
  | 'newsletter'
  // Kür (O-K05): Bildschirm-Anzeige im Gebetsraum
  | 'anzeige'
  // Dienste und Helfende (Dienstwand, ADR 0055 Welle 25)
  | 'ehrenamt'
  // Lauf Lern-App (L3-06, PLAN §7.1): Übersicht, Kurse, Sprachprüfung, Audio-Studio, Meldungen, Quellen
  | 'lernapp';
export type ModulIcon = ModulSchluessel;
/**
 * Fächer der Verwaltung (Auftrag Welle 14, löst die feste Gliederung in drei Gruppen aus H-B05 ab): Danach ordnen sich
 * Seitenleiste, Leiste am Tablet, Sprungwand und Seitenkopf. Ein Fach erscheint nur, wenn die Person eines seiner Module sieht.
 */
export const FAECHER = ['website', 'unterricht', 'religion', 'aushang', 'kommunikation', 'betrieb'] as const;
export type Fach = (typeof FAECHER)[number];

export type Modul = {
  schluessel: ModulSchluessel;
  pfad: string;
  recht: Aktion | readonly Aktion[];
  icon: ModulIcon;
  gebaut: boolean;
  /** Fach der Seitenleiste; ohne Fach steht das Modul darüber (Übersicht, Gemeinde im Blick) */
  fach?: Fach;
  funktion?: ModulFunktion;
  /** Schlüssel des Namens unter `verwaltung`; sonst `module.<schluessel>` */
  name?: string;
};

/**
 * Module mit einem Zähler. Übersicht, Seitenleiste und Sprungwand nennen dieselbe Zahl: Gezählt wird einmal je Anfrage in
 * `ladeZaehler` (`server/queries/verwaltung/uebersicht.ts`). Koran-Texte zur Prüfung zählen bei „Freigaben“ mit.
 */
export const ZAEHLER_MODULE = [
  'neuigkeiten',
  'veranstaltungen',
  'ankuendigungen',
  'freigaben',
  'eingaenge',
  'postfach',
  'tickets',
  'kinderschutz',
  'anzeige',
  'lernapp',
] as const satisfies readonly ModulSchluessel[];
export type ZaehlerModul = (typeof ZAEHLER_MODULE)[number];

/**
 * Handlungsmodule: Ihre Zähler zeigen Arbeit, die wartet (Freigaben, Eingänge, Nachrichten, Tickets). Die übrigen Zähler
 * sind Bestand (Neuigkeiten, Veranstaltungen, Ankündigungen) und sehen anders aus.
 */
export const HANDLUNGS_MODULE = [
  'freigaben',
  'eingaenge',
  'postfach',
  'tickets',
  'kinderschutz',
  'anzeige',
  'lernapp',
] as const satisfies readonly ZaehlerModul[];

/** Ab hier zählt niemand mehr nach: Über 200 steht „200+“ (so weit reicht auch die Warteschlange der Freigaben). */
export const VIELE = 200;
export const zaehlerText = (anzahl: number): string => (anzahl > VIELE ? `${VIELE}+` : String(anzahl));

/**
 * Freigaben in dieser Menge sind ein Dauerauftrag (Bausteine der Lern-App), keine Post von heute: Die Übersicht legt sie als Zahl
 * unter das Brett, und die Leisten zählen sie nicht als wartend. Gold heißt nur dann „heute zu tun“.
 */
export const istDauerauftrag = (modul: ModulSchluessel, anzahl = 0): boolean => modul === 'freigaben' && anzahl > VIELE;

export const MODULE: readonly Modul[] = [
  { schluessel: 'uebersicht', pfad: '/verwaltung', recht: 'uebersicht.lesen', icon: 'uebersicht', gebaut: true },
  // Leitung (AUFTRAG 3.10): Kennzahlen ohne Personendaten
  {
    schluessel: 'gemeindeImBlick',
    pfad: '/verwaltung/gemeinde-im-blick',
    recht: 'leitung.lesen',
    icon: 'gemeindeImBlick',
    gebaut: true,
  },
  {
    schluessel: 'neuigkeiten',
    pfad: '/verwaltung/neuigkeiten',
    recht: 'nachricht.lesen',
    icon: 'neuigkeiten',
    gebaut: true,
    fach: 'website',
  },
  {
    schluessel: 'veranstaltungen',
    pfad: '/verwaltung/veranstaltungen',
    recht: 'veranstaltung.lesen',
    icon: 'veranstaltungen',
    gebaut: true,
    fach: 'website',
  },
  {
    schluessel: 'ankuendigungen',
    pfad: '/verwaltung/ankuendigungen',
    recht: 'ankuendigung.lesen',
    icon: 'ankuendigungen',
    gebaut: true,
    fach: 'website',
  },
  // F-40: Reihenfolge und Sichtbarkeit der Startseiten-Abschnitte
  {
    schluessel: 'startseite',
    pfad: '/verwaltung/startseite',
    recht: 'startseite.bearbeiten',
    icon: 'startseite',
    gebaut: true,
    fach: 'website',
  },
  {
    schluessel: 'seiteninhalte',
    pfad: '/verwaltung/seiteninhalte',
    recht: ['seiteninhalt.lesen', 'organisationsinhalt.bearbeiten'],
    icon: 'seiteninhalte',
    gebaut: true,
    fach: 'website',
  },
  // CMS (ADR 0032): freie Seiten, Menüs, Weiterleitungen; die Freigaben dazu liegen bei „Gebet & Koran“
  { schluessel: 'seiten', pfad: '/verwaltung/seiten', recht: 'seite.lesen', icon: 'seiten', gebaut: true, fach: 'website' },
  { schluessel: 'menues', pfad: '/verwaltung/menues', recht: 'menue.bearbeiten', icon: 'menues', gebaut: true, fach: 'website' },
  { schluessel: 'medien', pfad: '/verwaltung/medien', recht: 'medium.lesen', icon: 'medien', gebaut: true, fach: 'website' },
  {
    schluessel: 'weiterleitungen',
    pfad: '/verwaltung/weiterleitungen',
    recht: 'weiterleitung.bearbeiten',
    icon: 'weiterleitungen',
    gebaut: true,
    fach: 'website',
  },
  { schluessel: 'kurse', pfad: '/verwaltung/kurse', recht: 'kurs.lesen', icon: 'kurse', gebaut: true, fach: 'unterricht' },
  // Lernplattform (H-L01…L03): nur mit eingeschaltetem Schalter `lernplattform`
  {
    schluessel: 'gruppen',
    pfad: '/verwaltung/gruppen',
    recht: 'gruppe.lesen',
    icon: 'gruppen',
    gebaut: true,
    fach: 'unterricht',
    funktion: 'lernplattform',
  },
  {
    schluessel: 'lernende',
    pfad: '/verwaltung/lernende',
    recht: 'lernende.lesen',
    icon: 'lernende',
    gebaut: true,
    fach: 'unterricht',
    funktion: 'lernplattform',
  },
  {
    schluessel: 'lehrplan',
    pfad: '/verwaltung/lehrplan',
    recht: 'gruppe.lesen',
    icon: 'lehrplan',
    gebaut: true,
    fach: 'unterricht',
    funktion: 'lernplattform',
  },
  // Lern-App (L3-06, PLAN §7.1): nur mit Schalter `lernapp`; Einstieg der Rolle „Sprachprüfung“ (ADR 0041, Fortschreibung S-L1)
  {
    schluessel: 'lernapp',
    pfad: '/verwaltung/lernapp',
    recht: 'lernapp.lesen',
    icon: 'lernapp',
    gebaut: true,
    fach: 'unterricht',
    funktion: 'lernapp',
  },
  {
    schluessel: 'gebetszeiten',
    pfad: '/verwaltung/gebetszeiten',
    recht: 'gebetszeiten.lesen',
    icon: 'gebetszeiten',
    gebaut: true,
    fach: 'religion',
  },
  {
    schluessel: 'besondereTage',
    pfad: '/verwaltung/besondere-tage',
    recht: 'kalender.bearbeiten',
    icon: 'besondereTage',
    gebaut: true,
    fach: 'religion',
  },
  // Koran & Hadith (H-Q03/Q04, ADR 0030): Ausgaben, Wortbedeutungen, Tajwid-Texte, Hadith; was zur Prüfung steht, zählt bei „Freigaben“
  {
    schluessel: 'koran',
    pfad: '/verwaltung/koran',
    recht: ['quran.bearbeiten', 'hadith.bearbeiten', 'religioes.freigeben'],
    icon: 'koran',
    gebaut: true,
    fach: 'religion',
  },
  // Rezitations-Werkstatt (O-Q02, ADR 0029): religiöse Prüfung und Administration
  {
    schluessel: 'rezitationen',
    pfad: '/verwaltung/rezitationen',
    recht: 'rezitation.bearbeiten',
    icon: 'rezitationen',
    gebaut: true,
    fach: 'religion',
  },
  { schluessel: 'hatim', pfad: '/verwaltung/hatim', recht: 'hatim.bearbeiten', icon: 'hatim', gebaut: true, fach: 'religion' },
  // F-40: Themen „Islamisches Wissen“ pflegen; öffentlich erst nach der religiösen Freigabe (ADR 0030)
  { schluessel: 'wissen', pfad: '/verwaltung/wissen', recht: 'wissen.bearbeiten', icon: 'wissen', gebaut: true, fach: 'religion' },
  { schluessel: 'freigaben', pfad: '/verwaltung/freigaben', recht: 'freigabe.lesen', icon: 'freigaben', gebaut: true, fach: 'religion' },
  {
    schluessel: 'aushang',
    pfad: '/verwaltung/aushang',
    recht: 'veranstaltung.lesen',
    icon: 'aushang',
    gebaut: true,
    fach: 'aushang',
  },
  {
    schluessel: 'druckwerkstatt',
    pfad: '/verwaltung/druckwerkstatt',
    // Die Bildungsarbeit druckt Urkunden und Schilder für ihre Gruppen
    recht: ['veranstaltung.lesen', 'gruppe.lesen'],
    icon: 'druckwerkstatt',
    gebaut: true,
    fach: 'aushang',
    name: 'druckwerkstatt.modul',
  },
  // Anzeige im Gebetsraum (O-K05): Redaktion pflegt Folien; religiöse Prüfung gibt Vers- und Hadith-Folien frei
  {
    schluessel: 'anzeige',
    pfad: '/verwaltung/anzeige',
    recht: ['anzeige.bearbeiten', 'religioes.freigeben'],
    icon: 'anzeige',
    gebaut: true,
    fach: 'aushang',
  },
  {
    schluessel: 'eingaenge',
    pfad: '/verwaltung/eingaenge',
    recht: [
      'eingang.kontakt.lesen',
      'eingang.veranstaltungsanmeldung.lesen',
      'eingang.voranmeldung.lesen',
      'eingang.mitgliedsantrag.lesen',
      'eingang.moschee_anfrage.lesen',
    ],
    icon: 'eingaenge',
    gebaut: true,
    fach: 'kommunikation',
  },
  {
    schluessel: 'postfach',
    pfad: '/verwaltung/postfach',
    recht: 'postfach.nutzen',
    icon: 'postfach',
    gebaut: true,
    fach: 'kommunikation',
  },
  {
    schluessel: 'tickets',
    pfad: '/verwaltung/tickets',
    recht: ['ticket.lesen', 'ticket.anlegen'],
    icon: 'tickets',
    gebaut: true,
    fach: 'kommunikation',
  },
  {
    schluessel: 'newsletter',
    pfad: '/verwaltung/newsletter',
    recht: 'newsletter.lesen',
    icon: 'newsletter',
    gebaut: true,
    fach: 'kommunikation',
  },
  // Kinderschutz (S-08, S-11): nur Rolle kinderschutz – nie über „Administration darf alles“ (ADR 0026)
  {
    schluessel: 'kinderschutz',
    pfad: '/verwaltung/kinderschutz',
    recht: 'meldung.chat.lesen',
    icon: 'kinderschutz',
    gebaut: true,
    fach: 'kommunikation',
  },
  // Dienstwand (Welle 25): steht vorn im Fach, denn die Redaktion sieht hier sonst nichts und braucht es jede Woche
  {
    schluessel: 'ehrenamt',
    pfad: '/verwaltung/ehrenamt',
    recht: 'ehrenamt.bearbeiten',
    icon: 'ehrenamt',
    gebaut: true,
    fach: 'betrieb',
    funktion: 'ehrenamt',
    name: 'ehrenamt.modul',
  },
  { schluessel: 'benutzer', pfad: '/verwaltung/benutzer', recht: 'benutzer.lesen', icon: 'benutzer', gebaut: true, fach: 'betrieb' },
  {
    schluessel: 'gemeindeKonten',
    pfad: '/verwaltung/gemeinde-konten',
    recht: 'gemeindekonto.lesen',
    icon: 'gemeindeKonten',
    gebaut: true,
    fach: 'betrieb',
    funktion: 'konten',
  },
  { schluessel: 'audit', pfad: '/verwaltung/audit', recht: 'audit.lesen', icon: 'audit', gebaut: true, fach: 'betrieb' },
  {
    schluessel: 'startklar',
    pfad: '/verwaltung/startklar',
    recht: 'einstellung.bearbeiten',
    icon: 'startklar',
    gebaut: true,
    fach: 'betrieb',
  },
  {
    schluessel: 'einstellungen',
    pfad: '/verwaltung/einstellungen',
    recht: 'einstellung.bearbeiten',
    icon: 'einstellungen',
    gebaut: true,
    fach: 'betrieb',
  },
  {
    schluessel: 'styleguide',
    pfad: '/verwaltung/styleguide',
    recht: 'styleguide.lesen',
    icon: 'styleguide',
    gebaut: true,
    fach: 'betrieb',
  },
];

/** Hat die Rolle eines der Leserechte des Moduls? */
export function rechtListe(m: Modul): readonly Aktion[] {
  return typeof m.recht === 'string' ? [m.recht] : m.recht;
}

/** Fach eines Moduls für Farbe und Zeichen; was über den Fächern steht, trägt die Farbe des Betriebs */
export const fachVon = (m: ModulSchluessel): Fach => MODULE.find((x) => x.schluessel === m)?.fach ?? 'betrieb';

/** Modul zu einer Adresse; der längste passende Pfad gewinnt, die Übersicht zählt nicht */
export function modulZu(pfad: string): Modul | undefined {
  return MODULE.filter((m) => m.pfad !== '/verwaltung' && (pfad === m.pfad || pfad.startsWith(`${m.pfad}/`))).sort(
    (a, b) => b.pfad.length - a.pfad.length,
  )[0];
}
