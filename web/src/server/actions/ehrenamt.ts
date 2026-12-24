'use server';

import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { after } from 'next/server';
import { protokolliere } from '@/lib/audit';
import { inhaltGeaendert } from '@/lib/cache/aktualisieren';
import { TAG } from '@/lib/cache/tags';
import { db, schema } from '@/lib/db';
import { aendereDienst, loescheEntwuerfe, setzeAusfallVon, trageAusDienst, type Umfang } from '@/lib/ehrenamt/dienst';
import { baueReihe } from '@/lib/ehrenamt/reihe';
import { funktionAn } from '@/lib/funktionen';
import { datumLang } from '@/lib/i18n/format';
import { versendeOffeneMails } from '@/lib/mail/ausgang';
import { type Angemeldet, KeinRecht, verlangeRecht } from '@/lib/rechte/pruefe';
import { DIENST_FELDER, dienstDaten, type DienstEingabe, dienstSchema } from '@/lib/validierung/ehrenamt';
import { vorfuehrung } from '@/lib/vorfuehrung/modus';

/**
 * Verwaltung „Ehrenamt“ (Dienstwand). Recht `ehrenamt.bearbeiten` (Redaktion, Administration). Reihenfolge je Action: Recht (Sitzung,
 * zweiter Faktor, Rolle) → Schalter `ehrenamt` → Eingabe prüfen → Speichern mit Sperre und Audit in einer Transaktion → Seiten
 * auffrischen. Zugesagt wird in „Mein Bereich“, nie hier; die Verwaltung trägt nur aus, wenn jemand angerufen hat.
 */
export type DienstZustand = {
  fehler?: string;
  /** Tag, an dem eine Reihe scheitert, schon ausgeschrieben */
  fehlerTag?: string;
  feldFehler?: Record<string, string>;
  werte?: Record<string, string>;
  gespeichert?: number;
  /** so viele Menschen bekommen Bescheid; in der Vorführung geht keine Mail hinaus */
  bescheid?: { personen: number; vorfuehrung: boolean };
};

const d = schema.dienst;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function verlange(): Promise<Angemeldet> {
  const a = await verlangeRecht('ehrenamt.bearbeiten');
  if (!(await funktionAn('ehrenamt'))) throw new KeinRecht();
  return a;
}
const verlangeOderNull = () => verlange().catch(() => null);

const roh = (fd: FormData): Record<string, string> => Object.fromEntries(DIENST_FELDER.map((f) => [f, String(fd.get(f) ?? '')]));
/** Leere Auswahl heißt Vorgabe: Beim Bearbeiten fehlen Wiederholung und Umfang im Formular */
const ohneLeere = (w: Record<string, string>) =>
  Object.fromEntries(Object.entries(w).filter(([k, x]) => x !== '' || !['abstand', 'sichtbar', 'umfang'].includes(k)));

async function pruefe(
  werte: Record<string, string>,
): Promise<{ ok: true; daten: DienstEingabe; terminFuerAlle: boolean } | { ok: false; feldFehler: Record<string, string> }> {
  const p = dienstSchema.safeParse(ohneLeere(werte));
  if (!p.success) {
    const feldFehler: Record<string, string> = {};
    for (const f of p.error.issues)
      feldFehler[String(f.path[0] ?? 'titelDe')] ??= /^[a-zA-Z]{1,29}$/.test(f.message) ? f.message : 'ungueltig';
    return { ok: false, feldFehler };
  }
  // Ein Termin, der sich wiederholt, gehört zu jedem Dienst einer Reihe; ein einzelner nur zu dem Dienst an seinem Tag
  let terminFuerAlle = false;
  if (p.data.veranstaltungId) {
    const [termin] = await db
      .select({ wiederholung: schema.veranstaltung.wiederholung })
      .from(schema.veranstaltung)
      .where(eq(schema.veranstaltung.id, p.data.veranstaltungId));
    if (!termin) return { ok: false, feldFehler: { veranstaltungId: 'ungueltig' } };
    terminFuerAlle = termin.wiederholung !== null;
  }
  return { ok: true, daten: p.data, terminFuerAlle };
}

const umfangAus = (fd: FormData): Umfang => (fd.get('umfang') === 'folgende' ? 'folgende' : 'einer');
const versende = () => after(() => versendeOffeneMails().catch(() => undefined));

/** Neuer Dienst; mit Wiederholung entsteht je Tag ein eigener, alle mit derselben Kennung */
export async function legeDienstAn(_vorher: DienstZustand, fd: FormData): Promise<DienstZustand> {
  const a = await verlangeOderNull();
  if (!a) return { fehler: 'keinRecht' };
  const werte = roh(fd);
  const p = await pruefe(werte);
  if (!p.ok) return { fehler: 'pruefen', feldFehler: p.feldFehler, werte };
  const reihe = baueReihe(p.daten);
  if (reihe[0].beginn <= new Date()) return { fehler: 'pruefen', feldFehler: { datum: 'vorbei' }, werte };
  const daten = dienstDaten(p.daten);
  const serie = reihe.length > 1 ? randomUUID() : null;
  const ersteId = await db.transaction(async (tx) => {
    const neu = await tx
      .insert(d)
      .values(
        reihe.map((tag, i) => ({
          ...daten,
          serie,
          beginn: tag.beginn,
          ende: tag.ende,
          ohneKonto: i ? 0 : daten.ohneKonto,
          veranstaltungId: i && !p.terminFuerAlle ? null : daten.veranstaltungId,
        })),
      )
      .returning({ id: d.id, beginn: d.beginn });
    const erster = neu.reduce((x, y) => (y.beginn < x.beginn ? y : x));
    await protokolliere(
      { benutzerId: a.benutzerId, aktion: 'inhalt.angelegt', zielTyp: 'dienst', zielId: erster.id, details: { anzahl: neu.length } },
      tx,
    );
    return erster.id;
  });
  inhaltGeaendert(TAG.dienste);
  redirect(`/verwaltung/ehrenamt?angelegt=${reihe.length}&neu=${ersteId}`);
}

