'use server';

import { and, desc, eq, isNull, type SQL } from 'drizzle-orm';
import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { protokolliere } from '@/lib/audit';
import { inhaltGeaendert } from '@/lib/cache/aktualisieren';
import { TAG } from '@/lib/cache/tags';
import { db, schema, type Transaktion } from '@/lib/db';
import { darf, verlangeRecht, type Angemeldet } from '@/lib/rechte/pruefe';
import { kiHerkunftVerboten, vierAugenErfuellt } from '@/lib/religioes/freigabe';
import { standGesehen } from '@/lib/religioes/pruefstand';
import { gueltigeBloecke, religioeseVerweise } from '@/lib/validierung/bloecke';
import { FREIGABE_TYPEN, istLernappFreigabeTyp, type ReligioeserTyp } from '@/server/queries/verwaltung/freigaben';

/**
 * Freigaben entscheiden (ADR 0030, ADR 0032, MUSTER 5). Religiöse Prüfung nur mit `religioes.freigeben` (Rolle
 * `religioese_pruefung`; Administration darf alles außer Chat-Inhalten). Redaktionelle Prüfung einer Seite mit
 * `seite.veroeffentlichen` für deren Organisation. „Freigeben“ einer Seite veröffentlicht sie (der Antrag lautete
 * „bitte prüfen und veröffentlichen“); „Zurückweisen“ braucht einen Kommentar und lässt den Inhalt im Entwurf.
 * Jeder Schritt steht im Verlauf (`freigabe`) und im Audit (ohne Inhalte). Freigeben gilt nur dem Stand, den die prüfende
 * Person vor sich hatte (Feld `stand`, `religioes/pruefstand.ts`); sonst „veraltet“ und die Seite zeigt den neuen Stand.
 *
 * KI-Regel 2 (ADR 0040 Nr. 3, L6-02): Wortbedeutungen, Tajwid-Texte und Hadith-Übersetzungen, deren Herkunft auf eine KI zeigt
 * (Verfasser `ki:…`, Quelle oder Übersetzer), gibt niemand frei. Bausteine der Lern-App (`lernapp_*`) brauchen zwei
 * Freigaben mit Beleg-Haken und werden nur in `/verwaltung/lernapp/religioes` entschieden (`religioesPruefen`).
 */
export type FreigabeZustand = {
  fehler?: string;
  feldFehler?: Record<string, string>;
  erledigt?: number;
  entscheidung?: 'freigeben' | 'zurueckweisen';
};

const eingabe = z
  .object({
    inhaltTyp: z.enum(FREIGABE_TYPEN, 'ungueltig'),
    inhaltId: z.string().trim().min(1, 'ungueltig').max(200, 'ungueltig'),
    entscheidung: z.enum(['freigeben', 'zurueckweisen'], 'ungueltig'),
    kommentar: z.string().trim().max(1000, 'zuLang').default(''),
  })
  .superRefine((e, ctx) => {
    if (e.entscheidung === 'zurueckweisen' && !e.kommentar)
      ctx.addIssue({ code: 'custom', path: ['kommentar'], message: 'kommentarPflicht' });
  });

const CACHE: Record<ReligioeserTyp, string> = {
  quran_wortbedeutung: TAG.quran,
  quran_wortbedeutung_ort: TAG.quran,
  tajwid_regel: TAG.tajwid,
  hadith_uebersetzung: TAG.hadith,
  elifbe_lektion: TAG.elifbe,
  besonderer_tag: TAG.kalender,
  wissen_thema: TAG.wissen,
};

/** Tabellen religiöser Inhalte mit eigener Freigabespalte (`freigabeSpalten`: freigabe, verfasstVon, geprüft …). */
type FreigabeTabelle =
  | typeof schema.quranWortbedeutung
  | typeof schema.quranWortbedeutungOrt
  | typeof schema.tajwidRegel
  | typeof schema.hadithUebersetzung
  | typeof schema.elifbeLektion
  | typeof schema.besondererTag
  | typeof schema.wissenThema;

