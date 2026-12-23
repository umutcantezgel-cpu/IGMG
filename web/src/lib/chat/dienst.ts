import 'server-only';
import { createHash } from 'node:crypto';
import { and, asc, count, desc, eq, gt, gte, inArray, isNotNull, isNull, lt, lte, max, ne, or, sql } from 'drizzle-orm';
import { cache } from 'react';
import { db, schema, type Transaktion } from '@/lib/db';
import type { Mehrsprachig } from '@/lib/db/schema/typen';
import { einwilligungGilt, einwilligungsLage } from '@/lib/konto/sechzehn';
import { uhrzeitBerlin, berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { entschluessele, verschluessele } from '@/lib/krypto';
import { loeseAbgabenVonGruppe } from '@/lib/lernapp/schreiben/folgen';
import { darfInGruppe, type GruppenAktion, type GruppenKontext } from '@/lib/rechte/gruppen';
import { KETTEN_ANFANG, kettenHash } from './hashkette';
import {
  alterAus,
  bereinigeText,
  chatName,
  leseGrund,
  type LeseGrund,
  MELDUNG_KONTEXT,
  pruefeText,
  RATE_MINUTE,
  RATE_TAG,
  REGELN_VERSION,
  schreibGrund,
  type SchreibGrund,
  type SchreibLage,
  type TextFehler,
} from './regeln';

/**
 * Chat-Dienst (S-01…S-18, ADR 0026/0027). Alle Funktionen bekommen den Gruppenkontext des Kontos und prüfen ihn
 * selbst – die Server Actions und die Abruf-Route laden ihn vorher (`verlangeKontoRecht` + `ladeGruppenKontext`).
 * Texte liegen nur verschlüsselt in der Datenbank (S-16) und erscheinen nie in Protokollen, Mails oder Push.
 */
export type KanalArt = 'gruppe' | 'eltern';
type ModerationsAktion = (typeof schema.moderationAktionEnum.enumValues)[number];

export type KanalLage = {
  kanalId: string;
  gruppeId: string;
  art: KanalArt;
  /** Archivierte Gruppe → Kanal gilt als archiviert (S2/S3), auch wenn die Kanalzeile noch „aktiv“ trägt. */
  status: 'aktiv' | 'pausiert' | 'archiviert';
  /** Pause durch die Rolle kinderschutz: Die Gruppenleitung hebt sie nicht auf (D-02, S2/S3). */
  kinderschutzPause: boolean;
  chatModus: 'aus' | 'nur_lehrkraft' | 'offen';
  chatVon: string;
  chatBis: string;
  mindestalter: number;
  erwachsene: number;
};

export async function ladeKanal(kanalId: string): Promise<KanalLage | null> {
  if (!/^[0-9a-f-]{36}$/i.test(kanalId)) return null;
  const [k] = await db
    .select({
      kanalId: schema.chatKanal.id,
      gruppeId: schema.chatKanal.gruppeId,
      art: schema.chatKanal.art,
      status: schema.chatKanal.status,
      kinderschutzPause: schema.chatKanal.kinderschutzPause,
      gruppeStatus: schema.gruppe.status,
      chatModus: schema.gruppe.chatModus,
      chatVon: schema.gruppe.chatVon,
      chatBis: schema.gruppe.chatBis,
      mindestalter: schema.gruppe.chatMindestalter,
    })
    .from(schema.chatKanal)
    .innerJoin(schema.gruppe, eq(schema.gruppe.id, schema.chatKanal.gruppeId))
    .where(eq(schema.chatKanal.id, kanalId));
  if (!k) return null;
  const { gruppeStatus, ...kanal } = k;
  // S-02: nur Erwachsene mit nicht gesperrtem Konto zählen (N-3 der Sicherheitsprüfung S1)
  const [{ zahl }] = await db
    .select({ zahl: count() })
    .from(schema.gruppenLeitung)
    .innerJoin(schema.user, eq(schema.user.id, schema.gruppenLeitung.benutzerId))
    .where(and(eq(schema.gruppenLeitung.gruppeId, k.gruppeId), isNull(schema.user.gesperrtAm)));
  // S2/S3: In einer archivierten Gruppe ist der Kanal zu – niemand schreibt dort mehr, auch nicht über die Action
  return { ...kanal, status: gruppeStatus === 'archiviert' ? 'archiviert' : kanal.status, erwachsene: zahl };
}

/** Kanäle einer Gruppe; legt fehlende an (je Gruppe genau ein Gruppen- und ein Elternkanal, S-01). */
export async function kanaeleDerGruppe(gruppeId: string): Promise<Record<KanalArt, string>> {
  await db
    .insert(schema.chatKanal)
    .values([
      { gruppeId, art: 'gruppe' },
      { gruppeId, art: 'eltern' },
    ])
    .onConflictDoNothing();
  const zeilen = await db
    .select({ id: schema.chatKanal.id, art: schema.chatKanal.art })
    .from(schema.chatKanal)
    .where(eq(schema.chatKanal.gruppeId, gruppeId));
  return Object.fromEntries(zeilen.map((z) => [z.art, z.id])) as Record<KanalArt, string>;
}

/** S-17: Notfall-Pause aller Chats – immer frisch aus der Datenbank (nie aus dem Cache). */
export async function notfallpauseAktiv(): Promise<boolean> {
  const [z] = await db
    .select({ wert: schema.einstellung.wert })
    .from(schema.einstellung)
    .where(eq(schema.einstellung.schluessel, 'kinderschutz'));
  return Boolean((z?.wert as { notfallpause?: boolean } | undefined)?.notfallpause);
}

const leseAktion = (art: KanalArt): GruppenAktion => (art === 'gruppe' ? 'chat.gruppe.lesen' : 'chat.eltern.lesen');
const schreibAktion = (art: KanalArt): GruppenAktion => (art === 'gruppe' ? 'chat.gruppe.schreiben' : 'chat.eltern.schreiben');

/** Lage zum Schreiben für ein Konto (ohne Ratenprüfung). */
export async function schreibLage(kanal: KanalLage, kontext: GruppenKontext, jetzt = new Date()): Promise<SchreibGrund> {
  return schreibGrund(await lageDaten(kanal, kontext, jetzt));
}

/** Darf das Konto die Nachrichten sehen? (Abruf-Route, Echtzeit-Token; H-1 der Sicherheitsprüfung S1) */
export async function leseLage(kanal: KanalLage, kontext: GruppenKontext, jetzt = new Date()): Promise<LeseGrund> {
  return leseGrund(await lageDaten(kanal, kontext, jetzt));
}

/** Alle Angaben für Lese- und Schreibentscheidung aus der Datenbank. */
async function lageDaten(kanal: KanalLage, kontext: GruppenKontext, jetzt: Date): Promise<SchreibLage> {
  const darfLesen = darfInGruppe(kontext, leseAktion(kanal.art), kanal.gruppeId);
  const istLeitung = kontext.leitung.has(kanal.gruppeId);
  const istLernende = kanal.art === 'gruppe' && !istLeitung && kontext.eigeneLernendeId !== null;
  const [stumm, regeln, lernende, einwilligung, pause] = await Promise.all([
    db
      .select({ bis: schema.chatStumm.bis })
      .from(schema.chatStumm)
      .where(and(eq(schema.chatStumm.kanalId, kanal.kanalId), eq(schema.chatStumm.benutzerId, kontext.benutzerId))),
    db
      .select({ v: schema.chatRegelnBestaetigt.version })
      .from(schema.chatRegelnBestaetigt)
      .where(and(eq(schema.chatRegelnBestaetigt.benutzerId, kontext.benutzerId), eq(schema.chatRegelnBestaetigt.version, REGELN_VERSION))),
    istLernende && kontext.eigeneLernendeId
      ? db.select({ sechzehnAm: schema.lernende.sechzehnAm }).from(schema.lernende).where(eq(schema.lernende.id, kontext.eigeneLernendeId))
      : Promise.resolve([]),
    istLernende && kontext.eigeneLernendeId
      ? db
          .select({ erteiltVon: schema.kontoEinwilligung.erteiltVon })
          .from(schema.kontoEinwilligung)
          .where(
            and(
              eq(schema.kontoEinwilligung.lernendeId, kontext.eigeneLernendeId),
              eq(schema.kontoEinwilligung.art, 'gruppenchat'),
              isNull(schema.kontoEinwilligung.widerrufenAm),
            ),
          )
      : Promise.resolve([]),
    notfallpauseAktiv(),
  ]);
  const heute = berlinerDatum(jetzt);
  const sechzehnAm = lernende[0]?.sechzehnAm ?? null;
  // D-11: bis 16 (und 30 Tage danach) zählt die Einwilligung der Eltern, danach nur die eigene
  const lage = einwilligungsLage(sechzehnAm, heute);
  return {
    darfLesen,
    darfSchreibenRecht: darfInGruppe(kontext, schreibAktion(kanal.art), kanal.gruppeId),
    istLeitung,
    kanalStatus: kanal.status,
    chatModus: kanal.chatModus,
    notfallpause: pause,
    erwachsene: kanal.erwachsene,
    uhrzeit: uhrzeitBerlin(jetzt),
    chatVon: kanal.chatVon,
    chatBis: kanal.chatBis,
    stummBis: stumm[0]?.bis ?? null,
    jetzt,
    istLernende,
    // Einwilligung nötig: vor 16 die der Eltern, nach dem Übergang die eigene (ohne Datum vorsichtig „unter 16“)
    unter16: true,
    einwilligungGruppenchat: einwilligungGilt(lage, einwilligung, kontext.benutzerId),
    alter: sechzehnAm ? alterAus(sechzehnAm, heute) : null,
    mindestalter: kanal.mindestalter,
    regelnBestaetigt: regeln.length > 0,
  };
}

/** Ein Elternkanal der eigenen Kinder: welche Gruppe und wann dort zuletzt jemand anderes geschrieben hat – sonst nichts (ADR 0034). */
export type Elternpost = { gruppeId: string; gruppe: Mehrsprachig; letzte: number | null };

/**
 * Elternkanäle, die dieses Elternkonto gerade lesen darf (Welle 20, B1), der mit der jüngsten fremden Nachricht zuerst. Heraus kommt nur
 * die Uhrzeit: kein Text, kein Name, keine Anzahl. Eigene und entfernte Nachrichten zählen nicht. Je Anfrage einmal.
 */
export const elternpost = cache(async (kontext: GruppenKontext): Promise<Elternpost[]> => {
  const gruppen = [...new Set([...kontext.kinder.values()].flatMap((g) => [...g]))].filter((id) =>
    darfInGruppe(kontext, 'chat.eltern.lesen', id),
  );
  if (!gruppen.length) return [];
  const jetzt = new Date();
  const zeilen = await db
    .select({ gruppeId: schema.gruppe.id, gruppe: schema.gruppe.name, kanalId: schema.chatKanal.id })
    .from(schema.gruppe)
    .leftJoin(schema.chatKanal, and(eq(schema.chatKanal.gruppeId, schema.gruppe.id), eq(schema.chatKanal.art, 'eltern')))
    .where(and(inArray(schema.gruppe.id, gruppen), eq(schema.gruppe.status, 'aktiv'), ne(schema.gruppe.chatModus, 'aus')));
  // Ohne Kanalzeile hat dort noch niemand gelesen oder geschrieben; sie entsteht beim ersten Öffnen
  const lesbar: typeof zeilen = [];
  for (const z of zeilen) {
    const kanal = z.kanalId ? await ladeKanal(z.kanalId) : null;
    if (!z.kanalId || (kanal && (await leseLage(kanal, kontext, jetzt)) === 'ok')) lesbar.push(z);
  }
  const kanaele = lesbar.flatMap((z) => z.kanalId ?? []);
  if (!kanaele.length) return lesbar.map(({ gruppeId, gruppe }) => ({ gruppeId, gruppe, letzte: null }));
  const n = schema.chatNachricht;
  const letzte = await db
    .select({ kanalId: n.kanalId, zeit: max(n.erstelltAm) })
    .from(n)
    .where(and(inArray(n.kanalId, kanaele), isNull(n.entferntAm), or(isNull(n.absenderId), ne(n.absenderId, kontext.benutzerId))))
    .groupBy(n.kanalId);
  const zeitVon = new Map(letzte.map((l) => [l.kanalId, l.zeit?.getTime() ?? null]));
  return lesbar
    .map(({ gruppeId, gruppe, kanalId }) => ({ gruppeId, gruppe, letzte: (kanalId && zeitVon.get(kanalId)) || null }))
    .sort((a, b) => (b.letzte ?? 0) - (a.letzte ?? 0));
});

/** Kennung eines Elternkanals im Gerätespeicher (gesehen, Entwurf): je Konto eine andere und ohne die Datenbank nicht zuzuordnen. */
export const geraeteKennung = (benutzerId: string, gruppeId: string): string =>
  createHash('sha256').update(`elternkanal ${benutzerId} ${gruppeId}`).digest('hex').slice(0, 16);

export type ChatNachricht = {
  id: number;
  eigen: boolean;
  name: string;
  /** null = entfernt (Platzhalter, S-09) */
  text: string | null;
  zeit: string;
  leitung: boolean;
  /** Nur für die Gruppenleitung (Stummschalten): Konto-ID des Absenders. */
  absender?: string;
};

export type AbrufErgebnis = {
  nachrichten: ChatNachricht[];
  /** S-09: IDs entfernter Nachrichten zwischen `abId` und `nachId` – der Browser zeigt sie schon und setzt den Platzhalter. */
  entfernt: number[];
  schreiben: SchreibGrund;
  regelnVersion: string;
};

/**
 * Nachrichten nach `nachId` (aufsteigend, höchstens 50; ohne `nachId` die letzten 50). Keine Lesebestätigungen (S-14).
 * Mit `abId` (erste Nachricht, die der Browser zeigt) zusätzlich die seither entfernten Nachrichten bis `nachId` (S-09):
 * Der Abruf liefert sonst nur Neues, und eine entfernte Nachricht bliebe in offenen Fenstern bis zum Neuladen stehen.
 */
export async function ladeNachrichten(
  kanal: KanalLage,
  kontext: GruppenKontext,
  nachId?: number,
  abId?: number,
): Promise<AbrufErgebnis | null> {
  if (!darfInGruppe(kontext, leseAktion(kanal.art), kanal.gruppeId)) return null;
  // S-03/S-17/D-01: Ohne (oder nach widerrufener) Einwilligung und während der Notfall-Pause sehen Kinder und Eltern
  // keine Nachrichten – nur den Grund, auch außerhalb der Öffnungszeiten oder bei Pause. Die Leitung liest weiter.
  const daten = await lageDaten(kanal, kontext, new Date());
  const lesen = leseGrund(daten);
  if (lesen === 'keinRecht') return null;
  if (lesen !== 'ok') return { nachrichten: [], entfernt: [], schreiben: lesen, regelnVersion: REGELN_VERSION };
  const lage = schreibGrund(daten);
  const basis = db
    .select({
      id: schema.chatNachricht.id,
      absenderId: schema.chatNachricht.absenderId,
      text: schema.chatNachricht.textVerschluesselt,
      schluesselId: schema.chatNachricht.schluesselId,
      zeit: schema.chatNachricht.erstelltAm,
      entfernt: schema.chatNachricht.entferntAm,
      anzeigename: schema.kontoProfil.anzeigename,
      name: schema.user.name,
    })
    .from(schema.chatNachricht)
    .leftJoin(schema.kontoProfil, eq(schema.kontoProfil.benutzerId, schema.chatNachricht.absenderId))
    .leftJoin(schema.user, eq(schema.user.id, schema.chatNachricht.absenderId));
  const zeilen =
    nachId !== undefined
      ? await basis
          .where(and(eq(schema.chatNachricht.kanalId, kanal.kanalId), gt(schema.chatNachricht.id, nachId)))
          .orderBy(asc(schema.chatNachricht.id))
          .limit(50)
      : (await basis.where(eq(schema.chatNachricht.kanalId, kanal.kanalId)).orderBy(desc(schema.chatNachricht.id)).limit(50)).reverse();
  const entfernt =
    nachId !== undefined && abId !== undefined && abId <= nachId
      ? (
          await db
            .select({ id: schema.chatNachricht.id })
            .from(schema.chatNachricht)
            .where(
              and(
                eq(schema.chatNachricht.kanalId, kanal.kanalId),
                gte(schema.chatNachricht.id, abId),
                lte(schema.chatNachricht.id, nachId),
                isNotNull(schema.chatNachricht.entferntAm),
              ),
            )
            .orderBy(desc(schema.chatNachricht.id))
            .limit(500)
        ).map((z) => z.id)
      : [];
  const leitung = new Set(
    (
      await db
        .select({ id: schema.gruppenLeitung.benutzerId })
        .from(schema.gruppenLeitung)
        .where(eq(schema.gruppenLeitung.gruppeId, kanal.gruppeId))
    ).map((z) => z.id),
  );
  const fuerLeitung = kontext.leitung.has(kanal.gruppeId);
  return {
    nachrichten: zeilen.map((z) => ({
      ...(fuerLeitung && z.absenderId ? { absender: z.absenderId } : {}),
      id: z.id,
      eigen: z.absenderId === kontext.benutzerId,
      name: chatName(z.anzeigename ?? z.name ?? ''),
      text: z.entfernt ? null : entschluessele<string>(z.text, z.schluesselId),
      zeit: z.zeit.toISOString(),
      leitung: z.absenderId !== null && leitung.has(z.absenderId),
    })),
    entfernt,
    schreiben: lage,
    regelnVersion: REGELN_VERSION,
  };
}

export type SendeErgebnis = { ok: true; id: number } | { ok: false; grund: SchreibGrund | TextFehler | 'rate' };

/** S-13: 10 je Minute, 200 je Tag (über alle Kanäle der Person). Zählt in der Transaktion des Einfügens. */
async function rateUeberschritten(tx: Transaktion, benutzerId: string): Promise<boolean> {
  const [minute] = await tx
    .select({ zahl: count() })
    .from(schema.chatNachricht)
    .where(and(eq(schema.chatNachricht.absenderId, benutzerId), gte(schema.chatNachricht.erstelltAm, sql`now() - interval '1 minute'`)));
  const [tag] = await tx
    .select({ zahl: count() })
    .from(schema.chatNachricht)
    .where(and(eq(schema.chatNachricht.absenderId, benutzerId), gte(schema.chatNachricht.erstelltAm, sql`now() - interval '1 day'`)));
  return minute.zahl >= RATE_MINUTE || tag.zahl >= RATE_TAG;
}

export async function sendeNachricht(kanal: KanalLage, kontext: GruppenKontext, roh: string): Promise<SendeErgebnis> {
  const grund = await schreibLage(kanal, kontext);
  if (grund !== 'ok') return { ok: false, grund };
  const text = bereinigeText(roh);
  const fehler = pruefeText(text);
  if (fehler) return { ok: false, grund: fehler };
  const { daten, schluesselId } = verschluessele(text);
  // S-13 (S2/S3): Zählen und Einfügen unter einer Sperre je Person – parallele Anfragen warten aufeinander, statt alle
  // vor dem ersten Einfügen zu zählen (check-then-insert)
  return db.transaction(async (tx): Promise<SendeErgebnis> => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`igmg:chat-rate:${kontext.benutzerId}`}))`);
    if (await rateUeberschritten(tx, kontext.benutzerId)) return { ok: false, grund: 'rate' };
    const [z] = await tx
      .insert(schema.chatNachricht)
      .values({ kanalId: kanal.kanalId, absenderId: kontext.benutzerId, textVerschluesselt: daten, schluesselId })
      .returning({ id: schema.chatNachricht.id });
    return { ok: true, id: z.id };
  });
}

export async function bestaetigeRegeln(benutzerId: string): Promise<void> {
  await db.insert(schema.chatRegelnBestaetigt).values({ benutzerId, version: REGELN_VERSION }).onConflictDoNothing();
}

/** Schreibt eine Zeile ins Moderationsprotokoll (S-10) – in der Transaktion, verkettet, serialisiert über eine Sperre. */
export async function protokolliereModeration(
  tx: Transaktion,
  e: { kanalId: string | null; nachrichtId: number | null; akteurId: string | null; aktion: ModerationsAktion; grund: string },
): Promise<void> {
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext('igmg:moderationsprotokoll'))`);
  const [letzte] = await tx
    .select({ hash: schema.moderationsprotokoll.hash })
    .from(schema.moderationsprotokoll)
    .orderBy(desc(schema.moderationsprotokoll.id))
    .limit(1);
  const vorgaengerHash = letzte?.hash ?? KETTEN_ANFANG;
  const zeitpunkt = new Date();
  const hash = kettenHash(vorgaengerHash, { ...e, zeitpunkt: zeitpunkt.toISOString() });
  await tx.insert(schema.moderationsprotokoll).values({ ...e, zeitpunkt, vorgaengerHash, hash });
}

