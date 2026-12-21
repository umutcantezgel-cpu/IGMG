/**
 * Schülertabelle der Verwaltung (ADR 0054): Zeilenmodell, Reiter wie in der bisherigen Google-Tabelle der Gemeinde,
 * Zähler je Klasse, Filter, Sortierung, Ansicht in der Adresse und CSV-Export. Rein, ohne Datenbank und ohne
 * `server-only` – die Seite, die Client-Insel und der Export-Route-Handler rechnen mit denselben Funktionen, damit der
 * Export genau die sichtbare Ansicht trifft. Unit-Tests: `tests/unit/schuelertabelle-tabelle.test.ts`.
 */
import { zelle as csvZelle } from '@/lib/eingaenge/export';
import { alterAm, ELTERN_ROLLEN, ibanMaskiert, KLASSEN_VERWALTUNG, type ElternRolle, type KlasseVerwaltung } from './schueler';
import type { LernendeDaten } from './verwaltung';

export const GESCHLECHTER_TABELLE = ['maennlich', 'weiblich'] as const;
export type GeschlechtTabelle = (typeof GESCHLECHTER_TABELLE)[number];
export const STATUS_TABELLE = ['aktiv', 'pausiert', 'beendet'] as const;
export type StatusTabelle = (typeof STATUS_TABELLE)[number];

/** Elternteil in einer Zelle: Name, Telefon und Etikett (Mutter, Vater, sorgeberechtigt). E-Mail steht nie in der Tabelle. */
export type ElternZelle = { name: string; telefon: string | null; rolle: ElternRolle | null };

/** Jüngste Notiz: Text, Kalendertag (JJJJ-MM-TT) und Kürzel der Person, die sie geschrieben hat. */
export type NotizKurz = { text: string; am: string; kuerzel: string };

/**
 * Eine Zeile der Schülertabelle – entschlüsselt, aber datensparsam: keine Anschrift, keine E-Mail, die IBAN nur maskiert.
 * `gesundheit` und `sepa` sind null, solange der Schalter `anmeldung_beitrag` aus ist (Spalten ausgeblendet).
 */
export type SchuelerZeile = {
  id: string;
  /** Schüler-Mitgliedsnummer des Vereins („Öğrenci üyelik no.“) */
  nr: string | null;
  vorname: string;
  nachname: string;
  geburtsdatum: string | null;
  klasse: KlasseVerwaltung | null;
  geschlecht: GeschlechtTabelle | null;
  eltern1: ElternZelle | null;
  eltern2: ElternZelle | null;
  formularZurueckAm: string | null;
  gesundheit: string | null;
  /** Maskierte IBAN des SEPA-Mandats („DE02 •••• 2051“) oder null */
  sepa: string | null;
  notiz: NotizKurz | null;
  notizen: number;
  status: StatusTabelle;
  abgemeldetAm: string | null;
};

/** Reiter „Lehrkräfte“ (Eğitimciler): Gemeinde-Konten mit der Rolle Lehrkraft und ihre aktiven Gruppen – nur lesen. */
export type LehrkraftZeile = {
  id: string;
  name: string;
  email: string;
  gruppen: { id: string; name: string; rolle: 'lehrkraft' | 'aufsicht' }[];
  zugang: 'aktiv' | 'gesperrt' | 'unbestaetigt';
};

export const SPALTEN = [
  'nr',
  'vorname',
  'nachname',
  'geburtsdatum',
  'alter',
  'klasse',
  'geschlecht',
  'eltern1',
  'eltern2',
  'formular',
  'gesundheit',
  'sepa',
  'notiz',
  'status',
] as const;
export type Spalte = (typeof SPALTEN)[number];

/** Spalten, die nur mit dem Schalter `anmeldung_beitrag` erscheinen (Art. 9 DSGVO, Bankdaten). */
export const BEITRAG_SPALTEN: readonly Spalte[] = ['gesundheit', 'sepa'];

export function sichtbareSpalten(mitBeitrag: boolean): Spalte[] {
  return SPALTEN.filter((s) => mitBeitrag || !BEITRAG_SPALTEN.includes(s));
}

