import 'server-only';
import { and, asc, count, desc, eq, inArray, isNull, max, sql } from 'drizzle-orm';
import { z } from 'zod';
import { protokolliere } from '@/lib/audit';
import { db, schema } from '@/lib/db';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { entschluessele } from '@/lib/krypto';
import { dublettenSchluessel } from '@/lib/lernen/import';
import { kuerzel, zeileAus, type LehrkraftZeile, type NotizKurz, type SchuelerZeile } from '@/lib/lernen/tabelle';
import type { LernendeDaten } from '@/lib/lernen/verwaltung';
import type { Angemeldet } from '@/lib/rechte/pruefe';
import { ladeGemeindeKonten } from './gemeinde-konten';

/**
 * Abfragen der Verwaltung „Lernende“ (H-L02). Datensparsam (G-07): Die Liste zeigt nur Vorname + Initial, Gruppe und
 * Alter; Personendaten werden nur in der Detailansicht entschlüsselt – jeder Abruf steht im Audit-Log
 * (`lernende.gelesen`, ohne Personendaten). Aufrufer prüfen vorher `verlangeSeitenRecht('lernende.lesen')`.
 */
const l = schema.lernende;

export type LernendeStatus = 'aktiv' | 'pausiert' | 'beendet';

export type LernendeZeile = {
  id: string;
  anzeigename: string;
  sechzehnAm: string | null;
  status: LernendeStatus;
  gruppen: { id: string; name: string }[];
  eltern: number;
  konto: boolean;
  aufgenommenAm: Date;
};

export const lernendeFilterSchema = z.object({
  status: z.enum(['aktiv', 'pausiert', 'beendet', 'alle']).catch('aktiv').default('aktiv'),
  gruppe: z.uuid().optional().catch(undefined),
});
export type LernendeFilter = z.infer<typeof lernendeFilterSchema>;

export async function ladeLernendeListe(filter: LernendeFilter): Promise<LernendeZeile[]> {
  const inGruppe = filter.gruppe
    ? inArray(
        l.id,
        db
          .select({ id: schema.gruppenMitglied.lernendeId })
          .from(schema.gruppenMitglied)
          .where(and(eq(schema.gruppenMitglied.gruppeId, filter.gruppe), isNull(schema.gruppenMitglied.bis))),
      )
    : undefined;
  const zeilen = await db
    .select({
      id: l.id,
      anzeigename: l.anzeigename,
      sechzehnAm: l.sechzehnAm,
      status: l.status,
      benutzerId: l.benutzerId,
      aufgenommenAm: l.aufgenommenAm,
    })
    .from(l)
    .where(and(filter.status === 'alle' ? undefined : eq(l.status, filter.status), inGruppe))
    .orderBy(asc(l.anzeigename));
  const ids = zeilen.map((z) => z.id);
  if (!ids.length) return [];
  const [gruppen, eltern] = await Promise.all([
    db
      .select({ lernendeId: schema.gruppenMitglied.lernendeId, id: schema.gruppe.id, name: schema.gruppe.name })
      .from(schema.gruppenMitglied)
      .innerJoin(schema.gruppe, eq(schema.gruppe.id, schema.gruppenMitglied.gruppeId))
      .where(and(inArray(schema.gruppenMitglied.lernendeId, ids), isNull(schema.gruppenMitglied.bis)))
      .orderBy(asc(sql`${schema.gruppe.name}->>'de'`)),
    db
      .select({ lernendeId: schema.elternKind.lernendeId, anzahl: count() })
      .from(schema.elternKind)
      .where(inArray(schema.elternKind.lernendeId, ids))
      .groupBy(schema.elternKind.lernendeId),
  ]);
  const g = new Map<string, { id: string; name: string }[]>();
  for (const x of gruppen) g.set(x.lernendeId, [...(g.get(x.lernendeId) ?? []), { id: x.id, name: x.name.de }]);
  const e = new Map(eltern.map((x) => [x.lernendeId, x.anzahl]));
  return zeilen.map((z) => ({
    id: z.id,
    anzeigename: z.anzeigename,
    sechzehnAm: z.sechzehnAm,
    status: z.status,
    gruppen: g.get(z.id) ?? [],
    eltern: e.get(z.id) ?? 0,
    konto: z.benutzerId !== null,
    aufgenommenAm: z.aufgenommenAm,
  }));
}