export type ModerationsFehler = 'keinRecht' | 'grundFehlt' | 'nichtGefunden';

function grundGueltig(grund: string): string | null {
  const g = bereinigeText(grund).slice(0, 300);
  return g.length >= 3 ? g : null;
}

/**
 * S-09: Nachricht entfernen (nur Gruppenleitung, mit Grund). Eigene Nachrichten entfernt die Leitung nicht selbst
 * (S2/S3, „senden und löschen“): Das übernimmt eine andere Person der Leitung oder die Rolle kinderschutz – so bleibt
 * eine grenzüberschreitende Nachricht bis zu einer Meldung erhalten (D-03).
 */
export async function entferneNachricht(kontext: GruppenKontext, nachrichtId: number, grund: string): Promise<ModerationsFehler | null> {
  const g = grundGueltig(grund);
  if (!g) return 'grundFehlt';
  const [n] = await db
    .select({ kanalId: schema.chatNachricht.kanalId, gruppeId: schema.chatKanal.gruppeId, absenderId: schema.chatNachricht.absenderId })
    .from(schema.chatNachricht)
    .innerJoin(schema.chatKanal, eq(schema.chatKanal.id, schema.chatNachricht.kanalId))
    .where(eq(schema.chatNachricht.id, nachrichtId));
  if (!n) return 'nichtGefunden';
  if (!darfInGruppe(kontext, 'chat.moderieren', n.gruppeId)) return 'keinRecht';
  if (n.absenderId === kontext.benutzerId) return 'keinRecht';
  await entferne(n.kanalId, nachrichtId, kontext.benutzerId, g);
  return null;
}