/** Zeile eines religiösen Inhalts aus Typ und Kennung (uuid bzw. `a|b|c`); null bei ungültiger Kennung. */
function zielZeile(typ: ReligioeserTyp, id: string): { t: FreigabeTabelle; wo: SQL } | null {
  const uuid = z.uuid().safeParse(id).success;
  const teile = id.split('|');
  switch (typ) {
    case 'quran_wortbedeutung':
      return uuid ? { t: schema.quranWortbedeutung, wo: eq(schema.quranWortbedeutung.id, id) } : null;
    case 'quran_wortbedeutung_ort': {
      const [sure, vers, pos, sprache] = teile;
      const zahlen = [sure, vers, pos].map(Number);
      if (teile.length !== 4 || !zahlen.every(Number.isInteger) || !sprache) return null;
      const t = schema.quranWortbedeutungOrt;
      return { t, wo: and(eq(t.sure, zahlen[0]), eq(t.vers, zahlen[1]), eq(t.pos, zahlen[2]), eq(t.sprache, sprache))! };
    }
    case 'tajwid_regel':
      return { t: schema.tajwidRegel, wo: eq(schema.tajwidRegel.schluessel, id) };
    case 'hadith_uebersetzung': {
      const [sammlung, nummer, sprache] = teile;
      if (teile.length !== 3) return null;
      const t = schema.hadithUebersetzung;
      return { t, wo: and(eq(t.sammlungId, sammlung), eq(t.nummer, nummer), eq(t.sprache, sprache))! };
    }
    case 'elifbe_lektion':
      return uuid ? { t: schema.elifbeLektion, wo: eq(schema.elifbeLektion.id, id) } : null;
    case 'besonderer_tag':
      return uuid ? { t: schema.besondererTag, wo: eq(schema.besondererTag.id, id) } : null;
    case 'wissen_thema':
      // Im Papierkorb nicht entscheidbar (steht auch nicht in der Warteschlange) – erst nach dem Wiederherstellen
      return uuid ? { t: schema.wissenThema, wo: and(eq(schema.wissenThema.id, id), isNull(schema.wissenThema.imPapierkorbSeit))! } : null;
  }
}

/**
 * Status in der Tabelle des religiösen Inhalts setzen – nur, solange er „zur_pruefung“ steht. Freigeben nur im
 * Vier-Augen-Prinzip (ADR 0030, MN-24; S2/S3): Wer den Inhalt zuletzt verfasst oder geändert hat, gibt ihn nicht selbst
 * frei – dieselbe Regel wie in „Koran & Hadith“ (`statusSetzen`) und der Anzeige (`folienFreigabe`). Die Zeile bleibt bis zum
 * Ende der Transaktion gesperrt: Zwischen Prüfung und Freigabe ändert sie niemand.
 */
async function setzeReligioesenStatus(
  tx: Transaktion,
  typ: ReligioeserTyp,
  id: string,
  neu: 'geprueft' | 'entwurf',
  benutzerId: string,
  gesehen: unknown,
): Promise<'ok' | 'nichtGefunden' | 'vierAugen' | 'kiHerkunft' | 'veraltet'> {
  const ziel = zielZeile(typ, id);
  if (!ziel) return 'nichtGefunden';
  // Alle Tabellen tragen dieselben Freigabespalten; die geprüften Felder liest `pruefstand.ts` nach der Art
  const t = ziel.t as typeof schema.quranWortbedeutung;
  const offen = and(ziel.wo, eq(t.freigabe, 'zur_pruefung'));
  const [zeile] = await tx.select().from(t).where(offen).limit(1).for('update');
  if (!zeile) return 'nichtGefunden';
  if (neu === 'geprueft') {
    if (!vierAugenErfuellt(zeile.verfasstVon, benutzerId)) return 'vierAugen';
    if (kiHerkunftVerboten(typ, [zeile.verfasstVon, ...(await herkunft(tx, typ, id))])) return 'kiHerkunft';
    if (!standGesehen(typ, zeile, gesehen)) return 'veraltet';
  }
  await tx
    .update(t)
    .set(neu === 'geprueft' ? { freigabe: neu, geprueftVon: benutzerId, geprueftAm: new Date() } : { freigabe: neu })
    .where(offen);
  return 'ok';
}