export type EinladungsStand = 'offen' | 'wartet' | 'angenommen' | 'abgelaufen' | 'widerrufen';

export type LernendeDetail = {
  id: string;
  anzeigename: string;
  sechzehnAm: string | null;
  status: LernendeStatus;
  aufgenommenAm: Date;
  aufgenommenVon: string | null;
  eingangId: string | null;
  /** Löschfrist nach dem Austritt (DSFA D-10), sonst null. */
  loeschenAb: Date | null;
  /** Schülertabelle (ADR 0054): Mitgliedsnummer, Formular zurück, Tag der Abmeldung (Klartext ohne Personenbezug) */
  mitgliedsnummer: string | null;
  formularZurueckAm: string | null;
  abgemeldetAm: string | null;
  daten: LernendeDaten;
  /** Notizen der Verwaltung, älteste zuerst (entschlüsselt) */
  notizen: { id: string; text: string; erstelltAm: Date; autorName: string | null }[];
  gruppen: { id: string; name: string; seit: string }[];
  eltern: {
    benutzerId: string;
    name: string;
    email: string;
    sorgeberechtigt: boolean;
    bestaetigtAm: Date | null;
    /** Beenden beantragt (wartet auf die zweite Person, N4) */
    beendenBeantragtAm: Date | null;
    gesperrt: boolean;
  }[];
  einladungen: { id: string; name: string; email: string; art: string; laeuftAb: Date; stand: EinladungsStand; erstelltAm: Date }[];
  einwilligungen: {
    id: string;
    art: string;
    textVersion: string;
    sprache: string;
    erteiltAm: Date;
    erteiltVon: string | null;
    einvernehmen: boolean;
    widerrufenAm: Date | null;
  }[];
  kinderkonto: {
    benutzerId: string;
    benutzername: string | null;
    gesperrtAm: Date | null;
    erstelltAm: Date;
    letzteSitzung: Date | null;
  } | null;
};

function einladungsStand(
  e: { angenommenAm: Date | null; widerrufenAm: Date | null; laeuftAb: Date; freigabeNoetig?: boolean; freigegebenAm?: Date | null },
  jetzt: number,
): EinladungsStand {
  if (e.angenommenAm) return 'angenommen';
  if (e.widerrufenAm) return 'widerrufen';
  // N4: wartet auf die Freigabe durch eine zweite Person (noch kein Link verschickt)
  if (e.freigabeNoetig && !e.freigegebenAm) return 'wartet';
  return e.laeuftAb.getTime() <= jetzt ? 'abgelaufen' : 'offen';
}

/** Kopf ohne Entschlüsselung (für Actions). */
export async function ladeLernendeKopf(id: string) {
  if (!z.uuid().safeParse(id).success) return null;
  const [k] = await db
    .select({ id: l.id, anzeigename: l.anzeigename, status: l.status, sechzehnAm: l.sechzehnAm, benutzerId: l.benutzerId })
    .from(l)
    .where(eq(l.id, id));
  return k ?? null;
}