/** Entfernen ohne Text (Chiffrat wird sofort überschrieben, D-03): bleibt als Platzhalter mit Grund im Verlauf. */
async function entferne(kanalId: string, nachrichtId: number, akteurId: string, grund: string): Promise<void> {
  const leer = verschluessele('');
  await db.transaction(async (tx) => {
    await tx
      .update(schema.chatNachricht)
      .set({
        entferntAm: new Date(),
        entferntVon: akteurId,
        entferntGrund: grund,
        textVerschluesselt: leer.daten,
        schluesselId: leer.schluesselId,
      })
      .where(eq(schema.chatNachricht.id, nachrichtId));
    await protokolliereModeration(tx, { kanalId, nachrichtId, akteurId, aktion: 'entfernt', grund });
  });
}

/**
 * Rolle kinderschutz (Verwaltung, Recht `meldung.chat.bearbeiten`; die Action prüft es): entfernen und pausieren auch
 * ohne Gruppenleitung – nötig, wenn sich eine Meldung gegen eine Lehrkraft richtet (D-02).
 */
export async function entferneAlsKinderschutz(akteurId: string, nachrichtId: number, grund: string): Promise<ModerationsFehler | null> {
  const g = grundGueltig(grund);
  if (!g) return 'grundFehlt';
  const [n] = await db
    .select({ kanalId: schema.chatNachricht.kanalId })
    .from(schema.chatNachricht)
    .where(eq(schema.chatNachricht.id, nachrichtId));
  if (!n) return 'nichtGefunden';
  await entferne(n.kanalId, nachrichtId, akteurId, g);
  return null;
}

