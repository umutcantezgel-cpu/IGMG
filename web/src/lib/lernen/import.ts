/**
 * Import der bisherigen Schülertabelle (Google-Tabelle „Datei → Herunterladen → CSV“, ADR 0054): Kopfzeile tolerant
 * erkennen (türkisch mit und ohne Sonderzeichen, deutsch), Spalten zuordnen, Zeilen prüfen. Rein, ohne Datenbank –
 * die Action (`src/server/actions/schuelertabelle.ts`) übergibt vorhandene Dubletten-Schlüssel und Mitgliedsnummern.
 * Unit-Tests: `tests/unit/schuelertabelle-import.test.ts` (nur erfundene Daten, G-04).
 */
import Papa from 'papaparse';
import { TELEFON } from '@/lib/validierung/formulare/veranstaltungsanmeldung';
import { istDatum } from './verwaltung';
import type { ElternRolle, KlasseVerwaltung } from './schueler';
import { falte, type GeschlechtTabelle } from './tabelle';

export const IMPORT_GRENZEN = { bytes: 2 * 1024 * 1024, zeilen: 2000, text: 1000, name: 100, nr: 30 } as const;

/** Felder, denen eine Spalte zugeordnet werden kann. „Alter“ (Yaşı) wird erkannt und bewusst nicht übernommen. */
export const IMPORT_FELDER = [
  'vorname',
  'nachname',
  'geburtsdatum',
  'klasse',
  'geschlecht',
  'mutterName',
  'mutterTelefon',
  'vaterName',
  'vaterTelefon',
  'formular',
  'abgemeldet',
  'notiz',
  'gesundheit',
  'nr',
] as const;
export type ImportFeld = (typeof IMPORT_FELDER)[number];
/** Zuordnung je Spalte der Datei (Index wie in der Kopfzeile); null = nicht übernehmen. */
export type Zuordnung = (ImportFeld | null)[];

export type ImportFehlerArt = 'nameFehlt' | 'datum' | 'klasse' | 'geschlecht' | 'telefon' | 'zuLang' | 'nrDoppelt' | 'nrVergeben';

export type ImportDatensatz = {
  vorname: string;
  nachname: string;
  geburtsdatum: string | null;
  klasse: KlasseVerwaltung | null;
  geschlecht: GeschlechtTabelle | null;
  eltern: { name: string; telefon: string | null; rolle: ElternRolle }[];
  formular: boolean;
  abgemeldet: boolean;
  notiz: string | null;
  gesundheit: string | null;
  nr: string | null;
};

export type ImportZeile = {
  /** Zeilennummer wie in der Tabelle (1 = erste Zeile der Datei) */
  zeile: number;
  daten: ImportDatensatz;
  fehler: { feld: ImportFeld; art: ImportFehlerArt }[];
  /** Gleicher Vor- und Nachname mit gleichem Geburtsdatum schon vorhanden oder weiter oben in der Datei: wird übersprungen */
  dublette: boolean;
};

export type ImportAnalyse =
  | {
      ok: true;
      /** Zeilennummer der erkannten Kopfzeile */
      kopfZeile: number;
      koepfe: string[];
      zuordnung: Zuordnung;
      /** Was die Datei über Tag und Monat der Schrägstrich-Daten verrät ({@link erkenneDatumsReihenfolge}) */
      datumsErkennung: DatumsErkennung;
      /** Angewandte Reihenfolge der Schrägstrich-Daten: gewählt ({@link ImportOptionen.datumsReihenfolge}) oder erkannt */
      datumsReihenfolge: DatumsReihenfolge;
      zeilen: ImportZeile[];
      /** Übersprungene leere Zeilen (ohne Vor- und Nachname) */
      leer: number;
    }
  | { ok: false; fehler: 'leer' | 'kopf' | 'zuViele' };

