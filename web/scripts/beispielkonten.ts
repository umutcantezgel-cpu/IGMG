// Beispielkonten für die Vorführung von „Mein Bereich“ (ADR 0026) – nur außerhalb der Produktion und im Bau der
// Vorführung mit Testzugang (ADR 0052).
// Wird von scripts/bau-datenbank.mjs NICHT aufgerufen (Entscheidung des Orchestrators).
//
// Aufruf: pnpm exec tsx --conditions=react-server --env-file-if-exists=.env scripts/beispielkonten.ts [--praefix x] [--neu] [--json]
//   --praefix x  eigene Adressen/Benutzernamen (z. B. für E2E-Läufe): gemeinde.x@beispiel.invalid, kind.x
//   --neu        vorhandene Beispielkonten dieses Präfixes vorher löschen
//   --json       Zugangsdaten als JSON (für Tests), sonst als Tabelle
// Passwörter: BEISPIEL_PASSWORT aus der Umgebung (für alle gleich) oder je Konto zufällig – nur auf der Konsole,
// nie in Dateien. Adressen unter `.invalid` (RFC 2606): Der Mail-Ausgang weist sie ab, es geht keine Mail hinaus.
//
// Lernplattform (Paket O-L02-UI/H-L06/H-L07): eine Beispielgruppe mit zwei Erwachsenen in der Leitung (Lehrkraft und
// Aufsicht, S-02), drei Lernenden (Geschwister des Elternkontos mit Kinderzugang; Yunus ist seit zehn Tagen 16 und steht im
// Übergang nach DSFA D-11), Einwilligungen, Terminen
// (Serie am Wochenende plus ein Vorführtermin heute), Anwesenheiten, Fortschritt, einer Abmeldung für heute, Nachrichten im
// Gruppen- und Elternkanal und einer offenen Meldung. Nur Platzhalter- bzw. offensichtliche Beispielnamen.
import { randomBytes } from 'node:crypto';
import { parseArgs } from 'node:util';
import { and, asc, eq, gte, inArray, lt, or, sql } from 'drizzle-orm';
import kinderTexte from '../messages/bereiche/kinder.json';
import konto from '../messages/bereiche/konto.json';
import voranmeldungTexte from '../messages/bereiche/voranmeldung.json';
import { auth } from '../src/lib/auth/server';
import { kanaeleDerGruppe, meldeNachricht } from '../src/lib/chat/dienst';
import { holeDb, schema } from '../src/lib/db';
import { berlinerDatum } from '../src/lib/gebetszeiten/naechstes';
import { KONTO_EINWILLIGUNG_VERSION, textVersion } from '../src/lib/konto/einwilligung';
import { legeKinderkontoAn } from '../src/lib/konto/kinderkonto';
import { anzeigenameAus } from '../src/lib/konto/regeln';
import { sha256, verschluessele } from '../src/lib/krypto';
import { erzeugeTermine } from '../src/lib/lernen/dienst';
import { BEISPIEL_IBANS } from '../src/lib/lernen/schueler';
import { tagPlus } from '../src/lib/lernen/termine';
import { type EinwilligungNachweis, type LernendeDaten, sechzehnAus } from '../src/lib/lernen/verwaltung';
import { betriebsart } from '../src/lib/umgebung';
import { vorfuehrung } from '../src/lib/vorfuehrung/modus';
import { type NeuerEingang, schreibeEingaenge } from './beispielbetrieb';

type Rolle = (typeof schema.gemeindeRolleEnum.enumValues)[number];
type KindArt = 'lernplattform' | 'kinderkonto' | 'gruppenchat' | 'push_kind';

const { values } = parseArgs({
  options: {
    praefix: { type: 'string', default: '' },
    neu: { type: 'boolean', default: false },
    json: { type: 'boolean', default: false },
  },
});

function fehler(text: string): never {
  console.error(text);
  process.exit(1);
}

// Ausnahme: die Vorführung mit Testzugang (ADR 0052) – der Bau ohne Datenbank legt sie in der Bau-Datenbank an
if (betriebsart(process.env) === 'produktion' && !vorfuehrung()) {
  fehler('Beispielkonten gibt es nur außerhalb der Produktion (SITE_MODE/NODE_ENV).');
}
const praefix = (values.praefix ?? '').toLowerCase();
if (praefix && !/^[a-z0-9]{1,12}$/.test(praefix)) fehler('--praefix: 1–12 Zeichen a–z, 0–9.');

const adresse = (art: string) => (praefix ? `${art}.${praefix}@beispiel.invalid` : `${art}@beispiel.invalid`);
const benutzername = praefix ? `kind.${praefix}` : 'kind.beispiel';
const benutzername2 = praefix ? `kind2.${praefix}` : 'kind2.beispiel';
const benutzername3 = praefix ? `kind3.${praefix}` : 'kind3.beispiel';
const kennung = praefix ? ` (${praefix})` : '';
const NAMEN = { emre: `Emre B.${kennung}`, zeynep: `Zeynep B.${kennung}`, yunus: `Yunus B.${kennung}` };
const GRUPPE = {
  de: `[Beispielgruppe] Elifbe am Wochenende${kennung}`,
  tr: `[Örnek grup] Hafta sonu Elifba${kennung}`,
  en: `[Sample group] Weekend Elifba${kennung}`,
};
const passwort = () => process.env.BEISPIEL_PASSWORT || randomBytes(18).toString('base64url');
const einwilligung = textVersion(KONTO_EINWILLIGUNG_VERSION, konto.de.konto.einwilligung.text);

const db = holeDb();
const heute = berlinerDatum(new Date());
const jahr = Number(heute.slice(0, 4));