export async function pausiereAlsKinderschutz(
  akteurId: string,
  kanalId: string,
  pause: boolean,
  grund: string,
): Promise<ModerationsFehler | null> {
  const g = grundGueltig(grund);
  if (!g) return 'grundFehlt';
  const r = await db.transaction(async (tx) => {
    // Archivierte Kanäle bleiben archiviert; die Pause merkt sich, dass kinderschutz sie gesetzt hat (S2/S3)
    const z = await tx
      .update(schema.chatKanal)
      .set({ status: pause ? 'pausiert' : 'aktiv', kinderschutzPause: pause })
      .where(and(eq(schema.chatKanal.id, kanalId), ne(schema.chatKanal.status, 'archiviert')))
      .returning({ id: schema.chatKanal.id });
    if (z.length)
      await protokolliereModeration(tx, { kanalId, nachrichtId: null, akteurId, aktion: pause ? 'pausiert' : 'fortgesetzt', grund: g });
    return z.length;
  });
  return r ? null : 'nichtGefunden';
}

/**
 * S-09: Mitglied aus der Gruppe entfernen (Leitung, mit Grund); die Mitgliedschaft endet heute, der Zugang sofort.
 * Schreibabgaben der Lern-App an diese Gruppe werden von ihr gelöst (S-L2 N-2, wie `mitgliedEntfernen`): Auch nach einem
 * Wiedereintritt oder mit einer neuen Lehrkraft liest sie niemand mehr.
 */
