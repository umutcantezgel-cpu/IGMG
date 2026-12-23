'use server';

import { randomUUID } from 'node:crypto';
import { and, eq, ne } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { protokolliere } from '@/lib/audit';
import { db, schema } from '@/lib/db';
import { funktionAn } from '@/lib/funktionen';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { entschluessele, verschluessele } from '@/lib/krypto';
import { anzeigenameAus } from '@/lib/konto/regeln';
import { loeschenNachAustritt, setzeStatusMitFolgen } from '@/lib/lernen/austritt';
import {
  analysiereImport,
  erkenneSpalte,
  IMPORT_FELDER,
  IMPORT_GRENZEN,
  uebernehmbar,
  type DatumsErkennung,
  type DatumsReihenfolge,
  type ImportFeld,
  type ImportFehlerArt,
  type Zuordnung,
} from '@/lib/lernen/import';
import { ibanNormal } from '@/lib/lernen/schueler';
import { kuerzel, setzeElternteil, type SchuelerZeile } from '@/lib/lernen/tabelle';
import { sechzehnAus, type EinwilligungNachweis, type LernendeDaten } from '@/lib/lernen/verwaltung';
import { KeinRecht, verlangeRecht } from '@/lib/rechte/pruefe';
import {
  abmeldungSchema,
  idSchema,
  importOptionenSchema,
  neueZeileSchema,
  notizSchema,
  zellenEingabe,
} from '@/lib/validierung/schuelertabelle';
import { ladeImportAbgleich, ladeSchuelerZeile } from '@/server/queries/verwaltung/lernende';

/**
 * Schülertabelle der Verwaltung (ADR 0054): Zelle speichern, Schüler/in von Hand anlegen, abmelden/wiederaufnehmen,
 * Notiz, volle IBAN und Gesundheitsangabe ansehen, Import aus der Google-Tabelle. Feste Reihenfolge: Recht (Sitzung,
 * zweiter Faktor, Rolle) → Schalter `lernplattform` → Zod → Transaktion mit Audit (ohne Personendaten: nur Feldnamen und Anzahlen).
 * Die Tabelle speichert jede Zelle sofort und zeigt die Antwort an – deshalb kein `refresh()` (das lüde die ganze
 * Tabelle neu und schriebe jedes Mal ein weiteres Lese-Audit).
 */
const l = schema.lernende;

export type TabellenFehler = 'pruefen' | 'nichtGefunden' | 'nrVergeben' | 'nichtVerfuegbar';
export type TabellenAntwort =
  { ok: true; zeile: SchuelerZeile } | { ok?: undefined; fehler: TabellenFehler; grund?: string; feldFehler?: Record<string, string> };

async function lernplattformAn(): Promise<void> {
  if (!(await funktionAn('lernplattform'))) throw new KeinRecht();
}

const eindeutigVerletzt = (f: unknown) =>
  String((f as { cause?: { code?: string } })?.cause?.code ?? (f as { code?: string })?.code) === '23505';

async function antwortMitZeile(id: string): Promise<TabellenAntwort> {
  const zeile = await ladeSchuelerZeile(id, await funktionAn('anmeldung_beitrag'));
  return zeile ? { ok: true, zeile } : { fehler: 'nichtGefunden' };
}

/**
 * Eine Zelle speichern (Doppelklick/Enter/F2 in der Tabelle). Vor- und Nachname ziehen den Anzeigenamen mit – auch den
 * des Kinderkontos (Profil und Kontoname, wie beim Anlegen in `lib/konto/kinderkonto.ts`; eigene Konten ab 16 behalten
 * ihren selbst gewählten Namen) –, das Geburtsdatum den Tag des 16. Geburtstags. E-Mail-Adressen nie (Vier-Augen-Regel in
 * der Detailansicht).
 */
