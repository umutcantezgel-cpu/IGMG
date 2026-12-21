/**
 * Export der Eingänge (C08, G-07): CSV (UTF-8 mit BOM, Semikolon für Excel in deutscher Einstellung) und JSON.
 * Zellen, die mit = + - @ (oder Tab/CR) beginnen, bekommen ein führendes Apostroph (Schutz vor Formel-Injektion).
 * Bankverbindung und Gesundheitsangaben (Anmeldung mit Beitrag, ADR 0054) verlassen das System nie über den Export –
 * statt ihrer steht nur `sepa` (ja/nein). Die volle IBAN gehört nur dorthin, wo das Recht `lernende.bankdaten.lesen` gilt.
 */
export type ExportZeile = {
  id: string;
  art: string;
  status: string;
  sprache: string;
  erstelltAm: string;
  bezug: string;
  daten: Record<string, unknown>;
};

/** Felder, die nie in einer Exportdatei stehen (Bankdaten, Art. 9 DSGVO). */
export const NIE_EXPORTIEREN: readonly string[] = ['iban', 'kontoinhaber', 'bank', 'gesundheit', 'einwilligungGesundheit'];
const BANKFELDER = ['iban', 'kontoinhaber', 'bank'];

/** Formulardaten für den Export: ohne `NIE_EXPORTIEREN`; gab es eine Bankverbindung, nur `sepa: 'ja' | 'nein'`. */
export function exportDaten(daten: Record<string, unknown>): Record<string, unknown> {
  if (!NIE_EXPORTIEREN.some((k) => k in daten)) return daten;
  const aus = Object.fromEntries(Object.entries(daten).filter(([k]) => !NIE_EXPORTIEREN.includes(k)));
  if (BANKFELDER.some((k) => k in daten)) aus.sepa = typeof daten.iban === 'string' && daten.iban.trim() ? 'ja' : 'nein';
  return aus;
}
const ohneSchutzfelder = (zeilen: ExportZeile[]) => zeilen.map((z) => ({ ...z, daten: exportDaten(z.daten) }));

/** Eine CSV-Zelle (auch für die Schülertabelle, `lib/lernen/tabelle.ts`). */
export function zelle(wert: unknown): string {
  let t = Array.isArray(wert)
    ? wert.join('; ')
    : wert === null || wert === undefined
      ? ''
      : typeof wert === 'object'
        ? JSON.stringify(wert)
        : String(wert);
  if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`;
  return /[";\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
}

export function alsCsv(alle: ExportZeile[]): string {
  const zeilen = ohneSchutzfelder(alle);
  const felder = [...new Set(zeilen.flatMap((z) => Object.keys(z.daten)))];
  const kopf = ['id', 'art', 'status', 'sprache', 'eingegangen', 'bezug', ...felder];
  const koerper = zeilen.map((z) =>
    [z.id, z.art, z.status, z.sprache, z.erstelltAm, z.bezug, ...felder.map((f) => z.daten[f])].map(zelle).join(';'),
  );
  return `﻿${[kopf.map(zelle).join(';'), ...koerper].join('\r\n')}\r\n`;
}

export function alsJson(zeilen: ExportZeile[]): string {
  return JSON.stringify(ohneSchutzfelder(zeilen), null, 2);
}