/** Weitere Herkunftsangaben (KI-Regel 2): bei Hadith-Übersetzungen Quelle und Übersetzer. */
async function herkunft(tx: Transaktion, typ: ReligioeserTyp, id: string): Promise<string[]> {
  if (typ !== 'hadith_uebersetzung') return [];
  const [sammlung, nummer, sprache] = id.split('|');
  const t = schema.hadithUebersetzung;
  const [z] = await tx
    .select({ quelle: t.quelle, uebersetzer: t.uebersetzer })
    .from(t)
    .where(and(eq(t.sammlungId, sammlung!), eq(t.nummer, nummer!), eq(t.sprache, sprache!)))
    .limit(1);
  return z ? [z.quelle, z.uebersetzer] : [];
}

/** Freie Seite entscheiden, alles unter einer Zeilensperre: Antrag, Recht, gesehener Stand, dann Verlauf und Audit. */
async function entscheideSeite(
  tx: Transaktion,
  a: Angemeldet,
  id: string,
  freigeben: boolean,
  kommentar: string | null,
  gesehen: unknown,
): Promise<'ok' | 'nichtMehrOffen' | 'nurReligioesePruefung' | 'keinRecht' | 'veraltet' | 'religioesePruefungNoetig'> {
  const f = schema.freigabe;
  const s = schema.seite;
  const [seite] = await tx
    .select()
    .from(s)
    .where(and(eq(s.id, id), isNull(s.imPapierkorbSeit)))
    .limit(1)
    .for('update');
  const [letzter] = await tx
    .select({ art: f.art, status: f.status })
    .from(f)
    .where(and(eq(f.inhaltTyp, 'seite'), eq(f.inhaltId, id)))
    .orderBy(desc(f.am), desc(f.id))
    .limit(1);
  if (!seite || letzter?.status !== 'zur_pruefung') return 'nichtMehrOffen';
  if (letzter.art === 'religioes' && !darf(a.rollen, 'religioes.freigeben')) return 'nurReligioesePruefung';
  if (letzter.art === 'redaktion' && !darf(a.rollen, 'seite.veroeffentlichen', { organisation: seite.organisation })) return 'keinRecht';
  if (freigeben && !standGesehen('seite', seite, gesehen)) return 'veraltet';
  // S2/S3: Ein Redaktionsantrag deckt keine Verse oder Hadithe. Hat der aktuelle Stand (noch nicht veröffentlichte)
  // religiöse Verweise, wird der Antrag zur religiösen Prüfung statt veröffentlicht.
  if (
    freigeben &&
    letzter.art === 'redaktion' &&
    seite.status !== 'veroeffentlicht' &&
    religioeseVerweise(gueltigeBloecke(seite.bloecke)).length
  ) {
    await tx
      .insert(f)
      .values({ inhaltTyp: 'seite', inhaltId: seite.id, art: 'religioes', status: 'zur_pruefung', von: a.benutzerId, kommentar });
    await protokolliere(
      { benutzerId: a.benutzerId, aktion: 'inhalt.zur_pruefung', zielTyp: 'seite', zielId: seite.id, details: { art: 'religioes' } },
      tx,
    );
    return 'religioesePruefungNoetig';
  }
  await tx.insert(f).values({
    inhaltTyp: 'seite',
    inhaltId: seite.id,
    art: letzter.art,
    status: freigeben ? 'geprueft' : 'entwurf',
    von: a.benutzerId,
    kommentar,
  });
  if (freigeben) await tx.update(s).set({ status: 'veroeffentlicht', aktualisiertVon: a.benutzerId }).where(eq(s.id, seite.id));
  await protokolliere(
    {
      benutzerId: a.benutzerId,
      aktion: freigeben ? 'freigabe.erteilt' : 'freigabe.zurueckgewiesen',
      zielTyp: 'seite',
      zielId: seite.id,
      details: { art: letzter.art },
    },
    tx,
  );
  if (freigeben && seite.status !== 'veroeffentlicht')
    await protokolliere({ benutzerId: a.benutzerId, aktion: 'inhalt.veroeffentlicht', zielTyp: 'seite', zielId: seite.id }, tx);
  return 'ok';
}