/** Detail mit entschlüsselten Personendaten; schreibt `lernende.gelesen` (ohne Personendaten im Eintrag). */
export async function ladeLernendeDetail(id: string, leser: Angemeldet): Promise<LernendeDetail | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const [z0] = await db.select().from(l).where(eq(l.id, id));
  if (!z0) return null;
  const erteiler = db.$with('erteiler').as(db.select({ id: schema.user.id, name: schema.user.name }).from(schema.user));
  const [gruppen, eltern, einladungen, einwilligungen, konto, notizen] = await Promise.all([
    db
      .select({ id: schema.gruppe.id, name: schema.gruppe.name, seit: schema.gruppenMitglied.seit })
      .from(schema.gruppenMitglied)
      .innerJoin(schema.gruppe, eq(schema.gruppe.id, schema.gruppenMitglied.gruppeId))
      .where(and(eq(schema.gruppenMitglied.lernendeId, id), isNull(schema.gruppenMitglied.bis)))
      .orderBy(asc(sql`${schema.gruppe.name}->>'de'`)),
    db
      .select({
        benutzerId: schema.elternKind.elternId,
        name: schema.user.name,
        email: schema.user.email,
        sorgeberechtigt: schema.elternKind.sorgeberechtigt,
        bestaetigtAm: schema.elternKind.bestaetigtAm,
        beendenBeantragtAm: schema.elternKind.beendenBeantragtAm,
        gesperrtAm: schema.user.gesperrtAm,
      })
      .from(schema.elternKind)
      .innerJoin(schema.user, eq(schema.user.id, schema.elternKind.elternId))
      .where(eq(schema.elternKind.lernendeId, id))
      .orderBy(asc(schema.user.name)),
    db
      .select({
        id: schema.einladung.id,
        name: schema.einladung.name,
        email: schema.einladung.email,
        gemeindeRollen: schema.einladung.gemeindeRollen,
        laeuftAb: schema.einladung.laeuftAb,
        angenommenAm: schema.einladung.angenommenAm,
        widerrufenAm: schema.einladung.widerrufenAm,
        erstelltAm: schema.einladung.erstelltAm,
        freigabeNoetig: schema.einladung.freigabeNoetig,
        freigegebenAm: schema.einladung.freigegebenAm,
      })
      .from(schema.einladung)
      .where(eq(schema.einladung.lernendeId, id))
      .orderBy(desc(schema.einladung.erstelltAm)),
    db
      .with(erteiler)
      .select({
        id: schema.kontoEinwilligung.id,
        art: schema.kontoEinwilligung.art,
        textVersion: schema.kontoEinwilligung.textVersion,
        sprache: schema.kontoEinwilligung.sprache,
        erteiltAm: schema.kontoEinwilligung.erteiltAm,
        erteiltVon: erteiler.name,
        einvernehmen: schema.kontoEinwilligung.einvernehmenBestaetigt,
        widerrufenAm: schema.kontoEinwilligung.widerrufenAm,
      })
      .from(schema.kontoEinwilligung)
      .leftJoin(erteiler, eq(erteiler.id, schema.kontoEinwilligung.erteiltVon))
      .where(eq(schema.kontoEinwilligung.lernendeId, id))
      .orderBy(asc(schema.kontoEinwilligung.art), desc(schema.kontoEinwilligung.erteiltAm)),
    z0.benutzerId
      ? db
          .select({
            benutzerId: schema.user.id,
            benutzername: schema.user.displayUsername,
            gesperrtAm: schema.user.gesperrtAm,
            erstelltAm: schema.user.createdAt,
            letzteSitzung: max(schema.session.createdAt),
          })
          .from(schema.user)
          .leftJoin(schema.session, eq(schema.session.userId, schema.user.id))
          .where(eq(schema.user.id, z0.benutzerId))
          .groupBy(schema.user.id)
      : Promise.resolve([]),
    db
      .select({
        id: schema.lernendeNotiz.id,
        text: schema.lernendeNotiz.textVerschluesselt,
        schluesselId: schema.lernendeNotiz.schluesselId,
        erstelltAm: schema.lernendeNotiz.erstelltAm,
        autorName: schema.user.name,
      })
      .from(schema.lernendeNotiz)
      .leftJoin(schema.user, eq(schema.user.id, schema.lernendeNotiz.autorId))
      .where(eq(schema.lernendeNotiz.lernendeId, id))
      .orderBy(asc(schema.lernendeNotiz.erstelltAm)),
  ]);
  await protokolliere({ benutzerId: leser.benutzerId, aktion: 'lernende.gelesen', zielTyp: 'lernende', zielId: id });
  const jetzt = Date.now();
  return {
    id: z0.id,
    anzeigename: z0.anzeigename,
    sechzehnAm: z0.sechzehnAm,
    status: z0.status,
    aufgenommenAm: z0.aufgenommenAm,
    aufgenommenVon: z0.aufgenommenVon,
    eingangId: z0.eingangId,
    loeschenAb: z0.loeschenAb,
    mitgliedsnummer: z0.mitgliedsnummer,
    formularZurueckAm: z0.formularZurueckAm,
    abgemeldetAm: z0.abgemeldetAm,
    daten: entschluessele<LernendeDaten>(z0.datenVerschluesselt, z0.schluesselId),
    notizen: notizen.map((n) => ({
      id: n.id,
      text: entschluessele<string>(n.text, n.schluesselId),
      erstelltAm: n.erstelltAm,
      autorName: n.autorName,
    })),
    gruppen: gruppen.map((x) => ({ id: x.id, name: x.name.de, seit: x.seit })),
    eltern: eltern.map((x) => ({ ...x, gesperrt: x.gesperrtAm !== null })),
    einladungen: einladungen.map((x) => ({
      id: x.id,
      name: x.name,
      email: x.email,
      art: x.gemeindeRollen.find((r) => r !== 'gemeinde') ?? 'gemeinde',
      laeuftAb: x.laeuftAb,
      stand: einladungsStand(x, jetzt),
      erstelltAm: x.erstelltAm,
    })),
    einwilligungen,
    kinderkonto: konto[0] ?? null,
  };
}