export async function speichereZelle(eingabe: unknown): Promise<TabellenAntwort> {
  const a = await verlangeRecht('lernende.bearbeiten');
  await lernplattformAn();
  const p = zellenEingabe.safeParse(eingabe);
  if (!p.success) return { fehler: 'pruefen', grund: p.error.issues[0]?.message ?? 'ungueltig' };
  const { id, feld } = p.data;
  if (feld === 'gesundheit' && !(await funktionAn('anmeldung_beitrag'))) return { fehler: 'nichtVerfuegbar' };
  const heute = berlinerDatum(new Date());
  try {
    const ergebnis = await db.transaction(async (tx): Promise<'ok' | 'nichtGefunden' | 'nrVergeben'> => {
      const [z0] = await tx
        .select({
          daten: l.datenVerschluesselt,
          schluesselId: l.schluesselId,
          formularZurueckAm: l.formularZurueckAm,
          benutzerId: l.benutzerId,
        })
        .from(l)
        .where(eq(l.id, id))
        .for('update');
      if (!z0) return 'nichtGefunden';
      const d = entschluessele<LernendeDaten>(z0.daten, z0.schluesselId);
      const aenderung: Partial<typeof l.$inferInsert> = {};
      let datenGeaendert = true;
      switch (p.data.feld) {
        case 'vorname':
        case 'nachname':
          d[p.data.feld] = p.data.wert;
          aenderung.anzeigename = anzeigenameAus(`${d.vorname} ${d.nachname}`);
          break;
        case 'geburtsdatum':
          d.geburtsdatum = p.data.wert || null;
          aenderung.sechzehnAm = p.data.wert ? sechzehnAus(p.data.wert) : null;
          break;
        case 'klasse':
          d.klasse = p.data.wert || null;
          break;
        case 'geschlecht':
          d.geschlecht = p.data.wert || null;
          break;
        case 'gesundheit':
          d.gesundheit = p.data.wert || null;
          break;
        case 'eltern1':
        case 'eltern2':
          d.eltern = setzeElternteil(d.eltern, p.data.feld === 'eltern1' ? 0 : 1, {
            name: p.data.wert.name,
            telefon: p.data.wert.telefon || null,
            rolle: p.data.wert.rolle || null,
          });
          break;
        case 'nr': {
          datenGeaendert = false;
          const nr = p.data.wert || null;
          if (nr) {
            const [belegt] = await tx
              .select({ id: l.id })
              .from(l)
              .where(and(eq(l.mitgliedsnummer, nr), ne(l.id, id)))
              .limit(1);
            if (belegt) return 'nrVergeben';
          }
          aenderung.mitgliedsnummer = nr;
          break;
        }
        case 'formular':
          datenGeaendert = false;
          aenderung.formularZurueckAm = p.data.wert ? (z0.formularZurueckAm ?? heute) : null;
          break;
      }
      if (datenGeaendert) {
        const paket = verschluessele(d);
        aenderung.datenVerschluesselt = paket.daten;
        aenderung.schluesselId = paket.schluesselId;
      }
      await tx.update(l).set(aenderung).where(eq(l.id, id));
      // Umbenannt: Anzeigename des Kinderkontos mitziehen (nur Kinderkonten, `ist_kind`)
      if (aenderung.anzeigename && z0.benutzerId) {
        const [kind] = await tx
          .update(schema.kontoProfil)
          .set({ anzeigename: aenderung.anzeigename })
          .where(and(eq(schema.kontoProfil.benutzerId, z0.benutzerId), eq(schema.kontoProfil.istKind, true)))
          .returning({ benutzerId: schema.kontoProfil.benutzerId });
        if (kind) await tx.update(schema.user).set({ name: aenderung.anzeigename }).where(eq(schema.user.id, kind.benutzerId));
      }
      await protokolliere(
        { benutzerId: a.benutzerId, aktion: 'lernende.geaendert', zielTyp: 'lernende', zielId: id, details: { feld } },
        tx,
      );
      return 'ok';
    });
    if (ergebnis !== 'ok') return { fehler: ergebnis };
  } catch (f) {
    // Gleichzeitig vergebene Nummer (Eindeutigkeit in der Datenbank)
    if (eindeutigVerletzt(f)) return { fehler: 'nrVergeben' };
    throw f;
  }
  return antwortMitZeile(id);
}

/**
 * „Schüler/in hinzufügen“: das Papierformular abtippen – Vorname, Nachname, Klasse, Geschlecht, Geburtsdatum; alles
 * Weitere direkt in der Tabelle. Ohne Voranmeldung (`eingangId` leer), Audit `lernende.angelegt`.
 */
