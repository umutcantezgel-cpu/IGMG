import type { Pfad } from '@/i18n/routing';

/** Stelle in einem Band */
export type Stelle = { band: string; anker: string };

/**
 * Welche Seite zu welchem Kapitel gehört. `*` steht für ein Stück der Adresse (eine Kennung). Ein Muster gilt auch für alles
 * darunter; das genaueste gewinnt. Reine Daten: Das Band im Seitenkopf rechnet sein Ziel im Browser aus.
 */
/** Muster einer Adresse → Kapitel; leer: Zu dieser Seite gibt es keines, auch nicht das ihres Bereichs */
export type Orte = Readonly<Record<string, Kapitelziel | ''>>;
type Kapitelziel = `${string}#${string}`;

export const ORTE_VERWALTUNG: Orte = {
  '/verwaltung': 'redaktion#uebersicht',
  '/verwaltung/konto': 'redaktion#mein-konto',
  '/verwaltung/gemeinde-im-blick': 'redaktion#gemeinde-im-blick',

  // Website
  '/verwaltung/neuigkeiten': 'redaktion#neuigkeit-schreiben',
  '/verwaltung/veranstaltungen': 'redaktion#veranstaltung-anlegen',
  '/verwaltung/ankuendigungen': 'redaktion#ankuendigung',
  '/verwaltung/startseite': 'redaktion#startseite',
  '/verwaltung/seiteninhalte': 'redaktion#seiteninhalte',
  '/verwaltung/seiteninhalte/dachverband': 'redaktion#dachverband',
  '/verwaltung/seiteninhalte/hadsch-umra': 'redaktion#hadsch-umra',
  '/verwaltung/seiten': 'redaktion#eigene-seite',
  '/verwaltung/menues': 'redaktion#menues',
  '/verwaltung/medien': 'redaktion#medien',
  '/verwaltung/weiterleitungen': 'redaktion#weiterleitungen',

  // Unterricht
  '/verwaltung/kurse': 'bildung#kurs-aendern',
  '/verwaltung/gruppen': 'bildung#kinder-in-gruppe',
  '/verwaltung/gruppen/neu': 'bildung#gruppe-anlegen',
  '/verwaltung/lernende': 'bildung#eltern-anrufen',
  '/verwaltung/lernende/tabelle': 'bildung#schuelertabelle',
  '/verwaltung/lernende/import': 'bildung#google-tabelle',
  '/verwaltung/lehrplan': 'bildung#lehrplan-ordnen',
  '/verwaltung/lehrplan/planer': 'bildung#unterricht-planen',

  // Lern-App: Übersicht und Quellen erklärt, was wann erscheint; religiöse Bausteine und Sprache haben ihre eigenen Bände
  '/verwaltung/lernapp': 'lernapp-imam-hoca#sichtbar',
  '/verwaltung/lernapp/religioes': 'lernapp-imam-hoca#warteschlange',
  '/verwaltung/lernapp/religioes/*': 'lernapp-imam-hoca#pruefen',
  '/verwaltung/lernapp/sprachpruefung': 'lernapp-sprachpruefung#warteschlange',
  '/verwaltung/lernapp/sprachpruefung/*': 'lernapp-sprachpruefung#beurteilen',
  '/verwaltung/lernapp/pruefende': 'lernapp-sprachpruefung#pruefende',
  '/verwaltung/lernapp/meldungen': 'lernapp-sprachpruefung#meldungen',
  '/verwaltung/lernapp/befunde': 'lernapp-sprachpruefung#befunde',

  // Gebet und Koran: Prüfen und Freigeben steht im Band für Imam und Hoca, das Einstellen bei der Redaktion
  '/verwaltung/gebetszeiten': 'redaktion#gebetszeiten',
  '/verwaltung/besondere-tage': 'redaktion#besondere-tage',
  '/verwaltung/koran': 'redaktion#koran-hadith',
  '/verwaltung/koran/ausgaben': 'imam#uebersetzung',
  '/verwaltung/koran/hadith': 'imam#hadith',
  '/verwaltung/koran/tajwid': 'imam#tajwid',
  '/verwaltung/koran/woerter': 'imam#wortbedeutungen',
  '/verwaltung/rezitationen': 'redaktion#rezitationen',
  '/verwaltung/rezitationen/neu': 'imam#sure-aufnehmen',
  '/verwaltung/rezitationen/*/abgleich': 'imam#abgleich',
  '/verwaltung/hatim': 'redaktion#hatim',
  '/verwaltung/wissen': 'redaktion#wissen',
  '/verwaltung/freigaben': 'redaktion#freigaben',

  // Aushang und Druck
  '/verwaltung/aushang': 'redaktion#aushang',
  '/verwaltung/druckwerkstatt': 'redaktion#druckwerkstatt',
  '/verwaltung/anzeige': 'redaktion#anzeige',
  '/verwaltung/anzeige/neu': 'redaktion#folie-anlegen',
  '/verwaltung/anzeige/einstellungen': 'redaktion#anzeige-einstellen',

  // Post
  '/verwaltung/eingaenge': 'redaktion#eingaenge',
  '/verwaltung/postfach': 'redaktion#nachrichten',
  '/verwaltung/tickets': 'redaktion#tickets',
  '/verwaltung/newsletter': 'redaktion#newsletter',
  '/verwaltung/kinderschutz': 'kinderschutz#meldung-ist-da',
  '/verwaltung/kinderschutz/*': 'kinderschutz#meldung-bearbeiten',
  '/verwaltung/kinderschutz/protokoll': 'kinderschutz#moderationsprotokoll',

  // Betrieb
  '/verwaltung/ehrenamt': 'ehrenamt#wo-fehlt-jemand',
  '/verwaltung/ehrenamt/neu': 'ehrenamt#dienst-anlegen',
  '/verwaltung/ehrenamt/*': 'ehrenamt#dienst-aendern',
  '/verwaltung/ehrenamt/tafel': 'ehrenamt#tafel-decken',
  '/verwaltung/benutzer': 'redaktion#konto-verwalten',
  '/verwaltung/benutzer/einladen': 'redaktion#person-einladen',
  '/verwaltung/gemeinde-konten': 'redaktion#gemeinde-konten',
  '/verwaltung/audit': 'redaktion#protokoll',
  '/verwaltung/startklar': 'redaktion#startklar',
  '/verwaltung/einstellungen': 'redaktion#einstellungen',
  '/verwaltung/styleguide': 'redaktion#styleguide',
};