/** Filter je Spalte: Auswahl (feste Werte) oder Text (enthält, ohne Groß-/Kleinschreibung und Akzente). */
export const AUSWAHL_FILTER = {
  klasse: [...KLASSEN_VERWALTUNG, 'ohne'],
  geschlecht: [...GESCHLECHTER_TABELLE, 'ohne'],
  formular: ['ja', 'nein'],
  sepa: ['ja', 'nein'],
  status: STATUS_TABELLE,
} as const satisfies Partial<Record<Spalte, readonly string[]>>;
type AuswahlSpalte = keyof typeof AUSWAHL_FILTER;

export function istAuswahlSpalte(s: Spalte): s is AuswahlSpalte {
  return s in AUSWAHL_FILTER;
}

export const REITER = ['alle', 'kindergarten', 'jungen', 'maedchen', 'abgemeldet', 'lehrkraefte'] as const;
export type Reiter = (typeof REITER)[number];
/** Reiter mit Schülerzeilen (Lehrkräfte zeigen Konten, keine Lernenden). */
export type SchuelerReiter = Exclude<Reiter, 'lehrkraefte'>;

export type Sortierung = { spalte: Spalte; absteigend: boolean };
export type Ansicht = {
  reiter: Reiter;
  suche: string;
  sortierung: Sortierung | null;
  filter: Partial<Record<Spalte, string>>;
};
export const ANSICHT_START: Ansicht = { reiter: 'alle', suche: '', sortierung: null, filter: {} };

/* ------------------------------------------------------------------------------------------------------------------ */
/* Zeile aus dem entschlüsselten Datensatz                                                                               */
/* ------------------------------------------------------------------------------------------------------------------ */

const KLASSEN_SET: ReadonlySet<string> = new Set(KLASSEN_VERWALTUNG);
const ROLLEN_SET: ReadonlySet<string> = new Set(ELTERN_ROLLEN);

type ElternEintrag = NonNullable<LernendeDaten['eltern']>[number];

function elternZelle(e: ElternEintrag | undefined): ElternZelle | null {
  if (!e || (!e.name?.trim() && !e.telefon?.trim())) return null;
  return {
    name: e.name?.trim() ?? '',
    telefon: e.telefon?.trim() || null,
    rolle: e.rolle && ROLLEN_SET.has(e.rolle) ? (e.rolle as ElternRolle) : null,
  };
}

/**
 * Tabellenzeile aus Klartextspalten und entschlüsselten Daten. Unbekannte Klassen und Geschlechter (Altbestand) zeigen
 * leer; Anschrift und E-Mail-Adressen der Eltern kommen nie in die Zeile, die IBAN nur maskiert.
 */
export function zeileAus(
  roh: {
    id: string;
    status: StatusTabelle;
    mitgliedsnummer: string | null;
    formularZurueckAm: string | null;
    abgemeldetAm: string | null;
  },
  d: LernendeDaten,
  notiz: { letzte: NotizKurz | null; anzahl: number },
  mitBeitrag: boolean,
): SchuelerZeile {
  return {
    id: roh.id,
    nr: roh.mitgliedsnummer,
    vorname: d.vorname ?? '',
    nachname: d.nachname ?? '',
    geburtsdatum: d.geburtsdatum && /^\d{4}-\d{2}-\d{2}$/.test(d.geburtsdatum) ? d.geburtsdatum : null,
    klasse: d.klasse && KLASSEN_SET.has(d.klasse) ? (d.klasse as KlasseVerwaltung) : null,
    geschlecht: d.geschlecht === 'maennlich' || d.geschlecht === 'weiblich' ? d.geschlecht : null,
    eltern1: elternZelle(d.eltern?.[0]),
    eltern2: elternZelle(d.eltern?.[1]),
    formularZurueckAm: roh.formularZurueckAm,
    gesundheit: mitBeitrag ? d.gesundheit?.trim() || null : null,
    sepa: mitBeitrag && d.sepa?.iban ? ibanMaskiert(d.sepa.iban) : null,
    notiz: notiz.letzte,
    notizen: notiz.anzahl,
    status: roh.status,
    abgemeldetAm: roh.abgemeldetAm,
  };
}

