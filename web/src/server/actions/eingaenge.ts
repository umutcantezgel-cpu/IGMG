'use server';

import { and, eq, isNull } from 'drizzle-orm';
import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { protokolliere } from '@/lib/audit';
import { inhaltGeaendert } from '@/lib/cache/aktualisieren';
import { TAG } from '@/lib/cache/tags';
import { db, schema } from '@/lib/db';
import { ABGESCHLOSSEN, bearbeitungsRecht, EINGANG_STATUS } from '@/lib/eingaenge/arten';
import { hoechstfristOffen, ladeLoeschfristen, loeschenNachAbschluss } from '@/lib/eingaenge/fristen';
import { entschluessele, verschluessele } from '@/lib/krypto';
import { darf, KeinRecht, verlangeRecht, type Angemeldet } from '@/lib/rechte/pruefe';
import { ladeEingangKopf, type EingangZeile } from '@/server/queries/verwaltung/eingaenge';

/**
 * Verwaltung „Eingänge“ (C08, V08, ADR 0005, G-07). Reihenfolge je Action: Sitzung mit 2FA und Verwaltungszugang →
 * Eingang sichtbar (Art und Organisation) → Bearbeitungsrecht der Art → Speichern mit Audit (ohne Personendaten).
 * Echte Löschung ohne Papierkorb (K-05): Eingang, Einwilligungen, Notizen und Mail-Ausgang.
 */
const e = schema.eingang;

async function mitEingang(id: unknown): Promise<{ a: Angemeldet; kopf: EingangZeile }> {
  const a = await verlangeRecht('verwaltung.betreten');
  const kopf = await ladeEingangKopf(String(id ?? ''), a);
  if (!kopf) throw new KeinRecht();
  if (!darf(a.rollen, bearbeitungsRecht(kopf.art), { organisation: kopf.organisation })) throw new KeinRecht();
  return { a, kopf };
}

/**
 * Gesundheitsangabe einer Voranmeldung auf Knopfdruck (Art. 9 DSGVO): Sie steht hinter dem Gitter (`Kafes.tsx`), nicht im Dokument.
 * Leserecht der Art wie die Seite; jeder Abruf steht als `eingang.gelesen` mit dem Feld im Audit-Log (ohne die Angabe).
 */
export async function zeigeEingangGesundheit(id: string): Promise<string | null> {
  const a = await verlangeRecht('verwaltung.betreten');
  const kopf = await ladeEingangKopf(String(id ?? ''), a);
  if (kopf?.art !== 'voranmeldung') return null;
  const [roh] = await db.select({ daten: e.datenVerschluesselt, schluesselId: e.schluesselId }).from(e).where(eq(e.id, kopf.id));
  const gesundheit = roh ? entschluessele<Record<string, unknown>>(roh.daten, roh.schluesselId).gesundheit : null;
  if (typeof gesundheit !== 'string' || !gesundheit.trim()) return null;
  await protokolliere({
    benutzerId: a.benutzerId,
    aktion: 'eingang.gelesen',
    zielTyp: 'eingang',
    zielId: kopf.id,
    details: { art: kopf.art, feld: 'gesundheit' },
  });
  return gesundheit.trim();
}

/** Stand vor der letzten Änderung, versiegelt: Nur der Server kann ihn lesen, der Browser reicht ihn für „Rückgängig“ zurück. */
const markeSchema = z.object({
  zweck: z.literal('eingang-status'),
  id: z.uuid(),
  benutzerId: z.string(),
  nach: z.enum(EINGANG_STATUS),
  gesetztAm: z.coerce.date().nullable(),
  alt: z.object({ status: z.enum(EINGANG_STATUS), erledigtAm: z.coerce.date().nullable(), loeschenAb: z.coerce.date().nullable() }),
});
type Marke = z.infer<typeof markeSchema>;

function versiegele(marke: Marke): string {
  const p = verschluessele(marke);
  return `${p.schluesselId}.${p.daten.toString('base64url')}`;
}
function entsiegele(roh: FormDataEntryValue): Marke | null {
  const [schluesselId, daten] = String(roh).split('.');
  try {
    return markeSchema.safeParse(entschluessele(Buffer.from(daten ?? '', 'base64url'), Number(schluesselId))).data ?? null;
  } catch {
    return null;
  }
}

/**
 * Status ändern. Abschluss (erledigt/abgelehnt) startet die Löschfrist, Wiederöffnen setzt die Höchstfrist (außer der Terminfrist).
 * Antwort: eine versiegelte Marke mit dem Stand davor. Kommt sie als `marke` zurück („Rückgängig“), gilt genau dieser Stand samt
 * seiner Frist wieder – mit denselben Rechten und demselben Eintrag im Protokoll, und nur, solange seitdem niemand etwas geändert hat.
 */
