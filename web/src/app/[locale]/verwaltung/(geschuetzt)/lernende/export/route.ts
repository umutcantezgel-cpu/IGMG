import { getTranslations } from 'next-intl/server';
import { connection } from 'next/server';
import { protokolliere } from '@/lib/audit';
import { funktionAn } from '@/lib/funktionen';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { ELTERN_ROLLEN, KLASSEN_VERWALTUNG } from '@/lib/lernen/schueler';
import {
  ansichtAus,
  CSV_SPALTEN,
  exportSpalten,
  GESCHLECHTER_TABELLE,
  schuelerCsv,
  STATUS_TABELLE,
  wendeAnsichtAn,
  wirksameFilter,
  type CsvTexte,
} from '@/lib/lernen/tabelle';
import { KeinRecht, verlangeRecht } from '@/lib/rechte/pruefe';
import { ladeSchuelerFuerExport } from '@/server/queries/verwaltung/lernende';

/**
 * Export der Schülertabelle (ADR 0054): GET mit derselben Ansicht wie die Tabelle (?reiter=&q=&sort=&f-…=) und
 * ?format=csv – gleiche Rechnung `wendeAnsichtAn`, aber Suche, Filter und Sortierung nur über die Spalten, die auch in
 * der Datei stehen (`exportSpalten`): Ein Filter oder eine Suche über Gesundheitsangaben oder Notizen machte sonst
 * schon die Auswahl der Zeilen zur Gesundheitsangabe („alle Kinder mit Asthma“, Art. 9 DSGVO). Nur mit Sitzung, zweitem
 * Faktor und `lernende.lesen`; Schalter `lernplattform` aus = 404. CSV OHNE Gesundheitsangaben, ohne IBAN (nur
 * „SEPA-Mandat ja/nein“) und ohne Notizen. Jeder Export schreibt `lernende.exportiert` (Anzahl, Format, Reiter, die
 * Namen der wirksamen Filterspalten und ob gesucht wurde – nie Suchwort oder Filterwerte). Antwort nie zwischenspeichern.
 */
export async function GET(anfrage: Request) {
  await connection();
  let a;
  try {
    a = await verlangeRecht('lernende.lesen');
  } catch (f) {
    if (f instanceof KeinRecht) return new Response(null, { status: 403 });
    throw f;
  }
  if (!(await funktionAn('lernplattform'))) return new Response(null, { status: 404 });
  const url = new URL(anfrage.url);
  const format = url.searchParams.get('format') ?? 'csv';
  const ansicht = ansichtAus(url.searchParams);
  // Nur CSV; der Reiter „Lehrkräfte“ zeigt Konten, keine Lernenden
  if (format !== 'csv' || ansicht.reiter === 'lehrkraefte') return new Response(null, { status: 400 });
  const mitBeitrag = await funktionAn('anmeldung_beitrag');
  const [t, alle] = await Promise.all([
    getTranslations({ locale: 'de', namespace: 'verwaltung.schuelertabelle' }),
    ladeSchuelerFuerExport(mitBeitrag),
  ]);
  const heute = berlinerDatum(new Date());
  const spalten = exportSpalten(mitBeitrag);
  const zeilen = wendeAnsichtAn(alle, ansicht, heute, spalten);
  const texte: CsvTexte = {
    kopf: Object.fromEntries(CSV_SPALTEN.map((s) => [s, t(`csv.${s}`)])) as CsvTexte['kopf'],
    klasse: Object.fromEntries(KLASSEN_VERWALTUNG.map((k) => [k, t(`klasseKurz.${k}`)])) as CsvTexte['klasse'],
    geschlecht: Object.fromEntries(GESCHLECHTER_TABELLE.map((g) => [g, t(`geschlecht.${g}`)])) as CsvTexte['geschlecht'],
    rolle: Object.fromEntries(ELTERN_ROLLEN.map((r) => [r, t(`rolle.${r}`)])) as CsvTexte['rolle'],
    status: Object.fromEntries(STATUS_TABELLE.map((s) => [s, t(`status.${s}`)])) as CsvTexte['status'],
    ja: t('csv.ja'),
    nein: t('csv.nein'),
  };
  await protokolliere({
    benutzerId: a.benutzerId,
    aktion: 'lernende.exportiert',
    zielTyp: 'lernende',
    details: {
      anzahl: zeilen.length,
      format,
      reiter: ansicht.reiter,
      // Nur Namen der wirksamen Filterspalten (kommagetrennt) und ob gesucht wurde – Werte können Personendaten sein
      filter: wirksameFilter(ansicht, spalten)
        .map(([s]) => s)
        .join(','),
      suche: ansicht.suche.trim() !== '',
    },
  });
  return new Response(schuelerCsv(zeilen, texte, heute, mitBeitrag), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${t('csv.dateiname')}-${heute}.csv"`,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
