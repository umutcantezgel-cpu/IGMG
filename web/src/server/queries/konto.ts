import 'server-only';
import { and, asc, desc, eq, inArray, isNotNull, isNull, or } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { entschluessele } from '@/lib/krypto';
import { geraetAus, type Geraet } from '@/lib/konto/geraet';
import { istKinderAdresse } from '@/lib/konto/regeln';
import { einwilligungsLage } from '@/lib/konto/sechzehn';
import { ibanMaskiert } from '@/lib/lernen/schueler';
import { leseEinwilligungen, type LernendeDaten } from '@/lib/lernen/verwaltung';
import { lernappFuerExport } from '@/lib/lernapp/export';
import { abgabenFuerExport } from '@/lib/lernapp/schreiben/dienst';

/**
 * Daten für „Mein Bereich“ (ADR 0026). Ohne Cache (Seiten sind dynamisch, `no-store`). Aufrufer prüfen vorher das
 * Konto (`verlangeMeinBereich`/`verlangeKontoSeite`) und übergeben nur die eigene Konto-ID.
 */
export type SitzungEintrag = { id: string; seit: string; zuletzt: string; geraet: Geraet; aktuell: boolean };
export type PasskeyEintrag = { id: string; name: string | null; erstellt: string | null; geraetTyp: string; gesichert: boolean };

export type KontoDetails = {
  name: string;
  email: string | null;
  benutzername: string | null;
  zweiFaktor: boolean;
  angelegt: string;
  anzeigename: string;
  sprache: string;
  istKind: boolean;
  loeschenAb: string | null;
  sitzungen: SitzungEintrag[];
  passkeys: PasskeyEintrag[];
};

/**
 * Zweiter Faktor wirklich eingerichtet? Derselbe Stand wie auf der Seite „Konto“ (`zweiFaktor`). Nicht aus der Sitzung:
 * Im Testzugang der Vorführung gilt der Faktor dort als erfüllt, ohne eingerichtet zu sein (ADR 0052).
 */
export async function zweiFaktorEingerichtet(benutzerId: string): Promise<boolean> {
  const [u] = await db.select({ an: schema.user.twoFactorEnabled }).from(schema.user).where(eq(schema.user.id, benutzerId)).limit(1);
  return Boolean(u?.an);
}

export async function ladeKontoDetails(benutzerId: string, aktuelleSitzung: string | null): Promise<KontoDetails | null> {
  const [u] = await db
    .select({
      name: schema.user.name,
      email: schema.user.email,
      username: schema.user.username,
      zweiFaktor: schema.user.twoFactorEnabled,
      angelegt: schema.user.createdAt,
    })
    .from(schema.user)
    .where(eq(schema.user.id, benutzerId))
    .limit(1);
  if (!u) return null;
  const [[profil], sitzungen, passkeys] = await Promise.all([
    db.select().from(schema.kontoProfil).where(eq(schema.kontoProfil.benutzerId, benutzerId)).limit(1),
    db
      .select({ id: schema.session.id, seit: schema.session.createdAt, zuletzt: schema.session.updatedAt, ua: schema.session.userAgent })
      .from(schema.session)
      .where(eq(schema.session.userId, benutzerId))
      .orderBy(desc(schema.session.updatedAt)),
    db
      .select({
        id: schema.passkey.id,
        name: schema.passkey.name,
        erstellt: schema.passkey.createdAt,
        geraetTyp: schema.passkey.deviceType,
        gesichert: schema.passkey.backedUp,
      })
      .from(schema.passkey)
      .where(eq(schema.passkey.userId, benutzerId)),
  ]);
  return {
    name: u.name,
    email: istKinderAdresse(u.email) ? null : u.email,
    benutzername: u.username,
    zweiFaktor: Boolean(u.zweiFaktor),
    angelegt: u.angelegt.toISOString(),
    anzeigename: profil?.anzeigename ?? u.name,
    sprache: profil?.sprache ?? 'de',
    istKind: profil?.istKind ?? false,
    loeschenAb: profil?.loeschenAb?.toISOString() ?? null,
    sitzungen: sitzungen.map((s) => ({
      id: s.id,
      seit: s.seit.toISOString(),
      zuletzt: s.zuletzt.toISOString(),
      geraet: geraetAus(s.ua),
      aktuell: s.id === aktuelleSitzung,
    })),
    passkeys: passkeys.map((p) => ({
      id: p.id,
      name: p.name,
      erstellt: p.erstellt?.toISOString() ?? null,
      geraetTyp: p.geraetTyp,
      gesichert: p.gesichert,
    })),
  };
}

