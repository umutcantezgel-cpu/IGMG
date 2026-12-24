import 'server-only';
import { and, count, desc, eq, gt, gte, inArray, isNotNull, isNull, lte, ne, or, sql, type SQL, type SQLWrapper } from 'drizzle-orm';
import type { AnyPgColumn } from 'drizzle-orm/pg-core';
import { cache } from 'react';
import { MODULE, type ModulFunktion, VIELE, type ZaehlerModul } from '@/components/verwaltung/shell/module';
import { type KennzahlModul, sichtbareKacheln } from '@/components/verwaltung/uebersicht/sichtbarkeit';
import { db, schema } from '@/lib/db';
import { funktionAn } from '@/lib/funktionen';
import type { OrganisationKuerzel } from '@/lib/rechte/matrix';
import { darf, organisationsFilter, type Angemeldet } from '@/lib/rechte/pruefe';
import { naechstesVorkommen } from '@/lib/termine';
import { zaehleOffeneLernappMeldungen } from '@/server/queries/lernapp/meldungen';
import { zaehleOffeneBausteine } from '@/server/queries/lernapp/religioes';
import { zaehleOffeneFolien } from './anzeige';
import { sichtbarkeit, zaehleNeueEingaenge } from './eingaenge';
import { zaehleOffeneMeldungen } from './kinderschutz';
import { zaehleOffeneFreigaben } from './koran';
import { zaehleUngelesene } from './postfach';
import { zaehleOffeneTickets } from './tickets';

/**
 * Übersicht der Verwaltung (Blatt V01, Paket C01): Kennzahlen je Modul und zwei Kurzlisten. Nur lesen, ohne Cache
 * (Verwaltungsseiten sind dynamisch). Jede Abfrage prüft ihr Leserecht selbst; die Organisationsredaktion sieht nur
 * Zahlen und Einträge ihrer Organisation (K-06). Keine Personendaten: weder Autor noch Kontakt noch Melder.
 * Aufrufer prüfen vorher `verlangeSeitenRecht('uebersicht.lesen')`.
 */
const v = schema.veranstaltung;
const n = schema.nachricht;
const an = schema.ankuendigung;

/** Länge der Kurzlisten (Blatt V01: „nächste 5“, „letzte 5“). */
const LISTEN_GROESSE = 5;

export type KommendeVeranstaltung = {
  id: string;
  titel: string;
  beginn: Date;
  ende: Date | null;
  ganztaegig: boolean;
  /** Kürzel-Abzeichen in der Übersicht (Blatt V01, Tor B/C DP-C1 H2); null = Gemeinde allgemein */
  organisation: OrganisationKuerzel | null;
};
export type LetzteNeuigkeit = { id: string; titel: string; status: 'entwurf' | 'veroeffentlicht'; datum: Date };
export type Uebersicht = {
  /** Kennzahl je angefragtem Modul; nicht angefragte Module fehlen. */
  kennzahlen: Partial<Record<KennzahlModul, number>>;
  /** Die nächsten Veranstaltungen (höchstens fünf); null ohne Leserecht „veranstaltung.lesen“. */
  kommend: KommendeVeranstaltung[] | null;
  /** Die letzten Neuigkeiten (höchstens fünf); null ohne Leserecht „nachricht.lesen“. */
  neuigkeiten: LetzteNeuigkeit[] | null;
};

/** Organisationsredaktion: nur Zeilen der eigenen Organisation. `null` = keine Einschränkung, leere Liste = nichts. */
function nurOrganisation(spalte: SQLWrapper, filter: readonly OrganisationKuerzel[] | null): SQL | undefined {
  if (filter === null) return undefined;
  return filter.length ? inArray(spalte, [...filter]) : sql`false`;
}

/** Veranstaltungen, die noch kommen (K-09): veröffentlicht, nicht im Papierkorb, mit nächstem Vorkommen ab `jetzt`. */
export async function ladeKommendeVeranstaltungen(a: Angemeldet, jetzt: Date): Promise<KommendeVeranstaltung[] | null> {
  if (!darf(a.rollen, 'veranstaltung.lesen')) return null;
  const zeilen = await db
    .select({
      id: v.id,
      titel: v.titel,
      beginn: v.beginn,
      ende: v.ende,
      ganztaegig: v.ganztaegig,
      organisation: v.organisation,
      wiederholung: v.wiederholung,
      ausnahmen: v.ausnahmen,
    })
    .from(v)
    .where(
      and(
        eq(v.status, 'veroeffentlicht'),
        isNull(v.imPapierkorbSeit),
        nurOrganisation(v.organisation, organisationsFilter(a.rollen, 'veranstaltung.lesen')),
        // Vorauswahl: Serien immer prüfen, Einzeltermine nur, solange sie noch laufen oder bevorstehen
        or(isNotNull(v.wiederholung), gte(sql`coalesce(${v.ende}, ${v.beginn})`, jetzt)),
      ),
    );
  return zeilen
    .flatMap((z) => {
      const naechstes = naechstesVorkommen({ beginn: z.beginn, ende: z.ende, wiederholung: z.wiederholung, ausnahmen: z.ausnahmen }, jetzt);
      return naechstes
        ? [
            {
              id: z.id,
              titel: z.titel.de,
              beginn: naechstes.beginn,
              ende: naechstes.ende,
              ganztaegig: z.ganztaegig,
              organisation: z.organisation,
            },
          ]
        : [];
    })
    .sort((x, y) => x.beginn.getTime() - y.beginn.getTime());
}