export type ImportOptionen = {
  /** Geschlecht für alle Zeilen ohne eigene Angabe (ein Reiter der Google-Tabelle hat keine Spalte dafür) */
  geschlecht: GeschlechtTabelle | null;
  /** Klasse, wenn die Zelle leer ist (z. B. Kindergarten für den Reiter Anasınıfı) */
  klasseWennLeer: KlasseVerwaltung | null;
  /** Eigene Zuordnung aus der Vorschau; sonst automatisch erkannt */
  zuordnung?: Zuordnung | null;
  /**
   * Schreibweise der Schrägstrich-Daten aus der Vorschau (Tag/Monat oder Monat/Tag); überschreibt die Erkennung – außer
   * bei 'gemischt': Dann bleiben mehrdeutige Zellen Fehler. Ohne Wahl: 'mt', wenn erkannt, sonst 'tm'.
   */
  datumsReihenfolge?: DatumsReihenfolge | null;
  /** Kalendertag „JJJJ-MM-TT“ (Geburtsdatum nicht in der Zukunft, zweistellige Jahre) */
  heute: string;
  /** Dubletten-Schlüssel des Bestands ({@link dublettenSchluessel}) */
  vorhanden?: ReadonlySet<string>;
  /** Vergebene Mitgliedsnummern des Bestands */
  nummern?: ReadonlySet<string>;
  /**
   * Gesundheitsangaben lesen (nur mit eingeschaltetem `anmeldung_beitrag`). Gelesen wird nur eine Spalte, die von Hand
   * auf „Gesundheit“ gestellt ist ({@link zuordnungAus} ordnet sie nie zu); die Action verlangt dann die Bestätigung der
   * Einwilligung.
   */
  mitGesundheit: boolean;
};

/** Kopf- und Zellwerte vergleichbar machen: ohne Akzente, klein, nur Buchstaben und Ziffern („Doğum tarihi“ → „dogumtarihi“). */
export function kompakt(text: string): string {
  return falte(text).replace(/[^a-z0-9]/g, '');
}

/**
 * Spaltenkopf → Feld. Erkennt die Köpfe der bisherigen Google-Tabelle (Isim, Soyisim, Dogum tarihi, Yaşı, Egitim
 * siniflari, Anne Adi, Baba Adi, Annesinin Tel.Nr., Babasinin Tel.Nr., Form geri geldimi?, Kaydini sildirenler, Not,
 * Hastalik/Alerji) und die deutschen Bezeichnungen des Anmeldeformulars. 'alter' = erkannt, aber nie übernommen;
 * 'gesundheit' = erkannt, aber nie automatisch zugeordnet ({@link zuordnungAus}).
 */
export function erkenneSpalte(kopf: string): ImportFeld | 'alter' | null {
  const k = kompakt(kopf);
  if (!k) return null;
  const hat = (...teile: string[]) => teile.some((t) => k.includes(t));
  const tel = hat('tel', 'handy', 'mobil', 'phone');
  if (tel && hat('anne', 'mutter')) return 'mutterTelefon';
  if (tel && hat('baba', 'vater')) return 'vaterTelefon';
  if (k.startsWith('anne') || hat('mutter')) return 'mutterName';
  if (k.startsWith('baba') || hat('vater')) return 'vaterName';
  if (hat('soyisim', 'soyad', 'nachname', 'familienname')) return 'nachname';
  if (hat('isim', 'vorname') || k === 'ad' || k === 'adi') return 'vorname';
  if (hat('dogum', 'geburt')) return 'geburtsdatum';
  if (k === 'yas' || k === 'yasi' || k === 'alter') return 'alter';
  if (hat('sinif', 'klasse', 'kurs', 'egitim')) return 'klasse';
  if (hat('cinsiyet', 'geschlecht')) return 'geschlecht';
  if (hat('formgeri', 'formular', 'formgeldi')) return 'formular';
  if (hat('kaydini', 'sildir', 'abgemeldet', 'ausgetreten', 'abmeldung', 'kayitsil')) return 'abgemeldet';
  if (hat('hastalik', 'alerji', 'saglik', 'gesundheit', 'allergie', 'krankheit')) return 'gesundheit';
  if (k === 'not' || hat('notlar', 'notiz', 'bemerkung', 'aciklama')) return 'notiz';
  if (hat('uyelik', 'mitgliedsnummer', 'uyeno', 'mitgliedsnr') || k === 'nr' || k === 'no') return 'nr';
  return null;
}