/**
 * Elternteil 1 oder 2 in der Tabelle ändern: Name, Telefon und Etikett. E-Mail-Adresse und Herkunft (`quelle`) eines
 * vorhandenen Eintrags bleiben unberührt (die Adresse ändert nur die Detailansicht mit Vier-Augen-Regel); ein neuer
 * Eintrag ist `quelle: 'verwaltung'`. Leere Einträge am Ende fallen weg.
 */
export function setzeElternteil(
  eltern: readonly ElternEintrag[] | null | undefined,
  index: 0 | 1,
  wert: { name: string; telefon: string | null; rolle: ElternRolle | null },
): ElternEintrag[] {
  const liste: ElternEintrag[] = [...(eltern ?? [])];
  while (liste.length <= index) liste.push({ name: '', telefon: null, email: null, rolle: null, quelle: 'verwaltung' });
  liste[index] = { ...liste[index], name: wert.name.trim(), telefon: wert.telefon?.trim() || null, rolle: wert.rolle };
  while (liste.length && !liste[liste.length - 1].name && !liste[liste.length - 1].telefon && !liste[liste.length - 1].email) liste.pop();
  return liste;
}

/**
 * Die Werte einer Spalte aus einer Zeile – für die Tabelle: nach dem Speichern nur das gespeicherte Feld aus der Antwort
 * übernehmen (andere, noch laufende Änderungen derselben Zeile bleiben), bei einem Fehler nur dieses Feld zurücksetzen.
 */
export function feldAus(z: SchuelerZeile, spalte: Spalte): Partial<SchuelerZeile> {
  switch (spalte) {
    case 'formular':
      return { formularZurueckAm: z.formularZurueckAm };
    case 'status':
      return { status: z.status, abgemeldetAm: z.abgemeldetAm };
    case 'notiz':
      return { notiz: z.notiz, notizen: z.notizen };
    case 'alter':
      return { geburtsdatum: z.geburtsdatum };
    default:
      return { [spalte]: z[spalte] };
  }
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Text und Datum                                                                                                        */
/* ------------------------------------------------------------------------------------------------------------------ */

/**
 * Vergleichsform: klein, ohne Akzente, türkisches ı wie i („Ayşe“ ≙ „ayse“, „Işık“ ≙ „isik“, „Öztürk“ ≙ „ozturk“) – damit
 * Suche und Filter auch ohne türkische Tastatur treffen.
 */
export function falte(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/ı/g, 'i')
    .replace(/ß/g, 'ss')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Kalendertag „JJJJ-MM-TT“ als „TT.MM.JJJJ“; leer ohne gültiges Format. */
export function datumDe(iso: string | null | undefined): string {
  const m = iso ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso) : null;
  return m ? `${m[3]}.${m[2]}.${m[1]}` : '';
}

const tagMs = (iso: string) => Date.parse(`${iso}T12:00:00Z`);

/** Geburtstag im Jahr `jahr` als Zeitpunkt (29. Februar in Gemeinjahren: 1. März). */
const geburtstagMs = (geburtsdatum: string, jahr: number) => {
  const [, m, t] = geburtsdatum.split('-').map(Number);
  return Date.UTC(jahr, m - 1, t, 12);
};

/**
 * Alter in Jahren mit einer Nachkommastelle am Stichtag (wie „14,8“ in der bisherigen Tabelle): volle Jahre nach dem
 * Kalender und der Anteil des laufenden Lebensjahres, abgerundet – am Geburtstag genau „10,0“, am Tag davor „9,9“, nie
 * schon das nächste Jahr. null ohne gültiges Datum oder vor der Geburt.
 */