async function loesche() {
  const alt = await db
    .select({ id: schema.user.id })
    .from(schema.user)
    .where(
      or(
        inArray(schema.user.email, [adresse('gemeinde'), adresse('eltern'), adresse('lehrkraft'), adresse('aufsicht')]),
        inArray(schema.user.username, [benutzername, benutzername2, benutzername3]),
      ),
    );
  if (alt.length)
    await db.delete(schema.user).where(
      inArray(
        schema.user.id,
        alt.map((u) => u.id),
      ),
    );
  // Lernende und Beispielgruppe dieses Präfixes (Termine, Kanäle, Nachrichten hängen per Kaskade daran)
  await db.delete(schema.lernende).where(inArray(schema.lernende.anzeigename, Object.values(NAMEN)));
  await db
    .delete(schema.gruppe)
    .where(inArray(sql`${schema.gruppe.name}->>'de'`, praefix ? [GRUPPE.de] : [GRUPPE.de, ...WEITERE_GRUPPEN.map((w) => w.de)]));
}

async function erwachsen(art: string, name: string, rollen: Rolle[]) {
  const email = adresse(art);
  const [vorhanden] = await db.select({ id: schema.user.id }).from(schema.user).where(eq(schema.user.email, email)).limit(1);
  if (vorhanden) return { email, id: vorhanden.id, passwort: null as string | null };
  const pw = passwort();
  const r = await auth.api.signUpEmail({ body: { email, password: pw, name } });
  const id = r.user.id;
  await db.update(schema.user).set({ emailVerified: true }).where(eq(schema.user.id, id));
  await db.insert(schema.kontoProfil).values({ benutzerId: id, anzeigename: anzeigenameAus(name), sprache: 'de' });
  await db.insert(schema.gemeindeRolle).values(rollen.map((rolle) => ({ benutzerId: id, rolle, erstelltVon: 'beispielkonten' })));
  await db.insert(schema.kontoEinwilligung).values({ benutzerId: id, art: 'konto', textVersion: einwilligung, erteiltVon: id });
  return { email, id, passwort: pw };
}

/**
 * Lerndatensatz (Personendaten verschlüsselt, fiktiv); vorhandene bleiben. Das fiktive Geburtsdatum ist ein gültiger
 * Kalendertag genau 16 Jahre vor `sechzehnAm` (wie `sechzehnAus` bei der Aufnahme) – ein Platzhaltertext ließ die
 * Detailansicht in der Verwaltung abstürzen (Stufe-C-Nachprüfung 2).
 */
async function lernende(anzeigename: string, vorname: string, sechzehnAm: string): Promise<{ id: string; neu: boolean }> {
  const [vorhanden] = await db.select({ id: schema.lernende.id }).from(schema.lernende).where(eq(schema.lernende.anzeigename, anzeigename));
  if (vorhanden) return { id: vorhanden.id, neu: false };
  const geburtsdatum = `${Number(sechzehnAm.slice(0, 4)) - 16}${sechzehnAm.slice(4)}`;
  const paket = verschluessele({ vorname, nachname: 'Beispiel', geburtsdatum });
  const [z] = await db
    .insert(schema.lernende)
    .values({
      datenVerschluesselt: paket.daten,
      schluesselId: paket.schluesselId,
      anzeigename,
      sechzehnAm,
      aufgenommenVon: 'beispielkonten',
    })
    .returning({ id: schema.lernende.id });
  return { id: z.id, neu: true };
}

/** Einwilligungen eines Elternteils für ein Kind mit dem Wortlaut der Elternseite (Textversion = SHA-256). */
async function einwilligen(lernendeId: string, elternId: string, arten: KindArt[]) {
  const d = kinderTexte.de.kinder.detail;
  await db.insert(schema.kontoEinwilligung).values(
    arten.map((art) => ({
      lernendeId,
      art,
      textVersion: textVersion(KONTO_EINWILLIGUNG_VERSION, `${d.einwilligung[art].text}\n${d.einvernehmen}`),
      einvernehmenBestaetigt: true,
      erteiltVon: elternId,
    })),
  );
}

async function kinderzugang(name: string, lernendeId: string, elternId: string) {
  const [vorhanden] = await db.select({ id: schema.user.id }).from(schema.user).where(eq(schema.user.username, name)).limit(1);
  if (vorhanden) return { benutzername: name, passwort: null as string | null, id: vorhanden.id };
  const pw = passwort();
  const r = await legeKinderkontoAn({ benutzername: name, passwort: pw, elternBenutzerId: elternId, lernendeId });
  if (!r.ok) fehler(`Kinderzugang nicht angelegt: ${r.fehler}`);
  return { benutzername: name, passwort: pw as string | null, id: r.benutzerId };
}

async function nachricht(kanalId: string, absenderId: string, text: string): Promise<number> {
  const v = verschluessele(text);
  const [z] = await db
    .insert(schema.chatNachricht)
    .values({ kanalId, absenderId, textVerschluesselt: v.daten, schluesselId: v.schluesselId })
    .returning({ id: schema.chatNachricht.id });
  return z.id;
}