export async function legeSchuelerAn(eingabe: unknown): Promise<TabellenAntwort> {
  const a = await verlangeRecht('lernende.aufnehmen');
  await lernplattformAn();
  const p = neueZeileSchema.safeParse(eingabe);
  if (!p.success) {
    const feldFehler: Record<string, string> = {};
    for (const f of p.error.issues) feldFehler[String(f.path[0])] ??= f.message;
    return { fehler: 'pruefen', feldFehler };
  }
  const w = p.data;
  const daten: LernendeDaten = {
    vorname: w.vorname,
    nachname: w.nachname,
    geburtsdatum: w.geburtsdatum || null,
    geschlecht: w.geschlecht || null,
    klasse: w.klasse || null,
    eltern: [],
  };
  const paket = verschluessele(daten);
  const id = await db.transaction(async (tx) => {
    const [neu] = await tx
      .insert(l)
      .values({
        datenVerschluesselt: paket.daten,
        schluesselId: paket.schluesselId,
        anzeigename: anzeigenameAus(`${w.vorname} ${w.nachname}`),
        sechzehnAm: w.geburtsdatum ? sechzehnAus(w.geburtsdatum) : null,
        aufgenommenVon: a.benutzerId,
      })
      .returning({ id: l.id });
    await protokolliere(
      { benutzerId: a.benutzerId, aktion: 'lernende.angelegt', zielTyp: 'lernende', zielId: neu.id, details: { quelle: 'tabelle' } },
      tx,
    );
    return neu.id;
  });
  return antwortMitZeile(id);
}

/**
 * Abmelden (Status „beendet“ mit denselben Folgen wie in der Detailansicht: Gruppen enden, Löschfrist 12 Monate,
 * Schreibabgaben gelöst) oder wiederaufnehmen (aktiv, Frist und Abmeldetag aufgehoben). Die Oberfläche fragt vorher nach.
 */
export async function setzeAbmeldung(eingabe: unknown): Promise<TabellenAntwort> {
  const a = await verlangeRecht('lernende.bearbeiten');
  await lernplattformAn();
  const p = abmeldungSchema.safeParse(eingabe);
  if (!p.success) return { fehler: 'pruefen' };
  const status = p.data.abmelden ? 'beendet' : 'aktiv';
  const gefunden = await db.transaction(async (tx) => {
    if (!(await setzeStatusMitFolgen(tx, p.data.id, status))) return false;
    await protokolliere(
      { benutzerId: a.benutzerId, aktion: 'lernende.geaendert', zielTyp: 'lernende', zielId: p.data.id, details: { status } },
      tx,
    );
    return true;
  });
  if (!gefunden) return { fehler: 'nichtGefunden' };
  return antwortMitZeile(p.data.id);
}

export type NotizAntwort =
  | { ok: true; zeile: SchuelerZeile; notiz: { id: string; text: string; erstelltAm: string; autorName: string | null; kuerzel: string } }
  | { ok?: undefined; fehler: TabellenFehler; grund?: string };

/** Datierte Notiz (Spalte „Not“ der bisherigen Tabelle) – verschlüsselt, mit Autor; Audit `lernende.notiz`. */
export async function fuegeNotizHinzu(eingabe: unknown): Promise<NotizAntwort> {
  const a = await verlangeRecht('lernende.bearbeiten');
  await lernplattformAn();
  const p = notizSchema.safeParse(eingabe);
  if (!p.success) return { fehler: 'pruefen', grund: p.error.issues[0]?.message ?? 'ungueltig' };
  const paket = verschluessele(p.data.text);
  const notiz = await db.transaction(async (tx) => {
    const [da] = await tx.select({ id: l.id }).from(l).where(eq(l.id, p.data.id)).for('update');
    if (!da) return null;
    const [n] = await tx
      .insert(schema.lernendeNotiz)
      .values({ lernendeId: p.data.id, textVerschluesselt: paket.daten, schluesselId: paket.schluesselId, autorId: a.benutzerId })
      .returning({ id: schema.lernendeNotiz.id, erstelltAm: schema.lernendeNotiz.erstelltAm });
    await protokolliere({ benutzerId: a.benutzerId, aktion: 'lernende.notiz', zielTyp: 'lernende', zielId: p.data.id }, tx);
    return n;
  });
  if (!notiz) return { fehler: 'nichtGefunden' };
  const antwort = await antwortMitZeile(p.data.id);
  if (!antwort.ok) return antwort;
  return {
    ok: true,
    zeile: antwort.zeile,
    notiz: { id: notiz.id, text: p.data.text, erstelltAm: notiz.erstelltAm.toISOString(), autorName: a.name, kuerzel: kuerzel(a.name) },
  };
}