/** Versuch, verschlüsselte Personendaten zu lesen (Schlüssel rotiert oder fehlt → Hinweis statt Abbruch). */
function lesbar(daten: Buffer, schluesselId: number): unknown {
  try {
    return entschluessele(daten, schluesselId);
  } catch {
    return '[nicht entschlüsselbar – bitte an die Gemeinde wenden]';
  }
}

/**
 * Datenexport (Art. 15 und 20 DSGVO): alle Daten, die zum Konto gespeichert sind, maschinenlesbar. Ohne
 * Passwort-Hash, ohne TOTP-Geheimnis, ohne Sitzungs-Token und ohne öffentliche Passkey-Schlüssel (Sicherheitsdaten,
 * die der Person nichts sagen und bei Verlust der Datei schaden würden). Weitere Bereiche (Lernplattform, Chat)
 * ergänzen ihre Daten hier, sobald sie gebaut sind. Lern-App (L5-03): eigene Schreibabgaben mit Text, Selbsteinschätzung
 * und Rückmeldung der Lehrkraft (entschlüsselt; ohne Kennung der korrigierenden Lehrkraft); dazu (S-L3 N-2) Lernprofil,
 * Ereignisse, Kartenstand, Lerntage, Zustimmung zur Bestenliste und Familien-Bestenliste (`lernapp/export.ts`).
 *
 * Angaben der Lernenden (ADR 0054): Die volle IBAN eines SEPA-Mandats steht nie in der Datei (nur maskiert) – sie zeigt
 * allein die Verwaltung mit `lernende.bankdaten.lesen` und Audit. Das Mandat (Bankverbindung der Eltern, Daten Dritter)
 * bekommen nur bestätigte Eltern (`eltern_kind.bestaetigt_am`), dort mit maskierter IBAN; ebenso die Gesundheitsangaben
 * und die Notizen der Verwaltung (nur Text und Datum, ohne Autor). Ein unbestätigter Bezug (Vier-Augen-Freigabe steht
 * aus) bekommt nichts davon – wie überall sonst. Zum eigenen Datensatz bekommt eine Person unter 16 weder Mandat noch
 * Gesundheitsangaben noch Notizen (die Rechte üben die Eltern aus) – maßgeblich ist das Alter (`einwilligungsLage`),
 * nicht die Kontoart, denn ein Kinderkonto bleibt auch nach dem 16. Geburtstag eines. Ab 16 (auch im Übergang; ohne
 * bekanntes Geburtsdatum nur mit eigenem Konto) die eigenen Gesundheitsangaben und Notizen, aber nie das Mandat. Mitgliedsnummer, „Formular zurück“ und
 * Abmeldetag stehen immer darin. Einwilligungen nur zu dem, was in der Datei steht.
 */