/** Beispielgruppe mit Leitung, Mitgliedern, Terminen, Anwesenheit, Fortschritt und Chat – nur beim ersten Anlegen. */
async function beispielgruppe(o: {
  lehrkraft: string;
  aufsicht: string;
  eltern: string;
  emre: { lernendeId: string; benutzerId: string };
  zeynep: { lernendeId: string; benutzerId: string };
  yunus: string;
}): Promise<string> {
  const [vorhanden] = await db
    .select({ id: schema.gruppe.id })
    .from(schema.gruppe)
    .where(sql`${schema.gruppe.name}->>'de' = ${GRUPPE.de}`);
  if (vorhanden) return vorhanden.id;
  const [g] = await db
    .insert(schema.gruppe)
    .values({
      name: GRUPPE,
      kursart: 'elifbe',
      schuljahr: `${jahr}/${jahr + 1}`,
      beginn: tagPlus(heute, -35),
      ort: '[Unterrichtsraum – Beispiel]',
      wochentage: [6, 0],
      uhrzeitVon: '10:00',
      uhrzeitBis: '12:00',
      chatModus: 'offen',
      chatMindestalter: 10,
      chatVon: '08:00',
      chatBis: '20:00',
      erstelltVon: 'beispielkonten',
    })
    .returning({ id: schema.gruppe.id });
  await db.insert(schema.gruppenLeitung).values([
    { gruppeId: g.id, benutzerId: o.lehrkraft, rolle: 'lehrkraft' },
    { gruppeId: g.id, benutzerId: o.aufsicht, rolle: 'aufsicht' },
  ]);
  await db
    .insert(schema.gruppenMitglied)
    .values(
      [o.emre.lernendeId, o.zeynep.lernendeId, o.yunus].map((lernendeId) => ({ gruppeId: g.id, lernendeId, seit: tagPlus(heute, -35) })),
    );

  // Termine: Serie am Wochenende (drei Wochen zurück, drei voraus) und ein Vorführtermin heute
  await erzeugeTermine(g.id, tagPlus(heute, -21), tagPlus(heute, 21));
  await db.insert(schema.unterrichtstermin).values({ gruppeId: g.id, datum: heute, beginn: '16:00', ende: '17:30' }).onConflictDoNothing();

  // Anwesenheit der vergangenen Termine
  const vergangen = await db
    .select({ id: schema.unterrichtstermin.id })
    .from(schema.unterrichtstermin)
    .where(and(eq(schema.unterrichtstermin.gruppeId, g.id), lt(schema.unterrichtstermin.datum, heute)));
  const muster = [
    ['anwesend', 'anwesend', 'anwesend'],
    ['anwesend', 'entschuldigt', 'verspaetet'],
    ['verspaetet', 'anwesend', 'anwesend'],
    ['anwesend', 'anwesend', 'fehlt'],
  ] as const;
  const kinder = [o.emre.lernendeId, o.zeynep.lernendeId, o.yunus];
  if (vergangen.length)
    await db
      .insert(schema.anwesenheit)
      .values(
        vergangen.flatMap((t, i) =>
          kinder.map((lernendeId, j) => ({ terminId: t.id, lernendeId, status: muster[i % muster.length][j], erfasstVon: o.lehrkraft })),
        ),
      );
  // Abmeldung der Eltern für heute (belegt die Anwesenheit mit „entschuldigt“ vor)
  await db.insert(schema.fehlmeldung).values({ lernendeId: o.zeynep.lernendeId, datum: heute, grund: 'krank', erstelltVon: o.eltern });

  // Fortschritt (Elifbe) und Hifz
  const stufen = await db
    .select({ id: schema.lehrplanStufe.id, reihenfolge: schema.lehrplanStufe.reihenfolge })
    .from(schema.lehrplanStufe)
    .where(eq(schema.lehrplanStufe.kursart, 'elifbe'));
  const stufe = (nr: number) => stufen.find((s) => s.reihenfolge === nr)?.id;
  const stand: [string, number, 'begonnen' | 'sicher' | 'abgeschlossen'][] = [
    [o.emre.lernendeId, 1, 'abgeschlossen'],
    [o.emre.lernendeId, 2, 'abgeschlossen'],
    [o.emre.lernendeId, 3, 'sicher'],
    [o.zeynep.lernendeId, 1, 'abgeschlossen'],
    [o.zeynep.lernendeId, 2, 'begonnen'],
    [o.yunus, 1, 'abgeschlossen'],
    [o.yunus, 2, 'abgeschlossen'],
    [o.yunus, 3, 'abgeschlossen'],
    [o.yunus, 4, 'abgeschlossen'],
    [o.yunus, 5, 'begonnen'],
  ];
  const werte = stand.flatMap(([lernendeId, nr, status]) => {
    const stufeId = stufe(nr);
    return stufeId ? [{ lernendeId, stufeId, status, datum: tagPlus(heute, -7 + nr), lehrkraftId: o.lehrkraft }] : [];
  });
  if (werte.length) await db.insert(schema.lernfortschritt).values(werte).onConflictDoNothing();
  // Hifz: kurze Suren und bei einem Kind ein Stück einer langen, damit Band und Heft beides zeigen (nur Suren, die es in der Datenbank gibt)
  const auswendig: [string, sure: number, von: number, bis: number, bewertung: number, vorTagen: number][] = [
    [o.yunus, 1, 1, 7, 4, 28],
    [o.yunus, 114, 1, 6, 5, 21],
    [o.yunus, 113, 1, 5, 4, 14],
    [o.yunus, 36, 1, 12, 3, 7],
    [o.emre.lernendeId, 1, 1, 7, 5, 21],
    [o.emre.lernendeId, 112, 1, 4, 4, 14],
    [o.emre.lernendeId, 114, 1, 3, 4, 7],
    [o.zeynep.lernendeId, 1, 1, 4, 3, 7],
  ];
  const suren = new Set((await db.select({ nr: schema.quranSure.nr }).from(schema.quranSure)).map((s) => s.nr));
  const hifz = auswendig
    .filter(([, sure]) => suren.has(sure))
    .map(([lernendeId, sure, vonVers, bisVers, bewertung, vorTagen]) => ({
      ...{ lernendeId, sure, vonVers, bisVers, bewertung },
      datum: tagPlus(heute, -vorTagen),
      lehrkraftId: o.lehrkraft,
    }));
  if (hifz.length) await db.insert(schema.hifzEintrag).values(hifz);

  // Chat: Gruppen- und Elternkanal mit Beispielnachrichten und einer offenen Meldung (Vorführung der Moderation)
  const kanal = await kanaeleDerGruppe(g.id);
  await nachricht(
    kanal.gruppe,
    o.lehrkraft,
    'Willkommen im Gruppenchat! Hier sprechen wir über Termine und Fragen zum Unterricht. [Beispiel]',
  );
  await nachricht(kanal.gruppe, o.emre.benutzerId, 'Danke! Bis Samstag. [Beispiel]');
  const gemeldet = await nachricht(kanal.gruppe, o.zeynep.benutzerId, '[Beispielnachricht für die Vorführung der Moderation]');
  await nachricht(kanal.eltern, o.lehrkraft, 'Liebe Eltern, bitte geben Sie Ihrem Kind am Samstag das Heft mit. [Beispiel]');
  await nachricht(kanal.eltern, o.eltern, 'Danke für den Hinweis! [Beispiel]');
  // Gruppenkontext des meldenden Kindes (wie `ladeGruppenKontext`, ohne Next.js-Laufzeit im Skript)
  const kontextEmre = {
    benutzerId: o.emre.benutzerId,
    leitung: new Map<string, 'lehrkraft' | 'aufsicht'>(),
    eigeneLernendeId: o.emre.lernendeId,
    eigeneGruppen: new Set([g.id]),
    kinder: new Map<string, Set<string>>(),
  };
  await meldeNachricht(kontextEmre, gemeldet, 'unangemessen', null);
  return g.id;
}