/** Aufnahme eines Eingangs: vorhandene Lernende und Stand ihrer Einladungen (ohne Personendaten außer dem Anzeigenamen). */
export async function ladeAufnahme(eingangId: string): Promise<{
  lernendeId: string;
  anzeigename: string;
  gruppen: { id: string; name: string }[];
  einladungen: { stand: EinladungsStand }[];
  elternKonten: number;
} | null> {
  if (!z.uuid().safeParse(eingangId).success) return null;
  const [x] = await db.select({ id: l.id, anzeigename: l.anzeigename }).from(l).where(eq(l.eingangId, eingangId));
  if (!x) return null;
  const [gruppen, einladungen, [{ anzahl }]] = await Promise.all([
    db
      .select({ id: schema.gruppe.id, name: schema.gruppe.name })
      .from(schema.gruppenMitglied)
      .innerJoin(schema.gruppe, eq(schema.gruppe.id, schema.gruppenMitglied.gruppeId))
      .where(and(eq(schema.gruppenMitglied.lernendeId, x.id), isNull(schema.gruppenMitglied.bis)))
      .orderBy(asc(sql`${schema.gruppe.name}->>'de'`)),
    db
      .select({
        angenommenAm: schema.einladung.angenommenAm,
        widerrufenAm: schema.einladung.widerrufenAm,
        laeuftAb: schema.einladung.laeuftAb,
      })
      .from(schema.einladung)
      .where(eq(schema.einladung.lernendeId, x.id)),
    db.select({ anzahl: count() }).from(schema.elternKind).where(eq(schema.elternKind.lernendeId, x.id)),
  ]);
  const jetzt = Date.now();
  return {
    lernendeId: x.id,
    anzeigename: x.anzeigename,
    gruppen: gruppen.map((g) => ({ id: g.id, name: g.name.de })),
    einladungen: einladungen.map((e) => ({ stand: einladungsStand(e, jetzt) })),
    elternKonten: anzahl,
  };
}