/**
 * Automatische Zuordnung einer Kopfzeile: jedes Feld höchstens einmal (die erste passende Spalte gewinnt). Erkannt, aber
 * nie zugeordnet: „Alter“ (wird aus dem Geburtsdatum berechnet) und Gesundheit – Angaben nach Art. 9 DSGVO kommen nur
 * mit ausdrücklicher Einwilligung in die Schülertabelle (M-130). Wer die Spalte übernehmen will, stellt sie in der
 * Vorschau von Hand auf „Gesundheit“ und bestätigt dort, dass die Einwilligungen der Eltern auf Papier vorliegen.
 */
export function zuordnungAus(koepfe: readonly string[]): Zuordnung {
  const vergeben = new Set<ImportFeld>();
  return koepfe.map((k) => {
    const f = erkenneSpalte(k);
    if (!f || f === 'alter' || f === 'gesundheit' || vergeben.has(f)) return null;
    vergeben.add(f);
    return f;
  });
}

/**
 * Reihenfolge von Tag und Monat bei Geburtsdaten mit Schrägstrich: 'tm' (24/9/2011, deutsch/türkisch) oder 'mt'
 * (9/24/2011, amerikanische Einstellung der Google-Tabelle). Daten mit Punkt oder Bindestrich (24.09.2011, 24-09-2011)
 * lesen sich immer als Tag/Monat, ISO-Daten (2011-09-24) sind eindeutig.
 */
export type DatumsReihenfolge = 'tm' | 'mt';

/**
 * Was eine Datei über ihre Schrägstrich-Daten verrät: 'keine' (es gibt keine), 'tm' bzw. 'mt' (mindestens eine Zelle ist
 * nur so ein gültiger Tag), 'unklar' (alle passen zu beiden Schreibweisen, etwa nur 3/4/2012) oder 'gemischt' (beides
 * kommt vor – dann ist eine Zelle wie 3/4/2012 nicht eindeutig und bleibt ein Fehler, gleich welche Schreibweise gilt).
 */
export type DatumsErkennung = DatumsReihenfolge | 'unklar' | 'gemischt' | 'keine';

/** Kalendertag „JJJJ-MM-TT“ oder null, wenn es den Tag nicht gibt. */
function kalendertag(j: number, m: number, t: number): string | null {
  const tag = `${j}-${String(m).padStart(2, '0')}-${String(t).padStart(2, '0')}`;
  return istDatum(tag) ? tag : null;
}

type Lesarten = { tm: string | null; mt: string | null; schraeg: boolean };

/**
 * Mögliche Lesarten einer Datumszelle: `tm` als Tag/Monat, `mt` als Monat/Tag – je null, wenn es diesen Kalendertag
 * nicht gibt oder er nicht zwischen 1900 und heute liegt. Nur Schrägstrich-Daten (`schraeg`) können beides sein; mit
 * Punkt oder Bindestrich gilt Tag/Monat (sonst die einzige gültige Lesart), ISO hat nur eine Lesart – dort ist `tm` =
 * `mt`. null = leere Zelle.
 */
function lesarten(roh: string, heute: string): Lesarten | null {
  const w = roh.trim().split(/[\sT]/)[0] ?? '';
  if (!w) return null;
  const moeglich = (tag: string | null) => (tag && tag >= '1900-01-01' && tag <= heute ? tag : null);
  const iso = /^(\d{4})[-./](\d{1,2})[-./](\d{1,2})$/.exec(w);
  if (iso) {
    const tag = moeglich(kalendertag(Number(iso[1]), Number(iso[2]), Number(iso[3])));
    return { tm: tag, mt: tag, schraeg: false };
  }
  const zahlen = /^(\d{1,2})([-./])(\d{1,2})([-./])(\d{2}|\d{4})$/.exec(w);
  if (!zahlen) return { tm: null, mt: null, schraeg: false };
  let j = Number(zahlen[5]);
  if (zahlen[5].length === 2) j += j <= Number(heute.slice(2, 4)) ? 2000 : 1900;
  const [a, b] = [Number(zahlen[1]), Number(zahlen[3])];
  const tm = moeglich(kalendertag(j, b, a));
  const mt = moeglich(kalendertag(j, a, b));
  if (zahlen[2] === '/' || zahlen[4] === '/') return { tm, mt, schraeg: true };
  // Punkt oder Bindestrich: deutsche/türkische Schreibweise, nie mehrdeutig
  const tag = tm ?? mt;
  return { tm: tag, mt: tag, schraeg: false };
}