/**
 * Schülertabelle (ADR 0054): ausgedachte Schülerinnen und Schüler, damit Reiter, Zähler, Filter, Notizen und Import in der
 * Vorführung etwas zeigen. Nachnamen sind Wörter für „Beispiel“ (Örnek, Deneme, Muster, Probe), Telefonnummern beginnen mit
 * 0000 (gibt es nicht), die IBAN ist das Beispiel der Bundesbank. Nur ohne --praefix (Vorführung, lokale Entwicklung) und
 * nur einmal (erkannt an der ersten Mitgliedsnummer).
 */
type Beispielschueler = {
  vorname: string;
  nachname: string;
  geschlecht: 'maennlich' | 'weiblich';
  klasse: 'kindergarten' | 'vorbereitung' | 'grundkurs' | 'oo';
  /** Alter in ganzen Jahren heute; Geburtstag streut über das Jahr. */
  alter: number;
  mutter: string;
  vater: string;
  zurueck: boolean;
  sepa: boolean;
  gesundheit?: string;
  notiz?: string;
  abgemeldet?: boolean;
};

const BEISPIELSCHUELER: Beispielschueler[] = [
  {
    vorname: 'Elif',
    nachname: 'Örnek',
    geschlecht: 'weiblich',
    klasse: 'kindergarten',
    alter: 5,
    mutter: 'Ayşe Örnek',
    vater: 'Mehmet Örnek',
    zurueck: true,
    sepa: true,
  },
  {
    vorname: 'Ali',
    nachname: 'Örnek',
    geschlecht: 'maennlich',
    klasse: 'vorbereitung',
    alter: 8,
    mutter: 'Ayşe Örnek',
    vater: 'Mehmet Örnek',
    zurueck: true,
    sepa: true,
    notiz: '[Beispiel] Geschwister in der Kindergarten-Gruppe',
  },
  {
    vorname: 'Zehra',
    nachname: 'Deneme',
    geschlecht: 'weiblich',
    klasse: 'grundkurs',
    alter: 11,
    mutter: 'Fatma Deneme',
    vater: 'Hasan Deneme',
    zurueck: true,
    sepa: true,
    gesundheit: '[Beispiel] Erdnussallergie – Notfallset in der Tasche',
  },
  {
    vorname: 'Ömer',
    nachname: 'Deneme',
    geschlecht: 'maennlich',
    klasse: 'oo',
    alter: 14,
    mutter: 'Fatma Deneme',
    vater: 'Hasan Deneme',
    zurueck: true,
    sepa: true,
    notiz: '[Beispiel] In OÖ gewechselt',
  },
  {
    vorname: 'Mina',
    nachname: 'Muster',
    geschlecht: 'weiblich',
    klasse: 'vorbereitung',
    alter: 7,
    mutter: 'Leyla Muster',
    vater: 'Kemal Muster',
    zurueck: false,
    sepa: false,
    notiz: '[Beispiel] Formular mitgegeben',
  },
  {
    vorname: 'Yusuf',
    nachname: 'Muster',
    geschlecht: 'maennlich',
    klasse: 'grundkurs',
    alter: 10,
    mutter: 'Leyla Muster',
    vater: 'Kemal Muster',
    zurueck: true,
    sepa: true,
  },
  {
    vorname: 'Hira',
    nachname: 'Probe',
    geschlecht: 'weiblich',
    klasse: 'kindergarten',
    alter: 4,
    mutter: 'Esra Probe',
    vater: 'Murat Probe',
    zurueck: true,
    sepa: true,
    gesundheit: '[Beispiel] Laktoseintoleranz',
  },
  {
    vorname: 'Emir',
    nachname: 'Probe',
    geschlecht: 'maennlich',
    klasse: 'kindergarten',
    alter: 6,
    mutter: 'Esra Probe',
    vater: 'Murat Probe',
    zurueck: true,
    sepa: true,
  },
  {
    vorname: 'Meryem',
    nachname: 'Örnek',
    geschlecht: 'weiblich',
    klasse: 'grundkurs',
    alter: 12,
    mutter: 'Hülya Örnek',
    vater: 'Osman Örnek',
    zurueck: true,
    sepa: false,
  },
  {
    vorname: 'Bilal',
    nachname: 'Örnek',
    geschlecht: 'maennlich',
    klasse: 'vorbereitung',
    alter: 9,
    mutter: 'Hülya Örnek',
    vater: 'Osman Örnek',
    zurueck: false,
    sepa: false,
  },
  {
    vorname: 'Ela',
    nachname: 'Deneme',
    geschlecht: 'weiblich',
    klasse: 'oo',
    alter: 15,
    mutter: 'Sevgi Deneme',
    vater: 'Ibrahim Deneme',
    zurueck: true,
    sepa: true,
  },
  {
    vorname: 'Kerem',
    nachname: 'Deneme',
    geschlecht: 'maennlich',
    klasse: 'grundkurs',
    alter: 11,
    mutter: 'Sevgi Deneme',
    vater: 'Ibrahim Deneme',
    zurueck: true,
    sepa: true,
    gesundheit: '[Beispiel] Asthma – Spray dabei',
  },
  {
    vorname: 'Nisa',
    nachname: 'Muster',
    geschlecht: 'weiblich',
    klasse: 'vorbereitung',
    alter: 8,
    mutter: 'Derya Muster',
    vater: 'Selim Muster',
    zurueck: true,
    sepa: true,
  },
  {
    vorname: 'Hamza',
    nachname: 'Muster',
    geschlecht: 'maennlich',
    klasse: 'oo',
    alter: 13,
    mutter: 'Derya Muster',
    vater: 'Selim Muster',
    zurueck: true,
    sepa: false,
    notiz: '[Beispiel] Eltern zurückgerufen, Termin vereinbart',
  },
  {
    vorname: 'Azra',
    nachname: 'Probe',
    geschlecht: 'weiblich',
    klasse: 'grundkurs',
    alter: 10,
    mutter: 'Gül Probe',
    vater: 'Ahmet Probe',
    zurueck: false,
    sepa: false,
  },
  {
    vorname: 'Taha',
    nachname: 'Probe',
    geschlecht: 'maennlich',
    klasse: 'vorbereitung',
    alter: 7,
    mutter: 'Gül Probe',
    vater: 'Ahmet Probe',
    zurueck: true,
    sepa: true,
  },
  {
    vorname: 'Ecrin',
    nachname: 'Örnek',
    geschlecht: 'weiblich',
    klasse: 'kindergarten',
    alter: 5,
    mutter: 'Merve Örnek',
    vater: 'Yasin Örnek',
    zurueck: true,
    sepa: true,
  },
  {
    vorname: 'Enes',
    nachname: 'Örnek',
    geschlecht: 'maennlich',
    klasse: 'grundkurs',
    alter: 12,
    mutter: 'Merve Örnek',
    vater: 'Yasin Örnek',
    zurueck: true,
    sepa: true,
  },
  {
    vorname: 'Sude',
    nachname: 'Deneme',
    geschlecht: 'weiblich',
    klasse: 'vorbereitung',
    alter: 9,
    mutter: 'Zeliha Deneme',
    vater: 'Halil Deneme',
    zurueck: true,
    sepa: true,
  },
  {
    vorname: 'Furkan',
    nachname: 'Deneme',
    geschlecht: 'maennlich',
    klasse: 'oo',
    alter: 14,
    mutter: 'Zeliha Deneme',
    vater: 'Halil Deneme',
    zurueck: true,
    sepa: true,
  },
  {
    vorname: 'Rabia',
    nachname: 'Muster',
    geschlecht: 'weiblich',
    klasse: 'oo',
    alter: 13,
    mutter: 'Nur Muster',
    vater: 'Erkan Muster',
    zurueck: true,
    sepa: true,
  },
  {
    vorname: 'Eymen',
    nachname: 'Muster',
    geschlecht: 'maennlich',
    klasse: 'grundkurs',
    alter: 11,
    mutter: 'Nur Muster',
    vater: 'Erkan Muster',
    zurueck: true,
    sepa: false,
    abgemeldet: true,
    notiz: '[Beispiel] Abgemeldet – Umzug',
  },
];