/** Lernende ab 16 ohne eigenes Konto – Auswahl für die Einladung „Schüler ab 16“ (nur Anzeigename). */
export async function ladeLernendeFuerEinladung(
  heute: string,
): Promise<{ id: string; anzeigename: string; ab16: boolean; konto: boolean }[]> {
  const zeilen = await db
    .select({ id: l.id, anzeigename: l.anzeigename, sechzehnAm: l.sechzehnAm, benutzerId: l.benutzerId })
    .from(l)
    .where(eq(l.status, 'aktiv'))
    .orderBy(asc(l.anzeigename));
  return zeilen.map((x) => ({
    id: x.id,
    anzeigename: x.anzeigename,
    ab16: x.sechzehnAm !== null && x.sechzehnAm <= heute,
    konto: x.benutzerId !== null,
  }));
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Schülertabelle (ADR 0054)                                                                                             */
/* ------------------------------------------------------------------------------------------------------------------ */

const kopfSpalten = {
  id: l.id,
  datenVerschluesselt: l.datenVerschluesselt,
  schluesselId: l.schluesselId,
  status: l.status,
  mitgliedsnummer: l.mitgliedsnummer,
  formularZurueckAm: l.formularZurueckAm,
  abgemeldetAm: l.abgemeldetAm,
};

/** Jüngste Notiz (entschlüsselt) und Anzahl der Notizen je Lernende – nur für die gegebenen IDs (null = alle). */
async function notizenKurz(ids: string[] | null): Promise<Map<string, { letzte: NotizKurz | null; anzahl: number }>> {
  const n = schema.lernendeNotiz;
  const wo = ids ? inArray(n.lernendeId, ids) : undefined;
  const [letzte, anzahl] = await Promise.all([
    db
      .selectDistinctOn([n.lernendeId], {
        lernendeId: n.lernendeId,
        text: n.textVerschluesselt,
        schluesselId: n.schluesselId,
        erstelltAm: n.erstelltAm,
        autorName: schema.user.name,
      })
      .from(n)
      .leftJoin(schema.user, eq(schema.user.id, n.autorId))
      .where(wo)
      .orderBy(n.lernendeId, desc(n.erstelltAm)),
    db.select({ lernendeId: n.lernendeId, anzahl: count() }).from(n).where(wo).groupBy(n.lernendeId),
  ]);
  const ergebnis = new Map<string, { letzte: NotizKurz | null; anzahl: number }>();
  for (const x of anzahl) ergebnis.set(x.lernendeId, { letzte: null, anzahl: x.anzahl });
  for (const x of letzte)
    ergebnis.set(x.lernendeId, {
      anzahl: ergebnis.get(x.lernendeId)?.anzahl ?? 1,
      letzte: { text: entschluessele<string>(x.text, x.schluesselId), am: berlinerDatum(x.erstelltAm), kuerzel: kuerzel(x.autorName) },
    });
  return ergebnis;
}

function ladeRoh(id?: string) {
  return db
    .select(kopfSpalten)
    .from(l)
    .where(id ? eq(l.id, id) : undefined)
    .orderBy(asc(l.anzeigename));
}

function alsZeilen(
  roh: Awaited<ReturnType<typeof ladeRoh>>,
  notizen: Map<string, { letzte: NotizKurz | null; anzahl: number }>,
  mitBeitrag: boolean,
): SchuelerZeile[] {
  return roh.map((x) =>
    zeileAus(
      x,
      entschluessele<LernendeDaten>(x.datenVerschluesselt, x.schluesselId),
      notizen.get(x.id) ?? { letzte: null, anzahl: 0 },
      mitBeitrag,
    ),
  );
}

/**
 * Alle Lernenden als Zeilen der Schülertabelle (entschlüsselt, auch Ausgetretene für den Reiter „Abgemeldet“). Schreibt
 * genau einen Audit-Eintrag `lernende.tabelle_gelesen` mit der Anzahl (ohne Personendaten). Aufrufer prüfen vorher
 * `lernende.lesen` und den Schalter `lernplattform`; `mitBeitrag` = Schalter `anmeldung_beitrag` (Gesundheit, SEPA).
 */
export async function ladeSchuelertabelle(leser: Angemeldet, mitBeitrag: boolean): Promise<SchuelerZeile[]> {
  const [roh, notizen] = await Promise.all([ladeRoh(), notizenKurz(null)]);
  await protokolliere({
    benutzerId: leser.benutzerId,
    aktion: 'lernende.tabelle_gelesen',
    zielTyp: 'lernende',
    details: { anzahl: roh.length },
  });
  return alsZeilen(roh, notizen, mitBeitrag);
}

/** Alle Zeilen für den Export – ohne eigenes Audit (der Route Handler schreibt `lernende.exportiert`). */
export async function ladeSchuelerFuerExport(mitBeitrag: boolean): Promise<SchuelerZeile[]> {
  const [roh, notizen] = await Promise.all([ladeRoh(), notizenKurz(null)]);
  return alsZeilen(roh, notizen, mitBeitrag);
}

/** Eine Zeile nach dem Speichern (für die Antwort der Action; das Audit schreibt die Action). */
export async function ladeSchuelerZeile(id: string, mitBeitrag: boolean): Promise<SchuelerZeile | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const [roh, notizen] = await Promise.all([ladeRoh(id), notizenKurz([id])]);
  return roh.length ? alsZeilen(roh, notizen, mitBeitrag)[0] : null;
}