export async function entferneMitglied(
  kontext: GruppenKontext,
  gruppeId: string,
  lernendeId: string,
  grund: string,
): Promise<ModerationsFehler | null> {
  const g = grundGueltig(grund);
  if (!g) return 'grundFehlt';
  if (!darfInGruppe(kontext, 'chat.moderieren', gruppeId)) return 'keinRecht';
  const kanaele = await kanaeleDerGruppe(gruppeId);
  const r = await db.transaction(async (tx) => {
    const z = await tx
      .update(schema.gruppenMitglied)
      .set({ bis: berlinerDatum(new Date()) })
      .where(
        and(
          eq(schema.gruppenMitglied.gruppeId, gruppeId),
          eq(schema.gruppenMitglied.lernendeId, lernendeId),
          isNull(schema.gruppenMitglied.bis),
        ),
      )
      .returning({ id: schema.gruppenMitglied.lernendeId });
    if (z.length) await loeseAbgabenVonGruppe(tx, { gruppeId, lernendeId });
    if (z.length)
      await protokolliereModeration(tx, {
        kanalId: kanaele.gruppe,
        nachrichtId: null,
        akteurId: kontext.benutzerId,
        aktion: 'mitglied_entfernt',
        grund: g,
      });
    return z.length;
  });
  return r ? null : 'nichtGefunden';
}