/** Tage seit der Abmeldung der abgemeldeten Beispielschüler (Abmeldetag = heute minus diese Zahl). */
const ABGEMELDET_VOR_TAGEN = 5;

/**
 * Einwilligungen der Anmeldung im Format der Aufnahme (Schlüssel → Zeitpunkt, Textversion, Sprache): Textversion wie im
 * Eingang der SHA-256 des deutschen Wortlauts aus `messages/bereiche/voranmeldung.json` (beim Mandat samt Hinweis zur
 * Erstattung, siehe `sendeVoranmeldung`).
 */
function beispielEinwilligungen(erteiltAm: string, s: Beispielschueler): Record<string, EinwilligungNachweis> {
  const { einwilligung: texte, hinweisMandat } = voranmeldungTexte.de.voranmeldung;
  const nachweis = (text: string): EinwilligungNachweis => ({ erteiltAm, textVersion: sha256(text), sprache: 'de' });
  return {
    'voranmeldung.einwilligung.kontakt': nachweis(texte.kontakt),
    'voranmeldung.einwilligung.datenschutz': nachweis(texte.datenschutz),
    'voranmeldung.einwilligung.anmeldung': nachweis(texte.anmeldung),
    ...(s.sepa ? { 'voranmeldung.einwilligung.sepa': nachweis(`${texte.sepa}\n${hinweisMandat}`) } : {}),
    ...(s.gesundheit ? { 'voranmeldung.einwilligung.gesundheit': nachweis(texte.gesundheit) } : {}),
  };
}