export async function entscheideFreigabe(_vorher: FreigabeZustand, fd: FormData): Promise<FreigabeZustand> {
  let a: Angemeldet;
  try {
    a = await verlangeRecht('freigabe.lesen');
  } catch {
    return { fehler: 'keinRecht' };
  }
  const p = eingabe.safeParse({
    inhaltTyp: fd.get('inhaltTyp'),
    inhaltId: fd.get('inhaltId'),
    entscheidung: fd.get('entscheidung'),
    kommentar: fd.get('kommentar') ?? '',
  });
  if (!p.success) {
    const feldFehler: Record<string, string> = {};
    for (const f of p.error.issues) feldFehler[String(f.path[0] ?? 'formular')] ??= /^[a-zA-Z]+$/.test(f.message) ? f.message : 'ungueltig';
    return { fehler: 'pruefen', feldFehler };
  }
  const e = p.data;
  // Lern-App: zwei Freigaben mit Beleg-Haken zum aktuellen Hash – nur in der Prüfansicht der Lern-App
  if (istLernappFreigabeTyp(e.inhaltTyp)) return { fehler: 'zweiPruefer' };
  const freigeben = e.entscheidung === 'freigeben';
  const kommentar = e.kommentar || null;
  const gesehen = fd.get('stand');
  // Das nächste Blatt des Stapels, damit die Prüfung ohne Umweg weitergeht (nur Form `typ:id`, die Seite sucht es in der Liste)
  const naechstes = fd.get('weiter');
  const weiter = typeof naechstes === 'string' && /^[a-z_]+:.{1,200}$/.test(naechstes) ? `&blatt=${encodeURIComponent(naechstes)}` : '';

  if (e.inhaltTyp === 'seite') {
    if (!z.uuid().safeParse(e.inhaltId).success) return { fehler: 'nichtMehrOffen' };
    const ergebnis = await db.transaction((tx) => entscheideSeite(tx, a, e.inhaltId, freigeben, kommentar, gesehen));
    if (ergebnis === 'veraltet') refresh();
    if (ergebnis !== 'ok') return { fehler: ergebnis };
    inhaltGeaendert(TAG.seiten, TAG.seite(e.inhaltId));
    redirect(`/verwaltung/freigaben?erledigt=${e.entscheidung}${weiter}`);
  }

  // Religiöse Inhalte mit eigener Freigabespalte
  if (!darf(a.rollen, 'religioes.freigeben')) return { fehler: 'nurReligioesePruefung' };
  const typ = e.inhaltTyp;
  const ergebnis = await db.transaction(async (tx) => {
    const r = await setzeReligioesenStatus(tx, typ, e.inhaltId, freigeben ? 'geprueft' : 'entwurf', a.benutzerId, gesehen);
    if (r !== 'ok') return r;
    await tx.insert(schema.freigabe).values({
      inhaltTyp: typ,
      inhaltId: e.inhaltId,
      art: 'religioes',
      status: freigeben ? 'geprueft' : 'entwurf',
      von: a.benutzerId,
      kommentar,
    });
    await protokolliere(
      {
        benutzerId: a.benutzerId,
        aktion: freigeben ? 'freigabe.erteilt' : 'freigabe.zurueckgewiesen',
        zielTyp: typ,
        zielId: e.inhaltId,
        details: { art: 'religioes' },
      },
      tx,
    );
    return 'ok' as const;
  });
  if (ergebnis === 'veraltet') refresh();
  if (ergebnis !== 'ok') return { fehler: ergebnis === 'nichtGefunden' ? 'nichtMehrOffen' : ergebnis };
  inhaltGeaendert(CACHE[typ]);
  // Zurück zur Warteschlange mit Rückmeldung (der Inhalt steht dort nicht mehr)
  redirect(`/verwaltung/freigaben?erledigt=${e.entscheidung}${weiter}`);
}