/** S-09: Stummschalten für eine Dauer (Minuten) oder aufheben (0). */
export async function stummschalten(
  kontext: GruppenKontext,
  kanal: KanalLage,
  benutzerId: string,
  minutenDauer: number,
  grund: string,
): Promise<ModerationsFehler | null> {
  const g = grundGueltig(grund);
  if (!g) return 'grundFehlt';
  if (!darfInGruppe(kontext, 'chat.moderieren', kanal.gruppeId)) return 'keinRecht';
  await db.transaction(async (tx) => {
    if (minutenDauer <= 0) {
      await tx
        .delete(schema.chatStumm)
        .where(and(eq(schema.chatStumm.kanalId, kanal.kanalId), eq(schema.chatStumm.benutzerId, benutzerId)));
    } else {
      const bis = new Date(Date.now() + Math.min(minutenDauer, 60 * 24 * 30) * 60_000);
      await tx
        .insert(schema.chatStumm)
        .values({ kanalId: kanal.kanalId, benutzerId, bis, von: kontext.benutzerId, grund: g })
        .onConflictDoUpdate({
          target: [schema.chatStumm.kanalId, schema.chatStumm.benutzerId],
          set: { bis, von: kontext.benutzerId, grund: g },
        });
    }
    await protokolliereModeration(tx, {
      kanalId: kanal.kanalId,
      nachrichtId: null,
      akteurId: kontext.benutzerId,
      aktion: minutenDauer <= 0 ? 'stumm_aufgehoben' : 'stumm',
      grund: g,
    });
  });
  return null;
}

/**
 * S-09: Kanal pausieren oder fortsetzen (Gruppenleitung). Eine Pause der Rolle kinderschutz hebt die Leitung nicht auf
 * und überschreibt sie nicht (D-02, S2/S3). Jedes Fortsetzen durch die Leitung erfährt kinderschutz per Mail (ohne
 * Inhalt; Versand über den Mail-Ausgang).
 */
export async function setzeKanalPause(
  kontext: GruppenKontext,
  kanal: KanalLage,
  pause: boolean,
  grund: string,
): Promise<ModerationsFehler | null> {
  const g = grundGueltig(grund);
  if (!g) return 'grundFehlt';
  if (!darfInGruppe(kontext, 'chat.moderieren', kanal.gruppeId)) return 'keinRecht';
  if (kanal.status === 'archiviert') return 'keinRecht';
  return db.transaction(async (tx): Promise<ModerationsFehler | null> => {
    // Frisch in der Transaktion: Hat kinderschutz inzwischen pausiert, bleibt die Pause
    const z = await tx
      .update(schema.chatKanal)
      .set({ status: pause ? 'pausiert' : 'aktiv' })
      .where(
        and(
          eq(schema.chatKanal.id, kanal.kanalId),
          eq(schema.chatKanal.kinderschutzPause, false),
          ne(schema.chatKanal.status, 'archiviert'),
        ),
      )
      .returning({ id: schema.chatKanal.id });
    if (!z.length) return 'keinRecht';
    await protokolliereModeration(tx, {
      kanalId: kanal.kanalId,
      nachrichtId: null,
      akteurId: kontext.benutzerId,
      aktion: pause ? 'pausiert' : 'fortgesetzt',
      grund: g,
    });
    if (!pause) {
      // Mail-Ausgang erst hier laden (P4): Er bindet next-intl ein, dessen Einstieg unter `react-server` außerhalb von Next
      // nicht lädt – sonst brechen Skripte wie scripts/beispielkonten.ts (E2E, Vorführung), die den Chat-Dienst nutzen.
      const { planeHinweis } = await import('@/lib/mail/ausgang');
      await planeHinweis({ an: 'recht:meldung.chat.bearbeiten', art: 'kanal_fortgesetzt', pfad: '/verwaltung/kinderschutz' }, tx);
    }
    return null;
  });
}