/**
 * Reihenfolge der Schrägstrich-Daten einer ganzen Datei (ein Zellenwert allein verrät sie nicht: 3/4/2012 ist beides).
 * Gibt es Zellen, die nur als Monat/Tag gültig sind (9/24/2011), und keine, die nur als Tag/Monat gültig sind
 * (24/9/2011), gilt 'mt'; umgekehrt 'tm'; gibt es beides, 'gemischt'. Passen alle zu beiden, ist das 'unklar' – die
 * Vorschau fragt dann ausdrücklich nach der Schreibweise.
 */
export function erkenneDatumsReihenfolge(zellen: Iterable<string>, heute: string): DatumsErkennung {
  let schraeg = false;
  let nurMt = false;
  let nurTm = false;
  let mehrdeutig = false;
  for (const zelle of zellen) {
    const l = lesarten(zelle, heute);
    if (!l?.schraeg) continue;
    schraeg = true;
    if (l.mt && !l.tm) nurMt = true;
    else if (l.tm && !l.mt) nurTm = true;
    else if (l.tm && l.mt && l.tm !== l.mt) mehrdeutig = true;
  }
  if (!schraeg) return 'keine';
  if (nurMt && nurTm) return 'gemischt';
  if (nurMt) return 'mt';
  if (nurTm || !mehrdeutig) return 'tm';
  return 'unklar';
}

/**
 * Geburtsdatum aus der Tabelle: „24/9/2011“, „24.09.2011“, „24-09-2011“, „2011-09-24“, auch mit Uhrzeit dahinter und mit
 * zweistelligem Jahr (bis zum laufenden Jahr 20xx, sonst 19xx). Ist nur eine Lesart ein gültiger Tag (24/9/2011 oder
 * 9/24/2011), gilt sie; sind beide gültig und verschieden (3/4/2012), entscheidet die Reihenfolge – bei 'gemischt' ist
 * die Zelle ungültig. Punkt-Daten (03.04.2012) sind immer Tag/Monat. null = leer, 'ungueltig' = kein gültiger Tag
 * (auch in der Zukunft oder vor 1900).
 */
export function leseDatum(roh: string, heute: string, reihenfolge: DatumsReihenfolge | 'gemischt' = 'tm'): string | null | 'ungueltig' {
  const l = lesarten(roh, heute);
  if (!l) return null;
  const ergebnis = l.tm && l.mt && l.tm !== l.mt ? (reihenfolge === 'gemischt' ? null : l[reihenfolge]) : (l.tm ?? l.mt);
  return ergebnis ?? 'ungueltig';
}

/** Klasse aus der Auswahlliste der Tabelle (Hazırlık, TE, OÖ, Anasınıfı) oder deutsch. null = leer, 'ungueltig' = unbekannt. */
export function leseKlasse(roh: string): KlasseVerwaltung | null | 'ungueltig' {
  const k = kompakt(roh);
  if (!k) return null;
  if (k.startsWith('hazirlik') || k.startsWith('vorbereitung')) return 'vorbereitung';
  if (k === 'te' || k.startsWith('temel') || k.startsWith('grundkurs')) return 'grundkurs';
  if (k === 'oo') return 'oo';
  if (k.startsWith('anasinif') || k.startsWith('kindergarten') || k === 'kiga') return 'kindergarten';
  return 'ungueltig';
}

/** Geschlecht (Erkek/Kız, männlich/weiblich, m/w). null = leer, 'ungueltig' = unbekannt. */
export function leseGeschlecht(roh: string): GeschlechtTabelle | null | 'ungueltig' {
  const k = kompakt(roh);
  if (!k) return null;
  if (['erkek', 'e', 'm', 'mannlich', 'maennlich', 'junge', 'oglan', 'erkekler', 'jungen'].includes(k)) return 'maennlich';
  if (['kiz', 'k', 'w', 'f', 'weiblich', 'madchen', 'maedchen', 'kizlar'].includes(k)) return 'weiblich';
  return 'ungueltig';
}