async function schuelertabelle(autorId: string) {
  const [schon] = await db.select({ id: schema.lernende.id }).from(schema.lernende).where(eq(schema.lernende.mitgliedsnummer, 'BSP-101'));
  if (schon) return 0;
  const zeitpunkt = (tage: number) => new Date(Date.now() + tage * 86_400_000);
  const zweistellig = (n: number) => String(n).padStart(2, '0');
  for (const [i, s] of BEISPIELSCHUELER.entries()) {
    // Monat und Tag streuen (immer gültige Kalendertage, höchstens der 27.); das Jahr so, dass das Kind heute genau
    // `alter` Jahre alt ist: Geburtstag in diesem Jahr schon gewesen (Monat/Tag nicht nach heute) → jahr - alter
    const monatTag = `${zweistellig((i % 12) + 1)}-${zweistellig(((i * 7) % 27) + 1)}`;
    const geburtsjahr = monatTag <= heute.slice(5) ? jahr - s.alter : jahr - s.alter - 1;
    const geburtsdatum = `${geburtsjahr}-${monatTag}`;
    const telefon = (n: number) => `0000 ${String(100_000 + i * 10 + n)}`;
    const eingetragen = zeitpunkt(-60 + i).toISOString();
    const daten: LernendeDaten = {
      vorname: s.vorname,
      nachname: s.nachname,
      geburtsdatum,
      geschlecht: s.geschlecht,
      strasse: '[Beispielstraße 1]',
      plz: '00000',
      ort: '[Beispielort]',
      klasse: s.klasse,
      eltern: [
        { name: s.mutter, telefon: telefon(1), rolle: 'mutter', quelle: 'verwaltung' },
        { name: s.vater, telefon: telefon(2), rolle: 'vater', quelle: 'verwaltung' },
      ],
      gesundheit: s.gesundheit ?? null,
      sepa: s.sepa ? { kontoinhaber: s.mutter, bank: '[Beispielbank]', iban: BEISPIEL_IBANS[0], erteiltAm: eingetragen } : null,
      einwilligungen: beispielEinwilligungen(eingetragen, s),
    };
    const paket = verschluessele(daten);
    const [z] = await db
      .insert(schema.lernende)
      .values({
        datenVerschluesselt: paket.daten,
        schluesselId: paket.schluesselId,
        anzeigename: anzeigenameAus(`${s.vorname} ${s.nachname}`),
        sechzehnAm: sechzehnAus(geburtsdatum),
        aufgenommenVon: 'beispielkonten',
        // Aufnahme vor allem anderen (Formular zurück, Notizen, Abmeldung)
        aufgenommenAm: new Date(eingetragen),
        mitgliedsnummer: `BSP-${101 + i}`,
        formularZurueckAm: s.zurueck ? tagPlus(heute, -40 + i) : null,
        status: s.abgemeldet ? 'beendet' : 'aktiv',
        abgemeldetAm: s.abgemeldet ? tagPlus(heute, -ABGEMELDET_VOR_TAGEN) : null,
        // Löschfrist wie beim Austritt in der Verwaltung: zwölf Monate nach der Abmeldung
        loeschenAb: s.abgemeldet ? zeitpunkt(360) : null,
      })
      .returning({ id: schema.lernende.id });
    if (s.notiz) {
      const v = verschluessele(s.notiz);
      // Alle Notizen in der Vergangenheit (nach der Aufnahme, 30 bis 9 Tage alt); die Notiz zur Abmeldung einen Tag nach
      // dem Abmeldetag
      const erstelltAm = s.abgemeldet ? zeitpunkt(-ABGEMELDET_VOR_TAGEN + 1) : zeitpunkt(-30 + i);
      await db
        .insert(schema.lernendeNotiz)
        .values({ lernendeId: z.id, textVerschluesselt: v.daten, schluesselId: v.schluesselId, autorId, erstelltAm });
    }
  }
  return BEISPIELSCHUELER.length;
}

/** Drei Voranmeldungen im Eingang der Verwaltung (nur Vorführung): dieselben Felder wie im Formular der Website. */
async function beispielanmeldungen() {
  const [schon] = await db.select({ id: schema.eingang.id }).from(schema.eingang).limit(1);
  if (schon) return;
  const [kurs] = await db.select({ id: schema.kurs.id }).from(schema.kurs).limit(1);
  const kursId = kurs?.id ?? null;
  const mail = (name: string) => `${name}@beispiel.invalid`;
  const v = voranmeldungTexte.de.voranmeldung;
  const kind = (o: {
    vorname: string;
    geschlecht: string;
    alter: number;
    klasse: string;
    mutter: string;
    vater: string;
    geschwister: string;
  }) => ({
    sprache: 'de',
    klasse: o.klasse,
    geschlecht: o.geschlecht,
    vorname: o.vorname,
    nachname: 'Beispiel',
    geburtsdatum: `${jahr - o.alter}-05-12`,
    strasse: '[Beispielstraße 1]',
    plz: '00000',
    ort: '[Beispielort]',
    eltern1Rolle: 'mutter',
    eltern1Name: `${o.mutter} Beispiel`,
    eltern1Telefon: '0000 200101',
    eltern1Email: mail(o.mutter.toLowerCase().replaceAll('ü', 'ue')),
    eltern2Rolle: 'vater',
    eltern2Name: `${o.vater} Beispiel`,
    eltern2Telefon: '0000 200102',
    eltern2Email: '',
    geschwister: o.geschwister,
    ausgefuelltVon: `${o.mutter} Beispiel`,
    einwilligungKontakt: 'ja',
    einwilligungDatenschutz: 'ja',
    gesundheit: '',
    kontoinhaber: `${o.mutter} Beispiel`,
    bank: '[Beispielbank]',
    iban: BEISPIEL_IBANS[0],
    einwilligungSepa: 'ja',
    einwilligungAnmeldung: 'ja',
  });
  const zurAnmeldung = [
    { schluessel: 'voranmeldung.einwilligung.kontakt', text: v.einwilligung.kontakt },
    { schluessel: 'voranmeldung.einwilligung.datenschutz', text: v.einwilligung.datenschutz },
    { schluessel: 'voranmeldung.einwilligung.anmeldung', text: v.einwilligung.anmeldung },
    { schluessel: 'voranmeldung.einwilligung.sepa', text: `${v.einwilligung.sepa}\n${v.hinweisMandat}` },
  ];
  const liste: NeuerEingang[] = [
    {
      art: 'voranmeldung',
      status: 'neu',
      vor: 3,
      bezugId: kursId,
      daten: kind({
        vorname: 'Leyla',
        geschlecht: 'weiblich',
        alter: 8,
        klasse: 'vorbereitung',
        mutter: 'Songül',
        vater: 'Ismail',
        geschwister: 'Ein Bruder (5)',
      }),
      einwilligungen: zurAnmeldung,
    },
    {
      art: 'voranmeldung',
      status: 'neu',
      vor: 27,
      bezugId: kursId,
      sprache: 'tr',
      daten: kind({
        vorname: 'Bilal',
        geschlecht: 'maennlich',
        alter: 6,
        klasse: 'kindergarten',
        mutter: 'Meryem',
        vater: 'Kadir',
        geschwister: '',
      }),
      einwilligungen: zurAnmeldung,
    },
    {
      art: 'voranmeldung',
      status: 'in_bearbeitung',
      vor: 74,
      bezugId: kursId,
      daten: kind({
        vorname: 'Sümeyye',
        geschlecht: 'weiblich',
        alter: 11,
        klasse: 'grundkurs',
        mutter: 'Rabia',
        vater: 'Osman',
        geschwister: '',
      }),
      einwilligungen: zurAnmeldung,
      notiz: '[Beispiel] Rückruf am Freitag vereinbart.',
    },
  ];
  await schreibeEingaenge(db, liste, null);
}