/** S-07/S-08: Nachricht melden. Kontext (±10) wird verschlüsselt gesichert; Benachrichtigung ohne Inhalt. */
export async function meldeNachricht(
  kontext: GruppenKontext,
  nachrichtId: number,
  grund: (typeof schema.chatMeldungGrundEnum.enumValues)[number],
  freitext: string | null,
): Promise<{ ok: true; meldungId: string; gruppeId: string; absenderId: string | null } | { ok: false; grund: ModerationsFehler }> {
  const [n] = await db
    .select({
      kanalId: schema.chatNachricht.kanalId,
      gruppeId: schema.chatKanal.gruppeId,
      art: schema.chatKanal.art,
      absenderId: schema.chatNachricht.absenderId,
    })
    .from(schema.chatNachricht)
    .innerJoin(schema.chatKanal, eq(schema.chatKanal.id, schema.chatNachricht.kanalId))
    .where(eq(schema.chatNachricht.id, nachrichtId));
  if (!n) return { ok: false, grund: 'nichtGefunden' };
  if (!darfInGruppe(kontext, 'chat.melden', n.gruppeId) || !darfInGruppe(kontext, leseAktion(n.art), n.gruppeId))
    return { ok: false, grund: 'keinRecht' };
  const umgebung = await db
    .select({
      id: schema.chatNachricht.id,
      absenderId: schema.chatNachricht.absenderId,
      text: schema.chatNachricht.textVerschluesselt,
      schluesselId: schema.chatNachricht.schluesselId,
      zeit: schema.chatNachricht.erstelltAm,
    })
    .from(schema.chatNachricht)
    .where(
      and(
        eq(schema.chatNachricht.kanalId, n.kanalId),
        gte(schema.chatNachricht.id, nachrichtId - 1000),
        lte(schema.chatNachricht.id, nachrichtId + 1000),
      ),
    )
    .orderBy(asc(schema.chatNachricht.id));
  const pos = umgebung.findIndex((z) => z.id === nachrichtId);
  const ausschnitt = umgebung.slice(Math.max(0, pos - MELDUNG_KONTEXT), pos + MELDUNG_KONTEXT + 1).map((z) => ({
    id: z.id,
    absenderId: z.absenderId,
    text: entschluessele<string>(z.text, z.schluesselId),
    zeit: z.zeit.toISOString(),
    gemeldet: z.id === nachrichtId,
  }));
  const k = verschluessele(ausschnitt);
  const f = freitext ? verschluessele(bereinigeText(freitext).slice(0, 1000)) : null;
  // D-02 (S2/S3): Gemeldete Person und ob sie zur Leitung gehört, bleiben an der Meldung – auch wenn die Nachricht später
  // gelöscht wird. Meldungen gegen die Leitung (oder über Unbekannte) sieht nur die Rolle kinderschutz.
  const gegenLeitung = n.absenderId
    ? (
        await db
          .select({ id: schema.gruppenLeitung.benutzerId })
          .from(schema.gruppenLeitung)
          .where(and(eq(schema.gruppenLeitung.gruppeId, n.gruppeId), eq(schema.gruppenLeitung.benutzerId, n.absenderId)))
      ).length > 0
    : false;
  const [m] = await db
    .insert(schema.chatMeldung)
    .values({
      kanalId: n.kanalId,
      nachrichtId,
      gemeldetePerson: n.absenderId,
      gegenLeitung,
      gemeldetVon: kontext.benutzerId,
      grund,
      freitextVerschluesselt: f?.daten ?? null,
      kontextVerschluesselt: k.daten,
      schluesselId: k.schluesselId,
    })
    .returning({ id: schema.chatMeldung.id });
  return { ok: true, meldungId: m.id, gruppeId: n.gruppeId, absenderId: n.absenderId };
}

/** Empfänger einer Meldung aus der Gruppenleitung (Mail ohne Inhalt, S-08) – nie die gemeldete Person selbst (D-02). */
export async function leitungsAdressen(gruppeId: string, ausser: string | null = null): Promise<string[]> {
  const zeilen = await db
    .select({ email: schema.user.email, id: schema.user.id })
    .from(schema.gruppenLeitung)
    .innerJoin(schema.user, eq(schema.user.id, schema.gruppenLeitung.benutzerId))
    .where(and(eq(schema.gruppenLeitung.gruppeId, gruppeId), isNull(schema.user.gesperrtAm)));
  return zeilen
    .filter((z) => z.id !== ausser)
    .map((z) => z.email)
    .filter((e) => !e.endsWith('.invalid'));
}