/** Kennzahl „Neuigkeiten“: Entwürfe, nicht im Papierkorb, im Rahmen der Organisationsredaktion. */
export async function zaehleEntwuerfe(a: Angemeldet): Promise<number> {
  if (!darf(a.rollen, 'nachricht.lesen')) return 0;
  const [{ anzahl }] = await db
    .select({ anzahl: count() })
    .from(n)
    .where(
      and(
        eq(n.status, 'entwurf'),
        isNull(n.imPapierkorbSeit),
        nurOrganisation(n.organisation, organisationsFilter(a.rollen, 'nachricht.lesen')),
      ),
    );
  return anzahl;
}

/** Kurzliste „Aktuelle Neuigkeiten“: nach Veröffentlichung, sonst Anlage (wie die öffentliche Liste), ohne Papierkorb. */
export async function ladeLetzteNeuigkeiten(a: Angemeldet, grenze = LISTEN_GROESSE): Promise<LetzteNeuigkeit[] | null> {
  if (!darf(a.rollen, 'nachricht.lesen')) return null;
  // Rohausdruck: die Spalte dekodiert den Wert als Zeitpunkt (sonst kommt Text zurück)
  const datum = sql<Date>`coalesce(${n.veroeffentlichtAm}, ${n.erstelltAm})`.mapWith(n.erstelltAm);
  const zeilen = await db
    .select({ id: n.id, titel: n.titel, status: n.status, datum })
    .from(n)
    .where(and(isNull(n.imPapierkorbSeit), nurOrganisation(n.organisation, organisationsFilter(a.rollen, 'nachricht.lesen'))))
    .orderBy(desc(datum))
    .limit(grenze);
  return zeilen.map((z) => ({ id: z.id, titel: z.titel.de, status: z.status, datum: z.datum }));
}

/**
 * Kennzahl „Ankündigungen“: veröffentlicht, nicht im Papierkorb und im Anzeigefenster
 * (sichtbarAb ≤ jetzt < laeuftAb; ein fehlender Rand ist offen).
 */
export async function zaehleAktiveAnkuendigungen(a: Angemeldet, jetzt: Date): Promise<number> {
  if (!darf(a.rollen, 'ankuendigung.lesen')) return 0;
  const [{ anzahl }] = await db
    .select({ anzahl: count() })
    .from(an)
    .where(
      and(
        eq(an.status, 'veroeffentlicht'),
        isNull(an.imPapierkorbSeit),
        or(isNull(an.sichtbarAb), lte(an.sichtbarAb, jetzt)),
        or(isNull(an.laeuftAb), gt(an.laeuftAb, jetzt)),
        nurOrganisation(an.organisation, organisationsFilter(a.rollen, 'ankuendigung.lesen')),
      ),
    );
  return anzahl;
}

/** Nicht von dieser Person verfasst: Wer einen Text schreibt, gibt ihn nicht selbst frei (Vier Augen, ADR 0030). */
const fremd = (spalte: AnyPgColumn, benutzerId: string) => or(isNull(spalte), ne(spalte, benutzerId));

/**
 * Offene religiöse Texte aus der Warteschlange „Freigaben“, die diese Person prüfen darf: Koran und Hadith (wie auf der Seite
 * „Koran & Hadith“), Elifbe-Lektionen, besondere Tage und Wissensthemen.
 */
async function zaehleReligioeseTexte(benutzerId: string): Promise<number> {
  const el = schema.elifbeLektion;
  const bt = schema.besondererTag;
  const wt = schema.wissenThema;
  const offen = 'zur_pruefung' as const;
  const [koran, ...rest] = await Promise.all([
    zaehleOffeneFreigaben(benutzerId),
    db
      .select({ n: count() })
      .from(el)
      .where(and(eq(el.freigabe, offen), fremd(el.verfasstVon, benutzerId))),
    db
      .select({ n: count() })
      .from(bt)
      .where(and(eq(bt.freigabe, offen), fremd(bt.verfasstVon, benutzerId))),
    db
      .select({ n: count() })
      .from(wt)
      .where(and(eq(wt.freigabe, offen), isNull(wt.imPapierkorbSeit), fremd(wt.verfasstVon, benutzerId))),
  ]);
  return rest.reduce((summe, [z]) => summe + (z?.n ?? 0), koran);
}