export async function setzeStatus(fd: FormData): Promise<string | null> {
  // Recht zuerst (Tor B/C N3), dann die übrigen Eingaben
  const { a, kopf } = await mitEingang(fd.get('id'));
  const roh = fd.get('marke');
  const marke = roh ? entsiegele(roh) : null;
  if (roh && (marke?.id !== kopf.id || marke.benutzerId !== a.benutzerId)) throw new KeinRecht();
  const p = z.object({ status: z.enum(EINGANG_STATUS) }).safeParse({ status: marke ? marke.alt.status : fd.get('status') });
  if (!p.success) throw new KeinRecht();
  if (kopf.status === p.data.status) return null;
  const jetzt = new Date();
  const abschluss = ABGESCHLOSSEN.has(p.data.status);
  const fristen = abschluss && !marke ? await ladeLoeschfristen() : null;
  let bezugId: string | null = null;
  let neueMarke: string | null = null;
  const geaendert = await db.transaction(async (tx) => {
    const [alt] = await tx
      .select({ status: e.status, erledigtAm: e.erledigtAm, loeschenAb: e.loeschenAb, bezugId: e.bezugId })
      .from(e)
      .where(eq(e.id, kopf.id));
    bezugId = alt?.bezugId ?? null;
    const stand = marke
      ? { erledigtAm: marke.alt.erledigtAm, loeschenAb: marke.alt.loeschenAb }
      : {
          erledigtAm: abschluss ? jetzt : null,
          // Anmeldungen behalten die Frist nach dem Termin; sonst Frist ab Abschluss bzw. Höchstfrist ab Wiederöffnen (B4)
          loeschenAb: abschluss
            ? loeschenNachAbschluss(kopf.art, jetzt, fristen!, alt?.loeschenAb ?? null)
            : kopf.art === 'veranstaltungsanmeldung' && alt?.loeschenAb
              ? alt.loeschenAb
              : hoechstfristOffen(jetzt),
        };
    const zeilen = await tx
      .update(e)
      .set({ status: p.data.status, ...stand, bearbeitetVon: a.benutzerId })
      .where(
        and(
          eq(e.id, kopf.id),
          ...(marke ? [eq(e.status, marke.nach), marke.gesetztAm ? eq(e.erledigtAm, marke.gesetztAm) : isNull(e.erledigtAm)] : []),
        ),
      )
      .returning({ id: e.id });
    if (!zeilen.length) return false;
    await protokolliere(
      {
        benutzerId: a.benutzerId,
        aktion: 'eingang.status',
        zielTyp: 'eingang',
        zielId: kopf.id,
        details: { art: kopf.art, von: kopf.status, nach: p.data.status },
      },
      tx,
    );
    if (!marke && alt)
      neueMarke = versiegele({
        zweck: 'eingang-status',
        id: kopf.id,
        benutzerId: a.benutzerId,
        nach: p.data.status,
        gesetztAm: stand.erledigtAm,
        alt: { status: alt.status, erledigtAm: alt.erledigtAm, loeschenAb: alt.loeschenAb },
      });
    return true;
  });
  // Abgelehnte Anmeldungen zählen nicht als belegte Plätze – Platzzahl öffentlich sofort aktualisieren
  if (geaendert && kopf.art === 'veranstaltungsanmeldung' && bezugId) inhaltGeaendert(TAG.anmeldungenVon(bezugId));
  refresh();
  return neueMarke;
}

const notizSchema = z.object({ text: z.string().trim().min(1).max(2000) });

/** Interne Notiz (verschlüsselt, nur in der Verwaltung sichtbar). */
export async function notizHinzufuegen(fd: FormData): Promise<void> {
  const { a, kopf } = await mitEingang(fd.get('id'));
  const p = notizSchema.safeParse({ text: fd.get('text') });
  if (!p.success) throw new KeinRecht();
  const paket = verschluessele(p.data.text);
  await db.transaction(async (tx) => {
    await tx
      .insert(schema.eingangNotiz)
      .values({ eingangId: kopf.id, textVerschluesselt: paket.daten, schluesselId: paket.schluesselId, autorId: a.benutzerId });
    await protokolliere(
      { benutzerId: a.benutzerId, aktion: 'eingang.notiz', zielTyp: 'eingang', zielId: kopf.id, details: { art: kopf.art } },
      tx,
    );
  });
  refresh();
}

/** Endgültig löschen (K-05, G-07): Eingang samt Einwilligungen, Notizen (Kaskade) und Mail-Ausgang. */
export async function endgueltigLoeschen(fd: FormData): Promise<void> {
  const { a, kopf } = await mitEingang(fd.get('id'));
  const [roh] = await db.select({ bezugId: e.bezugId }).from(e).where(eq(e.id, kopf.id));
  await db.transaction(async (tx) => {
    await tx.delete(schema.mailAusgang).where(eq(schema.mailAusgang.bezugEingangId, kopf.id));
    await tx.delete(e).where(eq(e.id, kopf.id));
    await protokolliere(
      { benutzerId: a.benutzerId, aktion: 'eingang.geloescht', zielTyp: 'eingang', zielId: kopf.id, details: { art: kopf.art } },
      tx,
    );
  });
  // Platzzählung der Veranstaltung sofort aktualisieren
  if (kopf.art === 'veranstaltungsanmeldung' && roh?.bezugId) inhaltGeaendert(TAG.anmeldungenVon(roh.bezugId));
  redirect('/verwaltung/eingaenge?geloescht=1');
}