/**
 * „Mein Bereich“: Dieselbe Seite sehen Eltern, Lehrkräfte und Lernende, jede Person hat aber nur ihre Bände. Deshalb steht hier je Seite
 * eine Liste: Es gilt das erste Kapitel aus einem eigenen Band, die übrigen eigenen nennt das Blatt unter „Mehr dazu“. Eine Seite
 * ohne passendes Kapitel trägt kein Band; `orteVon` (mein-bereich.ts) rechnet das je Konto und Sprache aus.
 */
export const ORTE_MEIN_BEREICH: Partial<Record<Pfad, readonly Kapitelziel[]>> = {
  '/mein-bereich': [
    'lehrkraefte#anwesenheit',
    'eltern#kind-abmelden',
    'imam#freigeben',
    'lernapp-lernende#gruppe',
    'eltern#lehrkraft-schreiben',
    'lernapp-lernende#anfangen',
  ],
  '/mein-bereich/kinder': ['eltern#heft-ansehen', 'eltern#kind-abmelden', 'eltern#lehrkraft-schreiben'],
  '/mein-bereich/kinder/[id]': ['eltern#spaeter-abmelden', 'eltern#heft-ansehen', 'eltern#einwilligung', 'eltern#zugang-kind'],
  '/mein-bereich/gruppen/[id]': ['eltern#lehrkraft-schreiben', 'lernapp-lernende#gruppe'],
  '/mein-bereich/gruppen/[id]/chat': ['lehrkraefte#eltern-schreiben', 'lehrkraefte#nachricht-entfernen', 'eltern#lehrkraft-schreiben'],

  '/mein-bereich/unterricht': ['lehrkraefte#anwesenheit', 'lehrkraefte#faellt-aus', 'lehrkraefte#eltern-schreiben'],
  '/mein-bereich/unterricht/[gruppe]': [
    'lehrkraefte#faellt-aus',
    'lehrkraefte#anwesenheit',
    'lehrkraefte#fortschritt',
    'lehrkraefte#aufgabe',
    'lehrkraefte#eltern-schreiben',
  ],
  '/mein-bereich/unterricht/[gruppe]/anwesenheit/[termin]': ['lehrkraefte#anwesenheit', 'lehrkraefte#anwesenheit-aendern'],
  '/mein-bereich/unterricht/[gruppe]/fortschritt': ['lehrkraefte#fortschritt', 'lehrkraefte#hifz'],
  '/mein-bereich/unterricht/[gruppe]/moderation': ['lehrkraefte#meldung', 'lehrkraefte#nachricht-entfernen', 'lehrkraefte#sorge'],
  '/mein-bereich/unterricht/[gruppe]/lern-app': [
    'lernapp-lehrkraefte#aufgabe-geben',
    'lernapp-lehrkraefte#stand',
    'lernapp-lehrkraefte#gruppenziel',
    'lernapp-lehrkraefte#schreibabgaben',
    'lehrkraefte#aufgabe',
  ],

  '/mein-bereich/hatim': ['eltern#hatim', 'imam#hatim-mitlesen'],
  '/mein-bereich/ehrenamt': ['eltern#mithelfen'],
  '/mein-bereich/benachrichtigungen': ['eltern#benachrichtigungen', 'eltern#email-am-tag'],
  '/mein-bereich/konto': [
    'eltern#meine-daten',
    'eltern#zweiter-faktor',
    'lehrkraefte#erste-anmeldung',
    'imam#erste-anmeldung',
    'lernapp-lernende#konto',
  ],
  // Lesezeichen erklärt die Seite selbst, kein Band hat ein Kapitel dazu
  '/mein-bereich/lesezeichen': [],
};