/** Offene Anträge freier Seiten (letzter Schritt „zur Prüfung“), über die diese Person entscheiden darf. */
async function zaehleSeitenAntraege(a: Angemeldet): Promise<number> {
  const f = schema.freigabe;
  const letzte = db
    .selectDistinctOn([f.inhaltId], { inhaltId: f.inhaltId, art: f.art, status: f.status })
    .from(f)
    .where(eq(f.inhaltTyp, 'seite'))
    .orderBy(f.inhaltId, desc(f.am), desc(f.id))
    .as('letzte');
  const zeilen = await db
    .select({ art: letzte.art, organisation: schema.seite.organisation })
    .from(letzte)
    .innerJoin(schema.seite, and(eq(sql`${schema.seite.id}::text`, letzte.inhaltId), isNull(schema.seite.imPapierkorbSeit)))
    .where(eq(letzte.status, 'zur_pruefung'));
  // dieselbe Regel wie auf der Seite „Freigaben“ und in `entscheideFreigabe`
  return zeilen.filter((z) =>
    z.art === 'religioes'
      ? darf(a.rollen, 'religioes.freigeben')
      : darf(a.rollen, 'seite.veroeffentlichen', { organisation: z.organisation }),
  ).length;
}

/**
 * Kennzahl „Freigaben“: Stücke, die diese Person prüfen darf. Wer nur mitliest (`freigabe.lesen` ohne ein Recht zu
 * entscheiden), bekommt keine Zahl. Bausteine der Lern-App zählen nur mit der Rolle „Religiöse Prüfung“ und nur bis knapp über
 * `VIELE` (es gibt Tausende; gezeigt wird dann „200+“).
 */
export async function zaehleFreigaben(a: Angemeldet): Promise<number | undefined> {
  if (!darf(a.rollen, 'freigabe.lesen')) return undefined;
  const religioes = darf(a.rollen, 'religioes.freigeben');
  const bausteine = darf(a.rollen, 'lernapp.religioes.pruefen') && (await funktionAn('lernapp'));
  const seiten = religioes || a.rollen.some((r) => darf([r], 'seite.veroeffentlichen', { organisation: r.organisation }));
  if (!religioes && !bausteine && !seiten) return undefined;
  const [texte, antraege] = await Promise.all([religioes ? zaehleReligioeseTexte(a.benutzerId) : 0, seiten ? zaehleSeitenAntraege(a) : 0]);
  const bisher = texte + antraege;
  return bausteine && bisher <= VIELE ? bisher + (await zaehleOffeneBausteine(a.benutzerId, VIELE - bisher)) : bisher;
}

/**
 * Eine Zählung je Modul, jede mit ihrem Leserecht: Ohne das Recht gibt es keine Zahl (`undefined`), auch keine 0. Die
 * Zählregeln stehen bei den Listen, auf die die Zahl führt.
 */
const ZAEHLUNG: Record<ZaehlerModul, (a: Angemeldet, jetzt: Date) => Promise<number | undefined> | undefined> = {
  neuigkeiten: (a) => (darf(a.rollen, 'nachricht.lesen') ? zaehleEntwuerfe(a) : undefined),
  veranstaltungen: (a, jetzt) => ladeKommendeVeranstaltungen(a, jetzt).then((kommend) => kommend?.length),
  ankuendigungen: (a, jetzt) => (darf(a.rollen, 'ankuendigung.lesen') ? zaehleAktiveAnkuendigungen(a, jetzt) : undefined),
  freigaben: zaehleFreigaben,
  eingaenge: (a) => (sichtbarkeit(a).arten.length ? zaehleNeueEingaenge(a) : undefined),
  postfach: (a) => (darf(a.rollen, 'postfach.nutzen') ? zaehleUngelesene(a) : undefined),
  tickets: (a) => (darf(a.rollen, 'ticket.lesen') ? zaehleOffeneTickets(a) : undefined),
  // Offene Chat-Meldungen (nur Rolle kinderschutz, ADR 0026)
  kinderschutz: (a) => (darf(a.rollen, 'meldung.chat.lesen') ? zaehleOffeneMeldungen() : undefined),
  // Vers- und Hadith-Folien „zur Prüfung“, die die Person freigeben darf (O-K05)
  anzeige: (a) => (darf(a.rollen, 'religioes.freigeben') ? zaehleOffeneFolien(a.benutzerId) : undefined),
  // Lern-App: offene Meldungen aus der App, die die Person bearbeiten darf (L3-06)
  lernapp: (a) => (darf(a.rollen, 'lernapp.bearbeiten') ? zaehleOffeneLernappMeldungen() : undefined),
};