export type IbanAntwort = { ok: true; iban: string } | { ok?: undefined; fehler: 'pruefen' | 'nichtGefunden' | 'nichtVerfuegbar' };

/**
 * Volle IBAN des SEPA-Mandats ansehen (sonst nur maskiert): nur mit `lernende.bankdaten.lesen`, nur mit eingeschaltetem
 * `anmeldung_beitrag`; jeder Abruf steht als `lernende.bankdaten_gelesen` im Audit-Log (ohne die IBAN).
 */
export async function zeigeIban(eingabe: unknown): Promise<IbanAntwort> {
  const a = await verlangeRecht('lernende.bankdaten.lesen');
  await lernplattformAn();
  const p = idSchema.safeParse(eingabe);
  if (!p.success) return { fehler: 'pruefen' };
  if (!(await funktionAn('anmeldung_beitrag'))) return { fehler: 'nichtVerfuegbar' };
  const [z0] = await db.select({ daten: l.datenVerschluesselt, schluesselId: l.schluesselId }).from(l).where(eq(l.id, p.data.id));
  const iban = z0 ? entschluessele<LernendeDaten>(z0.daten, z0.schluesselId).sepa?.iban : null;
  if (!iban) return { fehler: 'nichtGefunden' };
  await protokolliere({ benutzerId: a.benutzerId, aktion: 'lernende.bankdaten_gelesen', zielTyp: 'lernende', zielId: p.data.id });
  return { ok: true, iban: ibanNormal(iban).replace(/(.{4})(?=.)/g, '$1 ') };
}

export type GesundheitAntwort =
  { ok: true; gesundheit: string } | { ok?: undefined; fehler: 'pruefen' | 'nichtGefunden' | 'nichtVerfuegbar' };

/**
 * Gesundheitsangabe der Lernenden-Seite auf Knopfdruck (Art. 9 DSGVO): Sie steht hinter dem Gitter (`Kafes.tsx`) und nicht
 * im Dokument. Recht und Schalter wie die Seite selbst; jeder Abruf steht als `lernende.gelesen` mit dem Feld im Audit-Log
 * (ohne die Angabe) – zusätzlich zum Eintrag beim Öffnen der Seite.
 */
