import { getTranslations } from 'next-intl/server';
import { datumLang, zeitspanne } from '@/lib/i18n/format';
import type { Sprache } from '@/lib/i18n/inhalt';
import type { VeranstaltungsDaten } from '@/server/queries/veranstaltungen';

/** Datumstext: wiederkehrend wörtlich („Jeden Samstag“, Laufbuch D-10), sonst „Mo., 28. Juli 2025“. */
export async function terminDatum(v: VeranstaltungsDaten, sprache: Sprache): Promise<string> {
  const t = await getTranslations('termine');
  const w = v.wiederholung;
  if (w.art === 'woechentlich' && w.wochentage.length === 1 && w.intervall === 1)
    return t('woechentlich', { tag: String(w.wochentage[0]) });
  if (w.art === 'monatlich_wochentag' && w.intervall === 1)
    return t('monatlich', { position: String(w.position), tag: String(w.wochentag) });
  if (w.art === 'taeglich' && w.intervall === 1) return t('taeglich');
  return datumLang(new Date(v.beginn), sprache);
}

/** Rhythmus einer Serie („Jeden Samstag“); ohne eigene Formel „Wiederkehrend“, bei Einzelterminen null. */
export async function terminRhythmus(v: VeranstaltungsDaten, sprache: Sprache): Promise<string | null> {
  if (v.wiederholung.art === 'einmalig') return null;
  const text = await terminDatum(v, sprache);
  return text === datumLang(new Date(v.beginn), sprache) ? (await getTranslations('termine'))('wiederkehrend') : text;
}

/**
 * Uhrzeit-Zeile (Befund H-FIX3): Ganztägige Termine zeigen den Hinweis statt „00:00 Uhr“. Fehlt der Hinweistext
 * (Schlüssel `karten.ganztaegig`), entfällt die Zeile, statt eine falsche Uhrzeit zu zeigen. Zeitlogik unverändert.
 */
export function uhrzeitText(v: VeranstaltungsDaten, sprache: Sprache, ganztaegigText: string | null): string | null {
  if (v.ganztaegig) return ganztaegigText;
  return zeitspanne(new Date(v.beginn), v.ende ? new Date(v.ende) : null, sprache);
}