/** Weitere Gruppen der Vorführung: füllen die Woche (Verwaltung › Gruppen) und nehmen die Beispielschüler auf. */
const WEITERE_GRUPPEN = [
  {
    de: '[Beispielgruppe] Koran lesen',
    tr: '[Örnek grup] Kur’an okuma',
    en: '[Sample group] Reading the Quran',
    kursart: 'kuran',
    tage: [3],
    von: '16:30',
    bis: '18:00',
  },
  {
    de: '[Beispielgruppe] Tajwid',
    tr: '[Örnek grup] Tecvid',
    en: '[Sample group] Tajweed',
    kursart: 'tecvid',
    tage: [5],
    von: '17:00',
    bis: '18:30',
  },
  {
    de: '[Beispielgruppe] Nachmittag',
    tr: '[Örnek grup] Öğleden sonra',
    en: '[Sample group] Afternoon',
    kursart: 'elifbe',
    tage: [6],
    von: '14:00',
    bis: '16:00',
  },
] as const;

/** Nur ohne --praefix, je Gruppe einmal: Leitung zu zweit, Termine für drei Wochen, Mitglieder reihum aus der Schülertabelle. */
async function weitereGruppen(lehrkraft: string, aufsicht: string) {
  const kinder = await db
    .select({ id: schema.lernende.id })
    .from(schema.lernende)
    .where(and(sql`${schema.lernende.mitgliedsnummer} like 'BSP-%'`, eq(schema.lernende.status, 'aktiv')))
    .orderBy(asc(schema.lernende.mitgliedsnummer));
  let neu = 0;
  for (const [i, w] of WEITERE_GRUPPEN.entries()) {
    const [schon] = await db
      .select({ id: schema.gruppe.id })
      .from(schema.gruppe)
      .where(sql`${schema.gruppe.name}->>'de' = ${w.de}`);
    if (schon) continue;
    const [g] = await db
      .insert(schema.gruppe)
      .values({
        name: { de: w.de, tr: w.tr, en: w.en },
        kursart: w.kursart,
        schuljahr: `${jahr}/${jahr + 1}`,
        beginn: tagPlus(heute, -35),
        ort: '[Unterrichtsraum – Beispiel]',
        wochentage: [...w.tage],
        uhrzeitVon: w.von,
        uhrzeitBis: w.bis,
        chatModus: 'aus',
        erstelltVon: 'beispielkonten',
      })
      .returning({ id: schema.gruppe.id });
    await db.insert(schema.gruppenLeitung).values([
      { gruppeId: g.id, benutzerId: lehrkraft, rolle: 'lehrkraft' },
      { gruppeId: g.id, benutzerId: aufsicht, rolle: 'aufsicht' },
    ]);
    const dabei = kinder.filter((_, k) => k % WEITERE_GRUPPEN.length === i);
    if (dabei.length)
      await db.insert(schema.gruppenMitglied).values(dabei.map((k) => ({ gruppeId: g.id, lernendeId: k.id, seit: tagPlus(heute, -35) })));
    await erzeugeTermine(g.id, tagPlus(heute, 1), tagPlus(heute, 21));
    neu += 1;
  }
  return neu;
}

/**
 * Lehrplan-Planer (ADR 0054): die nächsten Termine der Beispielgruppe bekommen die Elifbe-Stufen ab 3 (Stufen 1–2 sind
 * laut Beispiel-Fortschritt geschafft), der erste zusätzlich ein freies Thema. Nur ohne --praefix und nur, solange die
 * Gruppe noch keinen Plan hat.
 */
async function beispielplan(gruppeId: string) {
  const termine = await db
    .select({ id: schema.unterrichtstermin.id })
    .from(schema.unterrichtstermin)
    .where(
      and(
        eq(schema.unterrichtstermin.gruppeId, gruppeId),
        gte(schema.unterrichtstermin.datum, heute),
        eq(schema.unterrichtstermin.ausgefallen, false),
      ),
    )
    .orderBy(asc(schema.unterrichtstermin.datum), asc(schema.unterrichtstermin.beginn));
  if (!termine.length) return 0;
  const [geplant] = await db
    .select({ terminId: schema.unterrichtsplan.terminId })
    .from(schema.unterrichtsplan)
    .where(
      inArray(
        schema.unterrichtsplan.terminId,
        termine.map((t) => t.id),
      ),
    )
    .limit(1);
  if (geplant) return 0;
  const stufen = await db
    .select({ id: schema.lehrplanStufe.id, reihenfolge: schema.lehrplanStufe.reihenfolge })
    .from(schema.lehrplanStufe)
    .where(eq(schema.lehrplanStufe.kursart, 'elifbe'))
    .orderBy(asc(schema.lehrplanStufe.reihenfolge));
  const offen = stufen.filter((s) => s.reihenfolge >= 3).slice(0, 4);
  const werte = offen.flatMap((s, i) => (termine[i] ? [{ terminId: termine[i].id, stufeId: s.id, position: 0 }] : []));
  if (werte.length) await db.insert(schema.unterrichtsplan).values(werte).onConflictDoNothing();
  await db
    .update(schema.unterrichtstermin)
    .set({ thema: '[Beispiel] Wiederholung und neue Buchstaben' })
    .where(eq(schema.unterrichtstermin.id, termine[0].id));
  return werte.length;
}