/** Einen Dienst ändern, auf Wunsch samt allen folgenden seiner Reihe */
export async function speichereDienst(_vorher: DienstZustand, fd: FormData): Promise<DienstZustand> {
  const a = await verlangeOderNull();
  if (!a) return { fehler: 'keinRecht' };
  const id = String(fd.get('id') ?? '');
  const werte = roh(fd);
  if (!UUID.test(id)) return { fehler: 'nichtGefunden', werte };
  const p = await pruefe(werte);
  if (!p.ok) return { fehler: 'pruefen', feldFehler: p.feldFehler, werte };
  const { datum, von, bis, umfang } = p.daten;
  const ergebnis = await db.transaction(async (tx) => {
    const e = await aendereDienst(tx, id, umfang, {
      ...dienstDaten(p.daten),
      datum,
      von,
      bis,
      terminFuerAlle: p.terminFuerAlle,
    });
    if (e.ok)
      await protokolliere(
        { benutzerId: a.benutzerId, aktion: 'inhalt.geaendert', zielTyp: 'dienst', zielId: id, details: { anzahl: e.ids.length } },
        tx,
      );
    return e;
  });
  if (!ergebnis.ok) {
    if (ergebnis.fehler === 'nichtGefunden') return { fehler: 'nichtGefunden', werte };
    const feld = { vorbei: 'datum', tagNurEinzeln: 'datum', wenigerAlsZugesagt: 'plaetze', entwurfMitZusagen: 'sichtbar' }[ergebnis.fehler];
    const fehlerTag = ergebnis.datum ? datumLang(new Date(`${ergebnis.datum}T12:00:00Z`), 'de') : undefined;
    return { fehler: 'pruefen', feldFehler: { [feld]: ergebnis.fehler }, fehlerTag, werte };
  }
  inhaltGeaendert(TAG.dienste);
  if (ergebnis.betroffen) versende();
  refresh();
  return {
    gespeichert: Date.now(),
    // „Alle folgenden“ gilt für dieses eine Speichern; das nächste meint wieder nur diesen Dienst
    werte: { ...werte, umfang: 'einer' },
    ...(ergebnis.betroffen ? { bescheid: { personen: ergebnis.betroffen, vorfuehrung: vorfuehrung() } } : {}),
  };
}

/** Dienst fällt aus oder findet doch statt; wer zugesagt hat, bekommt Bescheid */
export async function setzeAusfall(fd: FormData): Promise<void> {
  const a = await verlange();
  const id = String(fd.get('id') ?? '');
  if (!UUID.test(id)) return;
  const aus = fd.get('stand') === 'aus';
  const { ids, betroffen } = await db.transaction(async (tx) => {
    const r = await setzeAusfallVon(tx, id, umfangAus(fd), aus);
    if (r.ids.length)
      await protokolliere(
        {
          benutzerId: a.benutzerId,
          aktion: 'inhalt.geaendert',
          zielTyp: 'dienst',
          zielId: id,
          details: { faelltAus: aus, anzahl: r.ids.length },
        },
        tx,
      );
    return r;
  });
  if (!ids.length) return refresh();
  inhaltGeaendert(TAG.dienste);
  if (betroffen) versende();
  redirect(`/verwaltung/ehrenamt/${id}?bescheid=${betroffen}`);
}

/** Jemanden austragen, der angerufen hat */
export async function trageAus(fd: FormData): Promise<void> {
  const a = await verlange();
  const id = String(fd.get('id') ?? '');
  const benutzerId = String(fd.get('benutzerId') ?? '');
  if (!UUID.test(id) || !benutzerId) return;
  await db.transaction(async (tx) => {
    if (await trageAusDienst(tx, id, benutzerId))
      await protokolliere({ benutzerId: a.benutzerId, aktion: 'ehrenamt.ausgetragen', zielTyp: 'dienst', zielId: id }, tx);
  });
  inhaltGeaendert(TAG.dienste);
  refresh();
}

/** Entwürfe ohne Zusagen löschen */
export async function loescheDienst(fd: FormData): Promise<void> {
  const a = await verlange();
  const id = String(fd.get('id') ?? '');
  if (!UUID.test(id)) return;
  const weg = await db.transaction(async (tx) => {
    const ids = await loescheEntwuerfe(tx, id, umfangAus(fd));
    if (ids.length)
      await protokolliere(
        { benutzerId: a.benutzerId, aktion: 'inhalt.geloescht', zielTyp: 'dienst', zielId: id, details: { anzahl: ids.length } },
        tx,
      );
    return ids;
  });
  if (!weg.length) return refresh();
  inhaltGeaendert(TAG.dienste);
  redirect(`/verwaltung/ehrenamt?geloescht=${weg.length}`);
}