export type ModulZaehler = Partial<Record<ZaehlerModul, number>>;

/** Zählt die angefragten Module; ohne Leserecht fehlt das Modul im Ergebnis. */
export async function zaehleModule(a: Angemeldet, module: Iterable<ZaehlerModul>, jetzt = new Date()): Promise<ModulZaehler> {
  const paare = await Promise.all([...module].map(async (m) => [m, await ZAEHLUNG[m](a, jetzt)] as const));
  return Object.fromEntries(paare.filter(([, anzahl]) => anzahl !== undefined));
}

/** Funktionsschalter der Module (ADR 0035), je Anfrage einmal gelesen */
export const ladeSchalter = cache(async (): Promise<Record<ModulFunktion, boolean>> => ({
  lernplattform: await funktionAn('lernplattform'),
  konten: await funktionAn('konten'),
  lernapp: await funktionAn('lernapp'),
  ehrenamt: await funktionAn('ehrenamt'),
}));

/**
 * Die Zahlen dieser Anfrage: Übersicht, Seitenleiste und Sprungwand bekommen dasselbe Ergebnis (React `cache`, `a` ist je
 * Anfrage dasselbe Objekt aus `ladeAngemeldet`).
 */
export const ladeZaehler = cache(async (a: Angemeldet): Promise<ModulZaehler> => {
  const kacheln = sichtbareKacheln(MODULE, a.rollen, await ladeSchalter());
  return zaehleModule(
    a,
    kacheln.map((k) => k.schluessel),
  );
});

export type Unterrichtstag = {
  /** Kalendertag (JJJJ-MM-TT) */
  datum: string;
  gruppen: { id: string; name: string; beginn: string | null; ende: string | null; ort: string | null; ausgefallen: boolean }[];
};

/**
 * Unterricht heute oder am nächsten Tag, an dem welcher stattfindet, mit allen aktiven Gruppen dieses Tages (abgesagte sind
 * als solche benannt). Nur mit `gruppe.lesen` und eingeschalteter Lernplattform; keine Personendaten.
 */
export async function ladeUnterrichtstag(a: Angemeldet, heute: string): Promise<Unterrichtstag | null> {
  if (!darf(a.rollen, 'gruppe.lesen') || !(await ladeSchalter()).lernplattform) return null;
  const t = schema.unterrichtstermin;
  const g = schema.gruppe;
  const [tag] = await db
    .select({ datum: sql<string | null>`min(${t.datum})::text` })
    .from(t)
    .innerJoin(g, and(eq(g.id, t.gruppeId), eq(g.status, 'aktiv')))
    .where(and(gte(t.datum, heute), eq(t.ausgefallen, false)));
  if (!tag?.datum) return null;
  const gruppen = await db
    .select({
      id: g.id,
      name: g.name,
      beginn: sql<string | null>`coalesce(${t.beginn}, ${g.uhrzeitVon})::text`,
      ende: sql<string | null>`coalesce(${t.ende}, ${g.uhrzeitBis})::text`,
      ort: g.ort,
      ausgefallen: t.ausgefallen,
    })
    .from(t)
    .innerJoin(g, and(eq(g.id, t.gruppeId), eq(g.status, 'aktiv')))
    .where(eq(t.datum, tag.datum))
    .orderBy(sql`coalesce(${t.beginn}, ${g.uhrzeitVon}) nulls last`, sql`${g.name}->>'de'`);
  return { datum: tag.datum, gruppen: gruppen.map((z) => ({ ...z, name: z.name.de })) };
}

/**
 * Übersicht für die Startseite. `zeigen` nennt die Module, die gezählt werden (die Seite nimmt dafür `ladeZaehler`, damit sie
 * dieselbe Zahl nennt wie die Seitenleiste); die Kurzlisten erscheinen unabhängig davon, aber nur mit dem jeweiligen Leserecht.
 */
export async function ladeUebersicht(a: Angemeldet, zeigen: ReadonlySet<KennzahlModul>, jetzt = new Date()): Promise<Uebersicht> {
  const [kennzahlen, kommende, neuigkeiten] = await Promise.all([
    zaehleModule(a, zeigen, jetzt),
    ladeKommendeVeranstaltungen(a, jetzt),
    ladeLetzteNeuigkeiten(a),
  ]);
  return { kennzahlen, kommend: kommende?.slice(0, LISTEN_GROESSE) ?? null, neuigkeiten };
}