async function main() {
  if (values.neu) await loesche();
  const gemeinde = await erwachsen('gemeinde', 'Amira Beispiel', ['gemeinde']);
  const eltern = await erwachsen('eltern', 'Yusuf Beispiel', ['gemeinde', 'eltern']);
  const lehrkraft = await erwachsen('lehrkraft', 'Selin Beispiel', ['gemeinde', 'lehrkraft']);
  // Zweite erwachsene Person in der Gruppenleitung (S-02: Kanäle nur mit mindestens zwei Erwachsenen)
  const aufsicht = await erwachsen('aufsicht', 'Hatice Beispiel', ['gemeinde', 'lehrkraft']);

  // Kinder des Elternkontos: Lerndatensatz + Eltern-Bezug + Einwilligungen → Kinderzugang
  const emre = await lernende(NAMEN.emre, 'Emre', `${jahr + 4}-03-14`);
  const zeynep = await lernende(NAMEN.zeynep, 'Zeynep', `${jahr + 6}-06-02`);
  // Yunus ist seit zehn Tagen 16: Übergang (D-11) – die Einwilligung der Eltern gilt noch 20 Tage, dann zählt seine eigene
  const yunus = await lernende(NAMEN.yunus, 'Yunus', tagPlus(heute, -10));
  if (emre.neu) {
    await db.insert(schema.elternKind).values({ elternId: eltern.id, lernendeId: emre.id, bestaetigtAm: new Date() });
    await einwilligen(emre.id, eltern.id, ['lernplattform', 'kinderkonto', 'gruppenchat']);
  }
  if (zeynep.neu) {
    await db.insert(schema.elternKind).values({ elternId: eltern.id, lernendeId: zeynep.id, bestaetigtAm: new Date() });
    await einwilligen(zeynep.id, eltern.id, ['lernplattform', 'kinderkonto', 'gruppenchat']);
  }
  const kind = await kinderzugang(benutzername, emre.id, eltern.id);
  if (yunus.neu) {
    await db.insert(schema.elternKind).values({ elternId: eltern.id, lernendeId: yunus.id, bestaetigtAm: new Date() });
    await einwilligen(yunus.id, eltern.id, ['lernplattform', 'kinderkonto', 'gruppenchat']);
  }
  const kind2 = await kinderzugang(benutzername2, zeynep.id, eltern.id);
  const kind3 = await kinderzugang(benutzername3, yunus.id, eltern.id);

  const gruppeId = await beispielgruppe({
    lehrkraft: lehrkraft.id,
    aufsicht: aufsicht.id,
    eltern: eltern.id,
    emre: { lernendeId: emre.id, benutzerId: kind.id },
    zeynep: { lernendeId: zeynep.id, benutzerId: kind2.id },
    yunus: yunus.id,
  });
  // Schülertabelle und Planer nur ohne Präfix (Vorführung, lokal) – E2E-Läufe mit eigenem Präfix bleiben schlank
  const schueler = praefix ? 0 : await schuelertabelle(lehrkraft.id);
  if (!praefix) await weitereGruppen(lehrkraft.id, aufsicht.id);
  if (!praefix && vorfuehrung()) await beispielanmeldungen();
  const geplant = praefix ? 0 : await beispielplan(gruppeId);

  const ergebnis = {
    gemeinde: { email: gemeinde.email, passwort: gemeinde.passwort },
    eltern: { email: eltern.email, passwort: eltern.passwort },
    lehrkraft: { email: lehrkraft.email, passwort: lehrkraft.passwort },
    aufsicht: { email: aufsicht.email, passwort: aufsicht.passwort },
    kind: { benutzername: kind.benutzername, passwort: kind.passwort },
    kind2: { benutzername: kind2.benutzername, passwort: kind2.passwort },
    kind3: { benutzername: kind3.benutzername, passwort: kind3.passwort },
    lernplattform: {
      gruppeId,
      gruppe: GRUPPE.de,
      kinder: {
        emre: { id: emre.id, name: NAMEN.emre },
        zeynep: { id: zeynep.id, name: NAMEN.zeynep },
        yunus: { id: yunus.id, name: NAMEN.yunus },
      },
    },
  };
  if (values.json) {
    console.log(JSON.stringify(ergebnis));
    return;
  }
  console.log('Beispielkonten (Passwort nur bei neu angelegten Konten; vorhandene bleiben unverändert):');
  for (const [art, z] of Object.entries(ergebnis)) {
    if (!('passwort' in z)) continue;
    const name = 'email' in z ? z.email : z.benutzername;
    console.log(`  ${art.padEnd(10)} ${name.padEnd(36)} ${z.passwort ?? '(vorhanden, Passwort unverändert)'}`);
  }
  console.log(`Beispielgruppe: ${GRUPPE.de} (${gruppeId})`);
  if (schueler || geplant) console.log(`Schülertabelle: ${schueler} Beispiel-Lernende neu, Planer: ${geplant} Stufen eingeplant`);
  console.log('Lehrkraft und Aufsicht: beim ersten Anmelden ist die Einrichtung des zweiten Faktors Pflicht.');
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