export function alterDezimal(geburtsdatum: string | null | undefined, stichtag: string): number | null {
  const jahre = alterAm(geburtsdatum, stichtag);
  if (jahre === null || jahre < 0 || !geburtsdatum) return null;
  const geburtsjahr = Number(geburtsdatum.slice(0, 4));
  const letzter = geburtstagMs(geburtsdatum, geburtsjahr + jahre);
  const naechster = geburtstagMs(geburtsdatum, geburtsjahr + jahre + 1);
  const zehntel = Math.min(9, Math.floor(((tagMs(stichtag) - letzter) / (naechster - letzter)) * 10 + 1e-9));
  return (jahre * 10 + Math.max(0, zehntel)) / 10;
}

/** „14,8“ (deutsches Komma); leer ohne Alter. */
export function alterText(geburtsdatum: string | null | undefined, stichtag: string): string {
  const a = alterDezimal(geburtsdatum, stichtag);
  return a === null ? '' : a.toFixed(1).replace('.', ',');
}

/** Kürzel aus einem Namen („Testperson Eins“ → „TE“), höchstens drei Buchstaben. */
export function kuerzel(name: string | null | undefined): string {
  const teile = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (!teile.length) return '–';
  const erste = teile.length === 1 ? [teile[0]] : [teile[0], teile[teile.length - 1]];
  return erste
    .map((t) => Array.from(t)[0]?.toLocaleUpperCase('de') ?? '')
    .join('')
    .slice(0, 3);
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Reiter und Zähler                                                                                                     */
/* ------------------------------------------------------------------------------------------------------------------ */

/**
 * Reiter wie in der Google-Tabelle: „Alle“, „Kindergarten“ (Anasınıfı), „Jungen“ (Erkek) und „Mädchen“ (Kızlar) zeigen
 * nur aktive und pausierte Lernende; Jungen und Mädchen sind die Schulklassen ohne Kindergarten nach Geschlecht.
 * „Abgemeldet“ zeigt die Ausgetretenen (Status „beendet“).
 */
export function imReiter(z: Pick<SchuelerZeile, 'status' | 'klasse' | 'geschlecht'>, reiter: Reiter): boolean {
  if (reiter === 'lehrkraefte') return false;
  if (reiter === 'abgemeldet') return z.status === 'beendet';
  if (z.status === 'beendet') return false;
  if (reiter === 'alle') return true;
  if (reiter === 'kindergarten') return z.klasse === 'kindergarten';
  if (z.klasse === 'kindergarten') return false;
  return z.geschlecht === (reiter === 'jungen' ? 'maennlich' : 'weiblich');
}

export function anzahlJeReiter(zeilen: readonly SchuelerZeile[]): Record<SchuelerReiter, number> {
  const ergebnis: Record<SchuelerReiter, number> = { alle: 0, kindergarten: 0, jungen: 0, maedchen: 0, abgemeldet: 0 };
  for (const z of zeilen) for (const r of REITER) if (r !== 'lehrkraefte' && imReiter(z, r)) ergebnis[r]++;
  return ergebnis;
}

/** Klassen-Kacheln je Reiter (wie oben in der Google-Tabelle: Hazırlık, TE, OÖ, Toplam). */
export function kachelKlassen(reiter: Reiter): readonly KlasseVerwaltung[] {
  if (reiter === 'kindergarten' || reiter === 'lehrkraefte') return [];
  if (reiter === 'jungen' || reiter === 'maedchen') return ['vorbereitung', 'grundkurs', 'oo'];
  return ['vorbereitung', 'grundkurs', 'oo', 'kindergarten'];
}

export type KlassenZaehler = Record<KlasseVerwaltung | 'ohne', number> & { gesamt: number };

export function zaehleKlassen(zeilen: readonly Pick<SchuelerZeile, 'klasse'>[]): KlassenZaehler {
  const z: KlassenZaehler = { kindergarten: 0, vorbereitung: 0, grundkurs: 0, oo: 0, ohne: 0, gesamt: 0 };
  for (const x of zeilen) {
    z[x.klasse ?? 'ohne']++;
    z.gesamt++;
  }
  return z;
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Filter, Suche, Sortierung                                                                                             */
/* ------------------------------------------------------------------------------------------------------------------ */

const elternText = (e: ElternZelle | null) => (e ? [e.name, e.telefon ?? ''].join(' ') : '');

/** Durchsuchbarer Text einer Zelle (für Textfilter und die Suche über alles). */
export function zellText(z: SchuelerZeile, spalte: Spalte, heute: string): string {
  switch (spalte) {
    case 'nr':
      return z.nr ?? '';
    case 'vorname':
      return z.vorname;
    case 'nachname':
      return z.nachname;
    case 'geburtsdatum':
      return datumDe(z.geburtsdatum);
    case 'alter':
      return alterText(z.geburtsdatum, heute);
    case 'klasse':
      return z.klasse ?? '';
    case 'geschlecht':
      return z.geschlecht ?? '';
    case 'eltern1':
      return elternText(z.eltern1);
    case 'eltern2':
      return elternText(z.eltern2);
    case 'formular':
      return datumDe(z.formularZurueckAm);
    case 'gesundheit':
      return z.gesundheit ?? '';
    case 'sepa':
      return z.sepa ?? '';
    case 'notiz':
      return z.notiz?.text ?? '';
    case 'status':
      return z.status;
  }
}

const SUCH_SPALTEN: readonly Spalte[] = ['nr', 'vorname', 'nachname', 'geburtsdatum', 'eltern1', 'eltern2', 'gesundheit', 'notiz'];

/**
 * Altersfilter: „10“ = 10 Jahre (10,0 bis 10,9), „8-10“ = von 8 bis einschließlich 10 Jahre. Anderes trifft über den
 * Text („10,5“).
 */
function alterTrifft(alter: number | null, filter: string, text: string): boolean {
  const bereich = /^(\d{1,2})\s*[-–]\s*(\d{1,2})$/.exec(filter);
  if (bereich) return alter !== null && Math.floor(alter) >= Number(bereich[1]) && Math.floor(alter) <= Number(bereich[2]);
  if (/^\d{1,2}$/.test(filter)) return alter !== null && Math.floor(alter) === Number(filter);
  return falte(text).includes(falte(filter));
}

function filterTrifft(z: SchuelerZeile, spalte: Spalte, wert: string, heute: string): boolean {
  const w = wert.trim();
  if (!w) return true;
  switch (spalte) {
    case 'klasse':
      return (z.klasse ?? 'ohne') === w;
    case 'geschlecht':
      return (z.geschlecht ?? 'ohne') === w;
    case 'formular':
      return (z.formularZurueckAm !== null) === (w === 'ja');
    case 'sepa':
      return (z.sepa !== null) === (w === 'ja');
    case 'status':
      return z.status === w;
    case 'alter':
      return alterTrifft(alterDezimal(z.geburtsdatum, heute), w, zellText(z, 'alter', heute));
    default:
      return falte(zellText(z, spalte, heute)).includes(falte(w));
  }
}

const sammler = new Intl.Collator('de', { sensitivity: 'base', numeric: true });

/** Sortierwert je Spalte; null steht immer am Ende (auch absteigend). */
function sortWert(z: SchuelerZeile, spalte: Spalte): string | number | null {
  switch (spalte) {
    case 'alter':
      // Jüngere zuerst = späteres Geburtsdatum zuerst
      return z.geburtsdatum ? -tagMs(z.geburtsdatum) : null;
    case 'geburtsdatum':
      return z.geburtsdatum;
    case 'klasse':
      return z.klasse ? KLASSEN_VERWALTUNG.indexOf(z.klasse) : null;
    case 'status':
      return STATUS_TABELLE.indexOf(z.status);
    case 'formular':
      return z.formularZurueckAm;
    case 'notiz':
      return z.notiz?.am ?? null;
    case 'eltern1':
      return z.eltern1?.name || null;
    case 'eltern2':
      return z.eltern2?.name || null;
    case 'sepa':
      return z.sepa;
    case 'gesundheit':
      return z.gesundheit || null;
    case 'geschlecht':
      return z.geschlecht;
    case 'nr':
      return z.nr || null;
    case 'vorname':
      return z.vorname || null;
    case 'nachname':
      return z.nachname || null;
  }
}

function vergleiche(a: string | number | null, b: string | number | null): number {
  if (a === null || b === null) return a === b ? 0 : a === null ? 1 : -1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return sammler.compare(String(a), String(b));
}

/** Grundordnung ohne gewählte Sortierung: Nachname, dann Vorname (wie eine Klassenliste). */
function grundordnung(a: SchuelerZeile, b: SchuelerZeile): number {
  return sammler.compare(a.nachname, b.nachname) || sammler.compare(a.vorname, b.vorname) || a.id.localeCompare(b.id);
}

export function sortiere(zeilen: readonly SchuelerZeile[], sortierung: Sortierung | null): SchuelerZeile[] {
  const kopie = [...zeilen];
  if (!sortierung) return kopie.sort(grundordnung);
  const { spalte, absteigend } = sortierung;
  return kopie.sort((a, b) => {
    const wa = sortWert(a, spalte);
    const wb = sortWert(b, spalte);
    if (wa === null || wb === null) return vergleiche(wa, wb) || grundordnung(a, b);
    return (absteigend ? -1 : 1) * vergleiche(wa, wb) || grundordnung(a, b);
  });
}

/**
 * Spaltenfilter, die in einer Ansicht wirken: nur Spalten aus `spalten` und nur mit Wert – in der Reihenfolge der
 * Spalten. Dieselbe Liste filtert ({@link filtere}) und steht im Audit des Exports (nur die Namen, nie die Werte).
 */
export function wirksameFilter(ansicht: Ansicht, spalten: readonly Spalte[] = SPALTEN): [Spalte, string][] {
  return SPALTEN.flatMap((s): [Spalte, string][] => {
    const w = ansicht.filter[s];
    return spalten.includes(s) && typeof w === 'string' && w.trim() !== '' ? [[s, w]] : [];
  });
}

/** Zeilen des Reiters nach Suche und Spaltenfiltern (ohne Sortierung). */
export function filtere(
  zeilen: readonly SchuelerZeile[],
  ansicht: Ansicht,
  heute: string,
  spalten: readonly Spalte[] = SPALTEN,
): SchuelerZeile[] {
  const suche = falte(ansicht.suche);
  const filter = wirksameFilter(ansicht, spalten);
  return zeilen.filter(
    (z) =>
      imReiter(z, ansicht.reiter) &&
      (!suche || SUCH_SPALTEN.some((s) => spalten.includes(s) && falte(zellText(z, s, heute)).includes(suche))) &&
      filter.every(([s, w]) => filterTrifft(z, s, w, heute)),
  );
}

/** Die sichtbare Ansicht: Reiter, Suche, Filter und Sortierung – dieselbe Rechnung in der Tabelle und im Export. */
export function wendeAnsichtAn(
  zeilen: readonly SchuelerZeile[],
  ansicht: Ansicht,
  heute: string,
  spalten: readonly Spalte[] = SPALTEN,
): SchuelerZeile[] {
  const sortierung = ansicht.sortierung && spalten.includes(ansicht.sortierung.spalte) ? ansicht.sortierung : null;
  return sortiere(filtere(zeilen, ansicht, heute, spalten), sortierung);
}

/** Nächste Sortierung beim Klick auf einen Spaltenkopf: aufsteigend → absteigend → keine. */
export function naechsteSortierung(aktuell: Sortierung | null, spalte: Spalte): Sortierung | null {
  if (aktuell?.spalte !== spalte) return { spalte, absteigend: false };
  return aktuell.absteigend ? null : { spalte, absteigend: true };
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Ansicht in der Adresse (?reiter=&q=&sort=&f-klasse=…)                                                                */
/* ------------------------------------------------------------------------------------------------------------------ */

type Abfrage = URLSearchParams | Record<string, string | string[] | undefined>;

function lies(q: Abfrage, name: string): string {
  if (q instanceof URLSearchParams) return q.get(name) ?? '';
  const w = q[name];
  return (Array.isArray(w) ? w[0] : w) ?? '';
}

/** Ansicht aus der Adresse; Unbekanntes fällt still weg (Werte sind nur Filter, nie Daten). */
export function ansichtAus(q: Abfrage): Ansicht {
  const reiterRoh = lies(q, 'reiter');
  const reiter = (REITER as readonly string[]).includes(reiterRoh) ? (reiterRoh as Reiter) : 'alle';
  const sortRoh = lies(q, 'sort');
  const sortSpalte = sortRoh.replace(/^-/, '');
  const sortierung = (SPALTEN as readonly string[]).includes(sortSpalte)
    ? { spalte: sortSpalte as Spalte, absteigend: sortRoh.startsWith('-') }
    : null;
  const filter: Partial<Record<Spalte, string>> = {};
  for (const s of SPALTEN) {
    const w = lies(q, `f-${s}`).slice(0, 100);
    if (!w.trim()) continue;
    if (istAuswahlSpalte(s) && !(AUSWAHL_FILTER[s] as readonly string[]).includes(w)) continue;
    filter[s] = w;
  }
  return { reiter, suche: lies(q, 'q').slice(0, 100), sortierung, filter };
}

/** Ansicht als Abfrage (ohne Standardwerte), z. B. für `history.replaceState` und den Export-Link. */
export function ansichtAlsAbfrage(a: Ansicht): URLSearchParams {
  const q = new URLSearchParams();
  if (a.reiter !== 'alle') q.set('reiter', a.reiter);
  if (a.suche.trim()) q.set('q', a.suche.trim());
  if (a.sortierung) q.set('sort', `${a.sortierung.absteigend ? '-' : ''}${a.sortierung.spalte}`);
  for (const s of SPALTEN) {
    const w = a.filter[s]?.trim();
    if (w) q.set(`f-${s}`, w);
  }
  return q;
}

export function hatFilter(a: Ansicht): boolean {
  return a.suche.trim() !== '' || Object.values(a.filter).some((w) => w?.trim());
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* CSV-Export                                                                                                            */
/* ------------------------------------------------------------------------------------------------------------------ */

/**
 * Spalten des Exports. Bewusst OHNE Gesundheitsangaben (Art. 9 DSGVO), ohne IBAN (nur „SEPA ja/nein“) und ohne Notizen
 * (können Personenbezug und Gesundheitsangaben enthalten) – eine Liste zum Ausdrucken und Abhaken, kein Datenabzug.
 */
export const CSV_SPALTEN = [
  'nr',
  'vorname',
  'nachname',
  'geburtsdatum',
  'alter',
  'klasse',
  'geschlecht',
  'eltern1Name',
  'eltern1Rolle',
  'eltern1Telefon',
  'eltern2Name',
  'eltern2Rolle',
  'eltern2Telefon',
  'formularZurueck',
  'sepa',
  'status',
  'abgemeldetAm',
] as const;
export type CsvSpalte = (typeof CSV_SPALTEN)[number];

/** Tabellenspalten, die nicht in der CSV-Datei stehen (siehe {@link CSV_SPALTEN}) und deshalb im Export nichts auswählen. */
export const NICHT_IM_EXPORT: readonly Spalte[] = ['gesundheit', 'notiz'];

/**
 * Spalten, über die der Export sucht, filtert und sortiert: nur solche, deren Inhalt auch in der Datei steht. Gesundheit
 * und Notiz stehen bewusst nicht darin – wirkten Suche, Filter oder Sortierung über sie, wäre schon die Auswahl der Zeilen
 * die Angabe selbst: `f-gesundheit=asthma` ergäbe eine Datei „alle Kinder mit Asthma“ (Art. 9 DSGVO), eine Suche nach
 * einem Wort aus den Notizen eine Liste zu diesem Inhalt. Ohne Schalter `anmeldung_beitrag` fehlt zudem SEPA
 * ({@link sichtbareSpalten}). Die Tabelle selbst sucht und filtert weiter über alle sichtbaren Spalten.
 */
export function exportSpalten(mitBeitrag: boolean): Spalte[] {
  return sichtbareSpalten(mitBeitrag).filter((s) => !NICHT_IM_EXPORT.includes(s));
}

/** Ansicht für den Export-Link: ohne Filter, die dort nicht gelten – ihr Wert (etwa eine Erkrankung) steht so nie in der Adresse. */
export function ansichtFuerExport(ansicht: Ansicht): Ansicht {
  const filter = { ...ansicht.filter };
  for (const s of NICHT_IM_EXPORT) delete filter[s];
  return { ...ansicht, filter };
}

/**
 * Enthält die Datei andere Zeilen als die Tabelle, weil eine Suche oder ein Filter über Gesundheit oder Notiz greift?
 * Dann die Zahl der Zeilen in der Datei (für den Hinweis neben dem Export), sonst `null`.
 */
export function exportWeichtAb(zeilen: readonly SchuelerZeile[], ansicht: Ansicht, heute: string, mitBeitrag: boolean): number | null {
  if (!ansicht.suche.trim() && !NICHT_IM_EXPORT.some((s) => ansicht.filter[s]?.trim())) return null;
  const inTabelle = filtere(zeilen, ansicht, heute, sichtbareSpalten(mitBeitrag));
  const inDatei = filtere(zeilen, ansicht, heute, exportSpalten(mitBeitrag));
  return inTabelle.length === inDatei.length && inTabelle.every((z, i) => z.id === inDatei[i].id) ? null : inDatei.length;
}

export type CsvTexte = {
  kopf: Record<CsvSpalte, string>;
  klasse: Record<KlasseVerwaltung, string>;
  geschlecht: Record<GeschlechtTabelle, string>;
  rolle: Record<ElternRolle, string>;
  status: Record<StatusTabelle, string>;
  ja: string;
  nein: string;
};

function csvWerte(z: SchuelerZeile, t: CsvTexte, heute: string): Record<CsvSpalte, string> {
  const rolle = (e: ElternZelle | null) => (e?.rolle && ELTERN_ROLLEN.includes(e.rolle) ? t.rolle[e.rolle] : '');
  return {
    nr: z.nr ?? '',
    vorname: z.vorname,
    nachname: z.nachname,
    geburtsdatum: datumDe(z.geburtsdatum),
    alter: alterText(z.geburtsdatum, heute),
    klasse: z.klasse ? t.klasse[z.klasse] : '',
    geschlecht: z.geschlecht ? t.geschlecht[z.geschlecht] : '',
    eltern1Name: z.eltern1?.name ?? '',
    eltern1Rolle: rolle(z.eltern1),
    eltern1Telefon: z.eltern1?.telefon ?? '',
    eltern2Name: z.eltern2?.name ?? '',
    eltern2Rolle: rolle(z.eltern2),
    eltern2Telefon: z.eltern2?.telefon ?? '',
    formularZurueck: datumDe(z.formularZurueckAm),
    sepa: z.sepa ? t.ja : t.nein,
    status: t.status[z.status],
    abgemeldetAm: datumDe(z.abgemeldetAm),
  };
}

/**
 * CSV wie der Export der Eingänge (UTF-8 mit BOM, Semikolon für Excel in deutscher Einstellung, CRLF, Schutz vor
 * Formel-Injektion über `csvZelle`). `mitSepa = false` lässt die Spalte weg (Schalter `anmeldung_beitrag` aus).
 */
export function schuelerCsv(zeilen: readonly SchuelerZeile[], t: CsvTexte, heute: string, mitSepa = true): string {
  const spalten = CSV_SPALTEN.filter((s) => mitSepa || s !== 'sepa');
  const kopf = spalten.map((s) => csvZelle(t.kopf[s])).join(';');
  const koerper = zeilen.map((z) => {
    const w = csvWerte(z, t, heute);
    return spalten.map((s) => csvZelle(w[s])).join(';');
  });
  return `\uFEFF${[kopf, ...koerper].join('\r\n')}\r\n`;
}