/** Abgleich für den Import: Dubletten-Schlüssel (Vor-, Nachname, Geburtsdatum) und vergebene Mitgliedsnummern. */
export async function ladeImportAbgleich(): Promise<{ vorhanden: Set<string>; nummern: Set<string> }> {
  const roh = await db.select({ daten: l.datenVerschluesselt, schluesselId: l.schluesselId, nr: l.mitgliedsnummer }).from(l);
  const vorhanden = new Set<string>();
  const nummern = new Set<string>();
  for (const x of roh) {
    const d = entschluessele<LernendeDaten>(x.daten, x.schluesselId);
    vorhanden.add(dublettenSchluessel(d.vorname ?? '', d.nachname ?? '', d.geburtsdatum ?? null));
    if (x.nr) nummern.add(x.nr);
  }
  return { vorhanden, nummern };
}

/**
 * Reiter „Lehrkräfte“ (Eğitimciler): Gemeinde-Konten mit der Rolle Lehrkraft und ihre Gruppen – nur lesen. Über
 * `ladeGemeindeKonten` (Audit `gemeindekonto.gelesen`); Aufrufer prüfen `gemeindekonto.lesen` und den Schalter `konten`.
 */
export async function ladeLehrkraefteFuerTabelle(leser: Angemeldet): Promise<LehrkraftZeile[]> {
  const konten = await ladeGemeindeKonten({ rolle: 'lehrkraft', zustand: 'alle' }, leser);
  const ids = konten.map((k) => k.id);
  const leitung = ids.length
    ? await db
        .select({
          benutzerId: schema.gruppenLeitung.benutzerId,
          id: schema.gruppe.id,
          name: schema.gruppe.name,
          rolle: schema.gruppenLeitung.rolle,
        })
        .from(schema.gruppenLeitung)
        .innerJoin(schema.gruppe, eq(schema.gruppe.id, schema.gruppenLeitung.gruppeId))
        .where(and(inArray(schema.gruppenLeitung.benutzerId, ids), eq(schema.gruppe.status, 'aktiv')))
        .orderBy(asc(sql`${schema.gruppe.name}->>'de'`))
    : [];
  return konten.map((k) => ({
    id: k.id,
    name: k.name,
    email: k.kennung,
    gruppen: leitung.filter((g) => g.benutzerId === k.id).map((g) => ({ id: g.id, name: g.name.de, rolle: g.rolle })),
    zugang: k.gesperrtAm ? 'gesperrt' : k.bestaetigt ? 'aktiv' : 'unbestaetigt',
  }));
}