export async function zeigeGesundheit(eingabe: unknown): Promise<GesundheitAntwort> {
  const a = await verlangeRecht('lernende.lesen');
  await lernplattformAn();
  const p = idSchema.safeParse(eingabe);
  if (!p.success) return { fehler: 'pruefen' };
  if (!(await funktionAn('anmeldung_beitrag'))) return { fehler: 'nichtVerfuegbar' };
  const [z0] = await db.select({ daten: l.datenVerschluesselt, schluesselId: l.schluesselId }).from(l).where(eq(l.id, p.data.id));
  const gesundheit = z0 ? entschluessele<LernendeDaten>(z0.daten, z0.schluesselId).gesundheit?.trim() : null;
  if (!gesundheit) return { fehler: 'nichtGefunden' };
  await protokolliere({
    benutzerId: a.benutzerId,
    aktion: 'lernende.gelesen',
    zielTyp: 'lernende',
    zielId: p.data.id,
    details: { feld: 'gesundheit' },
  });
  return { ok: true, gesundheit };
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Import aus der Google-Tabelle                                                                                         */
/* ------------------------------------------------------------------------------------------------------------------ */

/** Zeile der Vorschau (nur, was die Vorschau zeigt). */
export type VorschauZeile = {
  zeile: number;
  vorname: string;
  nachname: string;
  geburtsdatum: string | null;
  klasse: string | null;
  geschlecht: string | null;
  eltern: { name: string; telefon: string | null; rolle: string }[];
  formular: boolean;
  abgemeldet: boolean;
  notiz: boolean;
  /** Zeile mit Gesundheitsangabe (nur das Ob, nie der Inhalt) */
  gesundheit: boolean;
  fehler: { feld: ImportFeld; art: ImportFehlerArt }[];
  dublette: boolean;
};

/**
 * Fehler des Imports. 'gesundheitBestaetigen': Gesundheitsangaben sollen übernommen werden, aber die Bestätigung der
 * Einwilligung (Häkchen in der Vorschau) fehlt – nichts übernommen.
 */
export type ImportFehler = 'datei' | 'leer' | 'kopf' | 'zuViele' | 'konflikt' | 'gesundheitBestaetigen';

export type ImportZustand = {
  fehler?: ImportFehler;
  vorschau?: {
    /** Kennung dieser Prüfung (setzt die Auswahl der Zuordnung zurück) */
    kennung: string;
    dateiname: string;
    /** Inhalt der Datei für den zweiten Schritt (wird dort erneut vollständig geprüft) */
    inhalt: string;
    kopfZeile: number;
    koepfe: string[];
    zuordnung: Zuordnung;
    /** Was die Datei über die Schrägstrich-Daten verrät ('keine', 'tm', 'mt', 'unklar', 'gemischt') */
    datumsErkennung: DatumsErkennung;
    /** Angewandte Schreibweise der Schrägstrich-Daten (gewählt oder erkannt); bei 'gemischt' bleiben mehrdeutige Fehler */
    datumsReihenfolge: DatumsReihenfolge;
    geschlecht: string;
    klasseWennLeer: string;
    /** `gesundheit`: übernehmbare Zeilen mit Gesundheitsangabe (nur wenn die Spalte von Hand zugeordnet ist) */
    anzahl: { zeilen: number; uebernehmbar: number; fehler: number; dubletten: number; leer: number; gesundheit: number };
    /** Zeilen mit Fehlern oder Dubletten (höchstens 200) */
    pruefen: VorschauZeile[];
    /** Die ersten übernehmbaren Zeilen (höchstens 50) */
    beispiele: VorschauZeile[];
    /** Schalter `anmeldung_beitrag` aus, die Datei hat aber eine Gesundheitsspalte: sie wird nicht übernommen */
    gesundheitIgnoriert: boolean;
    /** Schalter an, eine Gesundheitsspalte ist erkannt, aber (bewusst) nicht zugeordnet: Hinweis auf die Zuordnung von Hand */
    gesundheitNichtZugeordnet: boolean;
  };
};

/** Schlüssel des Einwilligungsnachweises für Gesundheitsangaben (wie in der Voranmeldung). */
const EINWILLIGUNG_GESUNDHEIT = 'voranmeldung.einwilligung.gesundheit';

const ERLAUBTE_ENDUNGEN = ['.csv', '.tsv', '.txt'];

/** Zuordnung aus dem Formular (JSON-Liste); Ungültiges = automatische Erkennung. */
function leseZuordnung(roh: FormDataEntryValue | null): Zuordnung | null {
  if (typeof roh !== 'string' || !roh || roh.length > 5000) return null;
  try {
    const w = JSON.parse(roh) as unknown;
    if (!Array.isArray(w)) return null;
    return w.map((x) => ((IMPORT_FELDER as readonly unknown[]).includes(x) ? (x as ImportFeld) : null));
  } catch {
    return null;
  }
}

/** Datei bzw. Inhalt aus dem ersten oder zweiten Schritt; null = fehlt oder zu groß. */
async function leseInhalt(fd: FormData): Promise<{ inhalt: string; dateiname: string } | null> {
  const datei = fd.get('datei');
  if (datei instanceof File && datei.size > 0) {
    if (datei.size > IMPORT_GRENZEN.bytes) return null;
    if (!ERLAUBTE_ENDUNGEN.some((e) => datei.name.toLowerCase().endsWith(e))) return null;
    return { inhalt: await datei.text(), dateiname: datei.name.slice(0, 200) };
  }
  const inhalt = fd.get('inhalt');
  if (typeof inhalt !== 'string' || !inhalt.trim() || Buffer.byteLength(inhalt, 'utf8') > IMPORT_GRENZEN.bytes) return null;
  return { inhalt, dateiname: String(fd.get('dateiname') ?? '').slice(0, 200) };
}

/** Gewählte Schreibweise der Schrägstrich-Daten aus der Vorschau; anderes = Erkennung. */
function leseReihenfolge(roh: FormDataEntryValue | null): DatumsReihenfolge | null {
  return roh === 'tm' || roh === 'mt' ? roh : null;
}

async function analysiere(fd: FormData) {
  const quelle = await leseInhalt(fd);
  if (!quelle) return { fehler: 'datei' as const };
  const optionen = importOptionenSchema.parse({ geschlecht: fd.get('geschlecht') ?? '', klasseWennLeer: fd.get('klasseWennLeer') ?? '' });
  const [mitGesundheit, abgleich] = await Promise.all([funktionAn('anmeldung_beitrag'), ladeImportAbgleich()]);
  const analyse = analysiereImport(quelle.inhalt, {
    geschlecht: optionen.geschlecht || null,
    klasseWennLeer: optionen.klasseWennLeer || null,
    zuordnung: leseZuordnung(fd.get('zuordnung')),
    datumsReihenfolge: leseReihenfolge(fd.get('datumsReihenfolge')),
    heute: berlinerDatum(new Date()),
    vorhanden: abgleich.vorhanden,
    nummern: abgleich.nummern,
    mitGesundheit,
  });
  return { quelle, optionen, analyse, mitGesundheit };
}

/**
 * Import Schritt 1: Datei lesen und prüfen (nichts gespeichert); „Neu prüfen“ mit geänderter Zuordnung oder anderer
 * Schreibweise der Geburtsdaten ebenso. Die Gesundheitsspalte ordnet die Prüfung nie selbst zu; ist sie von Hand
 * zugeordnet, zählt die Vorschau die Zeilen mit Gesundheitsangabe (für das Pflicht-Häkchen der Einwilligung).
 */
export async function pruefeSchuelerImport(_vorher: ImportZustand, fd: FormData): Promise<ImportZustand> {
  await verlangeRecht('lernende.aufnehmen');
  await lernplattformAn();
  const r = await analysiere(fd);
  if ('fehler' in r) return { fehler: r.fehler };
  const { quelle, optionen, analyse, mitGesundheit } = r;
  if (!analyse.ok) return { fehler: analyse.fehler };
  const vorschau = (z: (typeof analyse.zeilen)[number]): VorschauZeile => ({
    zeile: z.zeile,
    vorname: z.daten.vorname,
    nachname: z.daten.nachname,
    geburtsdatum: z.daten.geburtsdatum,
    klasse: z.daten.klasse,
    geschlecht: z.daten.geschlecht,
    eltern: z.daten.eltern,
    formular: z.daten.formular,
    abgemeldet: z.daten.abgemeldet,
    notiz: Boolean(z.daten.notiz),
    gesundheit: Boolean(z.daten.gesundheit),
    fehler: z.fehler,
    dublette: z.dublette,
  });
  const gut = analyse.zeilen.filter(uebernehmbar);
  const schlecht = analyse.zeilen.filter((z) => !uebernehmbar(z));
  const gesundheitsSpalte = analyse.koepfe.some((k) => erkenneSpalte(k) === 'gesundheit');
  return {
    vorschau: {
      kennung: randomUUID(),
      dateiname: quelle.dateiname,
      inhalt: quelle.inhalt,
      kopfZeile: analyse.kopfZeile,
      koepfe: analyse.koepfe,
      zuordnung: analyse.zuordnung,
      datumsErkennung: analyse.datumsErkennung,
      datumsReihenfolge: analyse.datumsReihenfolge,
      geschlecht: optionen.geschlecht,
      klasseWennLeer: optionen.klasseWennLeer,
      anzahl: {
        zeilen: analyse.zeilen.length,
        uebernehmbar: gut.length,
        fehler: analyse.zeilen.filter((z) => z.fehler.length > 0).length,
        dubletten: analyse.zeilen.filter((z) => z.dublette && z.fehler.length === 0).length,
        leer: analyse.leer,
        gesundheit: gut.filter((z) => z.daten.gesundheit).length,
      },
      pruefen: schlecht.slice(0, 200).map(vorschau),
      beispiele: gut.slice(0, 50).map(vorschau),
      gesundheitIgnoriert: !mitGesundheit && gesundheitsSpalte,
      gesundheitNichtZugeordnet: mitGesundheit && gesundheitsSpalte && !analyse.zuordnung.includes('gesundheit'),
    },
  };
}

/**
 * Import Schritt 2: übernehmen. Die Datei wird erneut vollständig geprüft (nie der Vorschau vertrauen; Zuordnung und
 * Schreibweise der Geburtsdaten kommen erneut mit); übernommen werden nur fehlerfreie Zeilen ohne Dublette. Eltern ohne
 * E-Mail (die Tabelle hat keine), Herkunft „verwaltung“. „Form geri geldimi“ setzt „Formular zurück“ auf heute,
 * „Kaydını sildirenler“ meldet ab (Löschfrist wie beim Austritt), „Not“ wird eine Notiz. Gesundheitsangaben (Art. 9
 * DSGVO; nur mit Schalter und von Hand zugeordneter Spalte) nur mit dem Häkchen „Einwilligung liegt auf Papier vor“
 * (`gesundheitBestaetigt=ja`) – sonst wird nichts übernommen; je Zeile mit Angabe steht dann ein Nachweis mit Herkunft
 * „papier“ und dem Zeitpunkt der Übernahme in den Daten. Danach zurück zur Tabelle mit Meldung.
 */
export async function uebernehmeSchuelerImport(_vorher: ImportZustand, fd: FormData): Promise<ImportZustand> {
  const a = await verlangeRecht('lernende.aufnehmen');
  await lernplattformAn();
  const r = await analysiere(fd);
  if ('fehler' in r) return { fehler: r.fehler };
  if (!r.analyse.ok) return { fehler: r.analyse.fehler };
  const zeilen = r.analyse.zeilen.filter(uebernehmbar);
  if (!zeilen.length) return { fehler: 'leer' };
  const mitGesundheitsangabe = zeilen.filter((z) => z.daten.gesundheit).length;
  if (mitGesundheitsangabe > 0 && fd.get('gesundheitBestaetigt') !== 'ja') return { fehler: 'gesundheitBestaetigen' };
  const jetzt = new Date();
  const heute = berlinerDatum(jetzt);
  // Nachweis der Einwilligung vom Papierformular: von der Verwaltung beim Übernehmen bestätigt (ohne Textversion/Sprache)
  const papierNachweis: EinwilligungNachweis = { erteiltAm: jetzt.toISOString(), textVersion: null, sprache: null, quelle: 'papier' };
  const werte = zeilen.map((z) => {
    const d = z.daten;
    const daten: LernendeDaten = {
      vorname: d.vorname,
      nachname: d.nachname,
      geburtsdatum: d.geburtsdatum,
      geschlecht: d.geschlecht,
      klasse: d.klasse,
      eltern: d.eltern.map((e) => ({ name: e.name, telefon: e.telefon, email: null, rolle: e.rolle, quelle: 'verwaltung' as const })),
      gesundheit: d.gesundheit,
      ...(d.gesundheit ? { einwilligungen: { [EINWILLIGUNG_GESUNDHEIT]: papierNachweis } } : {}),
    };
    const paket = verschluessele(daten);
    return {
      id: randomUUID(),
      datenVerschluesselt: paket.daten,
      schluesselId: paket.schluesselId,
      anzeigename: anzeigenameAus(`${d.vorname} ${d.nachname}`),
      sechzehnAm: d.geburtsdatum ? sechzehnAus(d.geburtsdatum) : null,
      status: d.abgemeldet ? ('beendet' as const) : ('aktiv' as const),
      abgemeldetAm: d.abgemeldet ? heute : null,
      loeschenAb: d.abgemeldet ? loeschenNachAustritt(jetzt) : null,
      formularZurueckAm: d.formular ? heute : null,
      mitgliedsnummer: d.nr,
      aufgenommenVon: a.benutzerId,
    };
  });
  const notizen = zeilen.flatMap((z, i) => {
    if (!z.daten.notiz) return [];
    const paket = verschluessele(z.daten.notiz);
    return [{ lernendeId: werte[i].id, textVerschluesselt: paket.daten, schluesselId: paket.schluesselId, autorId: a.benutzerId }];
  });
  try {
    await db.transaction(async (tx) => {
      for (let i = 0; i < werte.length; i += 250) await tx.insert(l).values(werte.slice(i, i + 250));
      for (let i = 0; i < notizen.length; i += 250) await tx.insert(schema.lernendeNotiz).values(notizen.slice(i, i + 250));
      await protokolliere(
        {
          benutzerId: a.benutzerId,
          aktion: 'lernende.importiert',
          zielTyp: 'lernende',
          details: {
            anzahl: werte.length,
            abgemeldet: werte.filter((w) => w.status === 'beendet').length,
            notizen: notizen.length,
            // Nur die Zahl der Zeilen mit Gesundheitsangabe (Einwilligung auf Papier bestätigt), nie Inhalte
            gesundheit: mitGesundheitsangabe,
          },
        },
        tx,
      );
    });
  } catch (f) {
    // Inzwischen anderswo vergebene Mitgliedsnummer: nichts übernommen, bitte neu prüfen
    if (eindeutigVerletzt(f)) return { fehler: 'konflikt' };
    throw f;
  }
  redirect(`/verwaltung/lernende/tabelle?importiert=${werte.length}`);
}