/** S-11: Kontext einer Meldung lesen (Rolle kinderschutz bzw. Gruppenleitung) – jede Einsicht steht im Protokoll. */
export async function meldungsKontext(
  meldungId: string,
  akteurId: string,
): Promise<{
  grund: string;
  freitext: string | null;
  kontext: { id: number; name: string; text: string; zeit: string; gemeldet: boolean }[];
} | null> {
  const [m] = await db.select().from(schema.chatMeldung).where(eq(schema.chatMeldung.id, meldungId));
  if (!m) return null;
  const roh = entschluessele<{ id: number; absenderId: string | null; text: string; zeit: string; gemeldet: boolean }[]>(
    m.kontextVerschluesselt,
    m.schluesselId,
  );
  const ids = [...new Set(roh.map((z) => z.absenderId).filter((x): x is string => Boolean(x)))];
  const namen = new Map(
    ids.length
      ? (
          await db
            .select({ id: schema.user.id, name: schema.user.name, anzeigename: schema.kontoProfil.anzeigename })
            .from(schema.user)
            .leftJoin(schema.kontoProfil, eq(schema.kontoProfil.benutzerId, schema.user.id))
            .where(inArray(schema.user.id, ids))
        ).map((z) => [z.id, chatName(z.anzeigename ?? z.name)])
      : [],
  );
  await db.transaction((tx) =>
    protokolliereModeration(tx, {
      kanalId: m.kanalId,
      nachrichtId: m.nachrichtId,
      akteurId,
      aktion: 'kontext_eingesehen',
      grund: `Meldung ${m.id}`,
    }),
  );
  return {
    grund: m.grund,
    freitext: m.freitextVerschluesselt ? entschluessele<string>(m.freitextVerschluesselt, m.schluesselId) : null,
    kontext: roh.map((z) => ({
      id: z.id,
      name: z.absenderId ? (namen.get(z.absenderId) ?? '') : '',
      text: z.text,
      zeit: z.zeit,
      gemeldet: z.gemeldet,
    })),
  };
}

/** Meldung bearbeiten: Status und Frist (1 Jahr nach Abschluss, S-12). */
export async function bearbeiteMeldung(
  meldungId: string,
  akteurId: string,
  status: 'in_bearbeitung' | 'erledigt',
  grund: string,
): Promise<ModerationsFehler | null> {
  const g = grundGueltig(grund);
  if (!g) return 'grundFehlt';
  const [m] = await db
    .select({ kanalId: schema.chatMeldung.kanalId, nachrichtId: schema.chatMeldung.nachrichtId })
    .from(schema.chatMeldung)
    .where(eq(schema.chatMeldung.id, meldungId));
  if (!m) return 'nichtGefunden';
  await db.transaction(async (tx) => {
    await tx
      .update(schema.chatMeldung)
      .set({
        status,
        bearbeitetVon: akteurId,
        bearbeitetAm: new Date(),
        loeschenAb: status === 'erledigt' ? sql`now() + interval '365 days'` : null,
      })
      .where(eq(schema.chatMeldung.id, meldungId));
    await protokolliereModeration(tx, {
      kanalId: m.kanalId,
      nachrichtId: m.nachrichtId,
      akteurId,
      aktion: 'meldung_bearbeitet',
      grund: `${status}: ${g}`,
    });
  });
  return null;
}

/** S-17: Notfall-Pause aller Chats an/aus (Rolle kinderschutz/Administration, Recht chat.notfallpause). */
export async function setzeNotfallpause(akteurId: string, an: boolean, grund: string): Promise<ModerationsFehler | null> {
  const g = grundGueltig(grund);
  if (!g) return 'grundFehlt';
  await db.transaction(async (tx) => {
    await tx
      .insert(schema.einstellung)
      .values({ schluessel: 'kinderschutz', wert: { notfallpause: an } })
      .onConflictDoUpdate({ target: schema.einstellung.schluessel, set: { wert: { notfallpause: an } } });
    await protokolliereModeration(tx, {
      kanalId: null,
      nachrichtId: null,
      akteurId,
      aktion: an ? 'notfallpause' : 'notfallpause_aufgehoben',
      grund: g,
    });
  });
  return null;
}

/**
 * S-12 Löschlauf: Nachrichten nach 90 Tagen bzw. 30 Tage nach Gruppenende; erledigte Meldungen nach Frist.
 * Das Protokoll bleibt (nur der Löschlauf selbst wird vermerkt).
 */
export async function chatLoeschlauf(): Promise<{ nachrichten: number; meldungen: number }> {
  return db.transaction(async (tx) => {
    const alt = await tx
      .delete(schema.chatNachricht)
      .where(
        sql`${schema.chatNachricht.erstelltAm} < now() - interval '90 days'
          or ${schema.chatNachricht.kanalId} in (
            select k.id from chat_kanal k join gruppe g on g.id = k.gruppe_id
            where g.ende is not null and g.ende < (now() - interval '30 days')::date)`,
      )
      .returning({ id: schema.chatNachricht.id });
    const meldungen = await tx
      .delete(schema.chatMeldung)
      .where(and(lt(schema.chatMeldung.loeschenAb, sql`now()`), eq(schema.chatMeldung.status, 'erledigt')))
      .returning({ id: schema.chatMeldung.id });
    if (alt.length || meldungen.length)
      await protokolliereModeration(tx, {
        kanalId: null,
        nachrichtId: null,
        akteurId: null,
        aktion: 'loeschlauf',
        grund: `Nachrichten ${alt.length}, Meldungen ${meldungen.length}`,
      });
    return { nachrichten: alt.length, meldungen: meldungen.length };
  });
}
