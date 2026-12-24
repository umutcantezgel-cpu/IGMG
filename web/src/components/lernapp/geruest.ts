import type { KursSlug, Oberflaeche } from '@/lib/lernapp/kurse';
import type { PaketInhalt } from '@/lib/lernapp/oberflaeche/kursverzeichnis';
import { themaVon } from '@/lib/lernapp/oberflaeche/kursverzeichnis';
import type { Verzeichnis } from '@/lib/lernapp/paket/typen';
import { ladeEinheitJson, ladeVerzeichnisJson } from '@/server/queries/lernapp/pakete';

/**
 * Gerüst des Lernpfads (Welle 14): was vom Kurs schon in der statischen Seite steht – Stufen, Einheiten, Themen der ersten
 * Stufe und die Lektionen der ersten Einheit. Es zeigt den Stand eines neuen Geräts; die Insel tauscht es gegen das
 * Verzeichnis und den Lernstand vom Gerät. Ohne Prüfsummen, Größen und Töne: Damit wird nichts geladen und nichts gespeichert.
 */
export type LernpfadGeruest = { v: Verzeichnis; einheit: string; kopf: PaketInhalt | null };

/** Kopf der ersten Einheit: Titel und Art ihrer Lektionen */
async function ersterKopf(kurs: KursSlug, einheit: string): Promise<PaketInhalt | null> {
  // Wissen und Koran: Lektionen nie ohne ihren Prüfvermerk zeigen – der kommt mit dem Paket
  if (kurs === 'islam' || kurs === 'koran') return null;
  const roh = await ladeEinheitJson(kurs, einheit);
  if (!roh) return null;
  const p = JSON.parse(roh.json) as PaketInhalt;
  return {
    lektionen: p.lektionen.map(({ schluessel, titel, art }) => ({ schluessel, art, ...(titel ? { titel } : {}) })),
    tipps: p.tipps.length ? [0] : [],
  };
}

export async function ladeGeruest(kurs: KursSlug, ui: Oberflaeche): Promise<LernpfadGeruest | null> {
  const roh = await ladeVerzeichnisJson(kurs);
  const v = roh ? (JSON.parse(roh) as Verzeichnis) : null;
  const erste = v?.einheiten[0];
  if (!v || !erste) return null;
  return {
    v: {
      ...v,
      einheiten: v.einheiten.map((e) => {
        const thema = e.stufe === erste.stufe ? themaVon(e, ui, v.ausgangssprache) : null;
        return { ...e, thema: thema ? { [thema.sprache]: e.thema[thema.sprache] } : {}, hash: '', bytes: 0, audio: [] };
      }),
    },
    einheit: erste.schluessel,
    kopf: await ersterKopf(kurs, erste.schluessel),
  };
}

/** Adresse der ersten Lektion je Kurs; ohne Daten `null`. */
export async function ersteLektion(kurs: KursSlug): Promise<string | null> {
  const roh = await ladeVerzeichnisJson(kurs);
  const erste = roh ? (JSON.parse(roh) as Verzeichnis).einheiten[0] : undefined;
  return erste ? ((await ersterKopf(kurs, erste.schluessel))?.lektionen[0]?.schluessel ?? null) : null;
}