export async function exportiereKontodaten(benutzerId: string): Promise<Record<string, unknown>> {
  const [u] = await db
    .select({
      id: schema.user.id,
      name: schema.user.name,
      email: schema.user.email,
      emailVerified: schema.user.emailVerified,
      username: schema.user.username,
      zweiFaktor: schema.user.twoFactorEnabled,
      angelegt: schema.user.createdAt,
      geaendert: schema.user.updatedAt,
    })
    .from(schema.user)
    .where(eq(schema.user.id, benutzerId))
    .limit(1);
  if (!u) return {};
  const [
    profil,
    gemeinde,
    verwaltung,
    einwilligungen,
    sitzungen,
    passkeys,
    eigeneLernende,
    kinder,
    protokoll,
    antraege,
    zusammenfassung,
    schreibabgaben,
    lernapp,
    dienste,
    hatim,
  ] = await Promise.all([
    db.select().from(schema.kontoProfil).where(eq(schema.kontoProfil.benutzerId, benutzerId)),
    db
      .select({ rolle: schema.gemeindeRolle.rolle, seit: schema.gemeindeRolle.erstelltAm })
      .from(schema.gemeindeRolle)
      .where(eq(schema.gemeindeRolle.benutzerId, benutzerId)),
    db
      .select({
        rolle: schema.rolleZuweisung.rolle,
        organisation: schema.rolleZuweisung.organisation,
        seit: schema.rolleZuweisung.erstelltAm,
      })
      .from(schema.rolleZuweisung)
      .where(eq(schema.rolleZuweisung.benutzerId, benutzerId)),
    db
      .select({
        art: schema.kontoEinwilligung.art,
        textVersion: schema.kontoEinwilligung.textVersion,
        sprache: schema.kontoEinwilligung.sprache,
        erteiltAm: schema.kontoEinwilligung.erteiltAm,
        widerrufenAm: schema.kontoEinwilligung.widerrufenAm,
        fuerLernende: schema.kontoEinwilligung.lernendeId,
      })
      .from(schema.kontoEinwilligung)
      .where(or(eq(schema.kontoEinwilligung.benutzerId, benutzerId), eq(schema.kontoEinwilligung.erteiltVon, benutzerId))),
    db
      .select({
        seit: schema.session.createdAt,
        zuletzt: schema.session.updatedAt,
        ablauf: schema.session.expiresAt,
        ua: schema.session.userAgent,
      })
      .from(schema.session)
      .where(eq(schema.session.userId, benutzerId)),
    db
      .select({ name: schema.passkey.name, erstellt: schema.passkey.createdAt, geraetTyp: schema.passkey.deviceType })
      .from(schema.passkey)
      .where(eq(schema.passkey.userId, benutzerId)),
    db.select().from(schema.lernende).where(eq(schema.lernende.benutzerId, benutzerId)),
    db
      .select({
        lernende: schema.lernende,
        sorgeberechtigt: schema.elternKind.sorgeberechtigt,
        bestaetigtAm: schema.elternKind.bestaetigtAm,
      })
      .from(schema.elternKind)
      .innerJoin(schema.lernende, eq(schema.lernende.id, schema.elternKind.lernendeId))
      .where(eq(schema.elternKind.elternId, benutzerId)),
    db
      .select({ zeitpunkt: schema.auditEintrag.zeitpunkt, aktion: schema.auditEintrag.aktion })
      .from(schema.auditEintrag)
      .where(eq(schema.auditEintrag.benutzerId, benutzerId))
      .orderBy(desc(schema.auditEintrag.zeitpunkt))
      .limit(1000),
    db
      .select({
        nummer: schema.ticket.nummer,
        titel: schema.ticket.titel,
        status: schema.ticket.status,
        erstellt: schema.ticket.erstelltAm,
      })
      .from(schema.ticket)
      .where(and(eq(schema.ticket.erstelltVon, benutzerId), inArray(schema.ticket.kategorie, ['loeschantrag']))),
    // Mail-Zusammenfassung (F-38): gewählte Themen, Zählbeginn, letzter Versand
    db
      .select({
        themen: schema.mailZusammenfassung.themen,
        seit: schema.mailZusammenfassung.seit,
        letzterVersand: schema.mailZusammenfassung.letzterVersand,
        bestelltAm: schema.mailZusammenfassung.erstelltAm,
      })
      .from(schema.mailZusammenfassung)
      .where(eq(schema.mailZusammenfassung.benutzerId, benutzerId)),
    abgabenFuerExport(benutzerId),
    lernappFuerExport(benutzerId),
    // Eigene Zusagen im Ehrenamt: welcher Dienst, wann, seit wann eingetragen
    db
      .select({
        titel: schema.dienst.titel,
        beginn: schema.dienst.beginn,
        faelltAus: isNotNull(schema.dienst.abgesagtAm).mapWith(Boolean),
        eingetragenAm: schema.dienstEintrag.eingetragenAm,
      })
      .from(schema.dienstEintrag)
      .innerJoin(schema.dienst, eq(schema.dienst.id, schema.dienstEintrag.dienstId))
      .where(eq(schema.dienstEintrag.benutzerId, benutzerId))
      .orderBy(asc(schema.dienst.beginn)),
    // Eigene Cüz der gemeinsamen Hatim: welcher, seit wann, wann gelesen
    db
      .select({
        titel: schema.hatim.titel,
        cuz: schema.hatimTeil.cuz,
        uebernommenAm: schema.hatimTeil.vergebenAm,
        gelesenAm: schema.hatimTeil.gelesenAm,
      })
      .from(schema.hatimTeil)
      .innerJoin(schema.hatim, eq(schema.hatim.id, schema.hatimTeil.hatimId))
      .where(eq(schema.hatimTeil.benutzerId, benutzerId))
      .orderBy(asc(schema.hatimTeil.vergebenAm)),
  ]);
  const istKind = profil[0]?.istKind ?? false;
  const heute = berlinerDatum(new Date());
  /**
   * Was zusätzlich in die Datei darf: Gesundheitsangaben (Art. 9), Notizen der Verwaltung und das SEPA-Mandat
   * (maskiert). Notizen gehen dorthin, wo auch die Gesundheitsangaben hin dürfen: Unter 16 üben die Eltern die Rechte
   * aus, und Notizen können Hinweise über die Eltern enthalten (Daten Dritter) – also bestätigte Eltern und die Person
   * selbst erst, wenn nicht mehr die Eltern einwilligen.
   */
  type Freigabe = { gesundheit: boolean; notizen: boolean; sepa: boolean };
  // Eigener Datensatz: ab 16 – das Alter zählt, nicht die Kontoart (ein Kinderkonto bleibt auch dann eines). Ohne
  // bekanntes Geburtsdatum nur mit eigenem Konto. Das Mandat nie.
  const selbstFrei = (l: typeof schema.lernende.$inferSelect) =>
    (!istKind && l.sechzehnAm === null) || einwilligungsLage(l.sechzehnAm, heute) !== 'eltern';
  // Notizen nur laden, wo sie in die Datei dürfen
  const notizenFrei = [
    ...eigeneLernende.filter(selbstFrei).map((l) => l.id),
    ...kinder.filter((k) => k.bestaetigtAm !== null).map((k) => k.lernende.id),
  ];
  const notizenRoh = notizenFrei.length
    ? await db
        .select({
          lernendeId: schema.lernendeNotiz.lernendeId,
          text: schema.lernendeNotiz.textVerschluesselt,
          schluesselId: schema.lernendeNotiz.schluesselId,
          erstelltAm: schema.lernendeNotiz.erstelltAm,
        })
        .from(schema.lernendeNotiz)
        .where(inArray(schema.lernendeNotiz.lernendeId, notizenFrei))
        .orderBy(asc(schema.lernendeNotiz.erstelltAm), asc(schema.lernendeNotiz.id))
    : [];
  /** Notizen je Lernende: entschlüsselter Text und Datum – ohne Autor (Kennung der Person in der Verwaltung). */
  const notizenVon = (lernendeId: string) =>
    notizenRoh.filter((n) => n.lernendeId === lernendeId).map((n) => ({ text: lesbar(n.text, n.schluesselId), erstelltAm: n.erstelltAm }));
  const EINWILLIGUNG_ZU = { 'voranmeldung.einwilligung.sepa': 'sepa', 'voranmeldung.einwilligung.gesundheit': 'gesundheit' } as const;
  const angaben = (l: typeof schema.lernende.$inferSelect, frei: Freigabe): unknown => {
    const roh = lesbar(l.datenVerschluesselt, l.schluesselId);
    // Nicht entschlüsselbar: der Hinweistext bleibt, wie er ist
    if (!roh || typeof roh !== 'object') return roh;
    const { sepa, gesundheit, einwilligungen, ...rest } = roh as LernendeDaten;
    const gelesen = Object.entries(leseEinwilligungen(einwilligungen)).filter(([k]) => {
      const zu = EINWILLIGUNG_ZU[k as keyof typeof EINWILLIGUNG_ZU];
      return !zu || frei[zu];
    });
    return {
      ...rest,
      ...(!frei.gesundheit || gesundheit === undefined ? {} : { gesundheit }),
      ...(!frei.sepa || !sepa ? {} : { sepa: { ...sepa, iban: ibanMaskiert(sepa.iban) } }),
      ...(gelesen.length ? { einwilligungen: Object.fromEntries(gelesen) } : {}),
    };
  };
  const lernendeExport = (l: typeof schema.lernende.$inferSelect, frei: Freigabe) => ({
    anzeigename: l.anzeigename,
    status: l.status,
    aufgenommenAm: l.aufgenommenAm,
    sechzehnAm: l.sechzehnAm,
    mitgliedsnummer: l.mitgliedsnummer,
    formularZurueckAm: l.formularZurueckAm,
    abgemeldetAm: l.abgemeldetAm,
    angaben: angaben(l, frei),
    ...(frei.notizen ? { notizen: notizenVon(l.id) } : {}),
  });
  return {
    erstellt: new Date().toISOString(),
    hinweis: 'Datenexport nach Art. 15 und 20 DSGVO – IGMG Wetzlar',
    konto: {
      id: u.id,
      name: u.name,
      email: istKinderAdresse(u.email) ? null : u.email,
      emailBestaetigt: u.emailVerified,
      benutzername: u.username,
      zweiFaktorAktiv: Boolean(u.zweiFaktor),
      angelegt: u.angelegt,
      geaendert: u.geaendert,
    },
    profil: profil[0]
      ? { anzeigename: profil[0].anzeigename, sprache: profil[0].sprache, istKind: profil[0].istKind, loeschenAb: profil[0].loeschenAb }
      : null,
    kontoarten: gemeinde,
    verwaltungsrollen: verwaltung,
    einwilligungen,
    sitzungen: sitzungen.map((s) => ({ seit: s.seit, zuletzt: s.zuletzt, ablauf: s.ablauf, geraet: geraetAus(s.ua) })),
    passkeys,
    lernende: eigeneLernende.map((l) => {
      const selbst = selbstFrei(l);
      return lernendeExport(l, { gesundheit: selbst, notizen: selbst, sepa: false });
    }),
    kinder: kinder.map((k) => {
      const bestaetigt = k.bestaetigtAm !== null;
      return {
        ...lernendeExport(k.lernende, { gesundheit: bestaetigt, notizen: bestaetigt, sepa: bestaetigt }),
        sorgeberechtigt: k.sorgeberechtigt,
        bestaetigtAm: k.bestaetigtAm,
      };
    }),
    protokoll,
    antraege,
    zusammenfassungPerMail: zusammenfassung[0] ?? null,
    dienste,
    hatim,
    lernapp: { ...lernapp, schreibabgaben },
  };
}

/** Offener Löschantrag? (Profil-Frist gesetzt.) */
export async function ladeLoeschantrag(benutzerId: string): Promise<{ seit: string | null; loeschenAb: string } | null> {
  const [p] = await db
    .select({ loeschenAb: schema.kontoProfil.loeschenAb })
    .from(schema.kontoProfil)
    .where(and(eq(schema.kontoProfil.benutzerId, benutzerId)))
    .limit(1);
  if (!p?.loeschenAb) return null;
  const [t] = await db
    .select({ erstellt: schema.ticket.erstelltAm })
    .from(schema.ticket)
    .where(and(eq(schema.ticket.erstelltVon, benutzerId), eq(schema.ticket.kategorie, 'loeschantrag'), isNull(schema.ticket.geschlossenAm)))
    .orderBy(desc(schema.ticket.erstelltAm))
    .limit(1);
  return { seit: t?.erstellt.toISOString() ?? null, loeschenAb: p.loeschenAb.toISOString() };
}