const NEIN = new Set(['false', 'falsch', 'nein', 'hayir', 'no', '0', 'yok', 'gelmedi', 'n']);

/** Angekreuzt? „X“, „ja“, „evet“, TRUE, ein Datum … ja; leer, „nein“, „hayır“, FALSE, „-“ nein. */
export function istAngekreuzt(roh: string): boolean {
  const k = kompakt(roh);
  return k !== '' && !NEIN.has(k);
}

/** Dubletten-Schlüssel: Vor- und Nachname (gefaltet) und Geburtsdatum. */
export function dublettenSchluessel(vorname: string, nachname: string, geburtsdatum: string | null): string {
  return `${falte(vorname)}|${falte(nachname)}|${geburtsdatum ?? ''}`;
}

/** Ist das eine Kopfzeile? Vor- oder Nachname und mindestens ein weiteres erkanntes Feld. */
function istKopf(zeile: readonly string[]): boolean {
  const felder = new Set(zeile.map(erkenneSpalte).filter(Boolean));
  return (felder.has('vorname') || felder.has('nachname')) && felder.size >= 2;
}

/** Zuordnung aus der Vorschau übernehmen, wenn sie zur Kopfzeile passt (gleiche Länge, nur bekannte Felder, jedes einmal). */
function gueltigeZuordnung(z: Zuordnung | null | undefined, laenge: number): Zuordnung | null {
  if (!z || z.length !== laenge) return null;
  const felder = z.filter((f): f is ImportFeld => f !== null);
  if (felder.some((f) => !(IMPORT_FELDER as readonly string[]).includes(f))) return null;
  return new Set(felder).size === felder.length ? z : null;
}