/** Stücke einer Adresse ohne Sprachpräfix, Suche und Anker */
const teile = (pfad: string) =>
  pfad
    .split(/[?#]/)[0]!
    .replace(/^\/(?:de|tr|en)(?=\/|$)/, '')
    .split('/')
    .filter(Boolean);

/** Passt der Anfang der Adresse? Rückgabe: wie genau (mehr Stücke zuerst, dann weniger Sterne), sonst -1. */
function genau(muster: string, stuecke: readonly string[]): number {
  const m = teile(muster);
  if (m.length > stuecke.length || !m.every((t, i) => t === '*' || t === stuecke[i])) return -1;
  return m.length * 10 - m.filter((t) => t === '*').length;
}

/** Das Kapitel zu einer Adresse der App */
export function ortZu(orte: Orte, pfad: string): Stelle | undefined {
  const stuecke = teile(pfad);
  let beste = -1;
  let ziel: string | undefined;
  for (const [muster, wohin] of Object.entries(orte)) {
    const g = genau(muster, stuecke);
    if (g > beste) [beste, ziel] = [g, wohin];
  }
  if (!ziel) return undefined;
  const [band, anker] = ziel.split('#');
  return { band: band!, anker: anker! };
}

/** Eine Kennung in der Adresse: Nummer, UUID oder ein ähnlich langes Kürzel mit Ziffern */
const istKennung = (t: string) => /^\d+$/.test(t) || (/\d/.test(t) && /^[\w-]{8,}$/.test(t));

/** Zeigen zwei Adressen dieselbe Seite, nur mit einem anderen Eintrag darin? (Bild des Handbuchs und offene Seite) */
export function selbeSeite(a: string, b: string): boolean {
  const [x, y] = [teile(a), teile(b)];
  return x.length === y.length && x.every((t, i) => t === y[i] || (istKennung(t) && istKennung(y[i]!)));
}