/** Datei lesen (CSV mit Komma, Semikolon oder Tabulator) und alle Zeilen prüfen – nichts wird gespeichert. */
export function analysiereImport(inhalt: string, o: ImportOptionen): ImportAnalyse {
  const text = inhalt.replace(/^\uFEFF/, '');
  if (!text.trim()) return { ok: false, fehler: 'leer' };
  const roh = Papa.parse<string[]>(text, { skipEmptyLines: false, delimitersToGuess: [',', ';', '\t'] }).data.map((z) =>
    Array.isArray(z) ? z.map((x) => String(x ?? '')) : [],
  );
  // Über der Kopfzeile stehen in der Google-Tabelle Zähler je Klasse – die Kopfzeile ist die erste, die passt
  const kopfIndex = roh.slice(0, 25).findIndex(istKopf);
  if (kopfIndex < 0) return { ok: false, fehler: 'kopf' };
  const koepfe = roh[kopfIndex].map((k) => k.trim().slice(0, 80));
  const daten = roh.slice(kopfIndex + 1);
  // Grobe Grenze für leere Zeilen (die Datei ist ohnehin höchstens 2 MB groß); gezählt werden unten nur gefüllte Zeilen
  if (daten.length > IMPORT_GRENZEN.zeilen * 10) return { ok: false, fehler: 'zuViele' };
  const zuordnung = gueltigeZuordnung(o.zuordnung, koepfe.length) ?? zuordnungAus(koepfe);
  const spalte = new Map<ImportFeld, number>();
  zuordnung.forEach((f, i) => {
    if (f) spalte.set(f, i);
  });
  const wert = (z: readonly string[], f: ImportFeld) => {
    const i = spalte.get(f);
    return i === undefined ? '' : (z[i] ?? '').trim();
  };

  // Tag/Monat oder Monat/Tag gilt für die ganze Datei (nur gefüllte Zeilen zählen); eine Wahl in der Vorschau geht vor,
  // außer die Datei mischt beide Schreibweisen – dann bleiben mehrdeutige Zellen Fehler
  const erkennung = erkenneDatumsReihenfolge(
    daten.filter((z) => wert(z, 'vorname') || wert(z, 'nachname')).map((z) => wert(z, 'geburtsdatum')),
    o.heute,
  );
  const reihenfolge: DatumsReihenfolge = o.datumsReihenfolge ?? (erkennung === 'mt' ? 'mt' : 'tm');
  const lesart = erkennung === 'gemischt' ? 'gemischt' : reihenfolge;

  const zeilen: ImportZeile[] = [];
  const gesehen = new Set<string>();
  const nummern = new Set<string>();
  let leer = 0;
  daten.forEach((z, i) => {
    const vorname = wert(z, 'vorname');
    const nachname = wert(z, 'nachname');
    // Leere Zeilen (in der Google-Tabelle viele, mit Auswahllisten) still überspringen
    if (!vorname && !nachname) {
      leer++;
      return;
    }
    const fehler: ImportZeile['fehler'] = [];
    const f = (feld: ImportFeld, art: ImportFehlerArt) => fehler.push({ feld, art });
    if (!vorname) f('vorname', 'nameFehlt');
    if (!nachname) f('nachname', 'nameFehlt');
    if (vorname.length > IMPORT_GRENZEN.name) f('vorname', 'zuLang');
    if (nachname.length > IMPORT_GRENZEN.name) f('nachname', 'zuLang');

    const datum = leseDatum(wert(z, 'geburtsdatum'), o.heute, lesart);
    if (datum === 'ungueltig') f('geburtsdatum', 'datum');
    const klasse = leseKlasse(wert(z, 'klasse'));
    if (klasse === 'ungueltig') f('klasse', 'klasse');
    const geschlecht = leseGeschlecht(wert(z, 'geschlecht'));
    if (geschlecht === 'ungueltig') f('geschlecht', 'geschlecht');

    const eltern: ImportDatensatz['eltern'] = [];
    for (const [rolle, nameFeld, telFeld] of [
      ['mutter', 'mutterName', 'mutterTelefon'],
      ['vater', 'vaterName', 'vaterTelefon'],
    ] as const) {
      const name = wert(z, nameFeld);
      const telefon = wert(z, telFeld);
      if (name.length > IMPORT_GRENZEN.name) f(nameFeld, 'zuLang');
      if (telefon && !TELEFON.test(telefon)) f(telFeld, 'telefon');
      if (name || telefon) eltern.push({ name, telefon: telefon || null, rolle });
    }

    const notiz = wert(z, 'notiz');
    if (notiz.length > IMPORT_GRENZEN.text) f('notiz', 'zuLang');
    const gesundheit = o.mitGesundheit ? wert(z, 'gesundheit') : '';
    if (gesundheit.length > IMPORT_GRENZEN.text) f('gesundheit', 'zuLang');
    const nr = wert(z, 'nr');
    if (nr.length > IMPORT_GRENZEN.nr) f('nr', 'zuLang');
    else if (nr && nummern.has(nr)) f('nr', 'nrDoppelt');
    else if (nr && o.nummern?.has(nr)) f('nr', 'nrVergeben');
    if (nr) nummern.add(nr);

    const geburtsdatum = datum === 'ungueltig' ? null : datum;
    const schluessel = dublettenSchluessel(vorname, nachname, geburtsdatum);
    const dublette = Boolean(o.vorhanden?.has(schluessel)) || gesehen.has(schluessel);
    gesehen.add(schluessel);
    zeilen.push({
      zeile: kopfIndex + i + 2,
      daten: {
        vorname,
        nachname,
        geburtsdatum,
        klasse: klasse === 'ungueltig' ? null : (klasse ?? o.klasseWennLeer),
        geschlecht: geschlecht === 'ungueltig' ? null : (geschlecht ?? o.geschlecht),
        eltern,
        formular: istAngekreuzt(wert(z, 'formular')),
        abgemeldet: istAngekreuzt(wert(z, 'abgemeldet')),
        notiz: notiz || null,
        gesundheit: gesundheit || null,
        nr: nr || null,
      },
      fehler,
      dublette,
    });
  });
  if (zeilen.length > IMPORT_GRENZEN.zeilen) return { ok: false, fehler: 'zuViele' };
  if (!zeilen.length) return { ok: false, fehler: 'leer' };
  return {
    ok: true,
    kopfZeile: kopfIndex + 1,
    koepfe,
    zuordnung,
    datumsErkennung: erkennung,
    datumsReihenfolge: reihenfolge,
    zeilen,
    leer,
  };
}

/** Übernehmbar: ohne Fehler und keine Dublette. */
export function uebernehmbar(z: ImportZeile): boolean {
  return z.fehler.length === 0 && !z.dublette;
}
