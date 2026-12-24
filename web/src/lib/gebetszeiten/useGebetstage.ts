'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { useJetzt } from '@/lib/zeit/useJetzt';
import { berlinerDatum } from './naechstes';
import type { GebetszeitTag } from './typen';

/**
 * Nachschub für eine Seite, die älter ist als ihr Fenster: Mit der Seite kommen gestern bis in 45 Tagen. Steht sie länger so da
 * (Vorführung ohne Datenbank, ADR 0052; Bildschirm der Moschee ohne Neuladen), holt der Browser den laufenden und den nächsten
 * Monat aus der eigenen Lese-API (ADR 0048). Einmal für die ganze Seite, und nur dann: Im Alltag geht keine Anfrage hinaus.
 */
const LEER: GebetszeitTag[] = [];
const zuhoerer = new Set<() => void>();
const gefragt = new Set<string>();
let nachschub = LEER;

function abonnieren(rueckruf: () => void) {
  zuhoerer.add(rueckruf);
  return () => {
    zuhoerer.delete(rueckruf);
  };
}

/** Alle nachgeholten Tage, nach Datum */
export const nachgeholt = () => nachschub;

/** Einen Monat holen, höchstens einmal je Seite */
export function holeMonat(monat: string): Promise<void> {
  if (gefragt.has(monat)) return Promise.resolve();
  gefragt.add(monat);
  return (
    fetch(`/api/gebetszeiten/${monat}`)
      .then((r) => (r.ok ? (r.json() as Promise<{ tage: GebetszeitTag[] }>) : Promise.reject(new Error(String(r.status)))))
      .then(({ tage }) => {
        nachschub = [...nachschub, ...tage].sort((a, b) => a.datum.localeCompare(b.datum));
        zuhoerer.forEach((z) => z());
      })
      // Ohne Netz bleibt es bei „keine Zeit“; der nächste Tag fragt noch einmal
      .catch(() => void gefragt.delete(monat))
  );
}

/** Monat „JJJJ-MM“ des Tages und der danach */
export function monateAb(datum: string): [string, string] {
  const [jahr = 0, monat = 1] = datum.split('-').map(Number);
  return [datum.slice(0, 7), monat === 12 ? `${jahr + 1}-01` : `${jahr}-${String(monat + 1).padStart(2, '0')}`];
}

/**
 * Welche Tage gelten: die mitgebrachten, solange heute darin steht; sonst der Nachschub. `knapp` schon am letzten Tag, sonst fehlte
 * das Morgengebet von morgen. `bekannt` ist nur dann falsch, wenn heute nirgends steht.
 */
export function geltendeTage(mitgebracht: GebetszeitTag[], mehr: GebetszeitTag[], heute: string | null) {
  const letzter = mitgebracht[mitgebracht.length - 1]?.datum;
  const knapp = heute !== null && letzter !== undefined && heute >= letzter;
  const hat = (tage: readonly GebetszeitTag[]) => tage.some((t) => t.datum === heute);
  const tage = knapp && hat(mehr) ? mehr : mitgebracht;
  return { knapp, tage, bekannt: heute === null || hat(tage) };
}

/** Uhr und Tage zusammen. Ist heute nicht bekannt, ist `jetzt` null, und wer Zeiten zeigt, zeigt keine statt falscher. */
export function useGebetstage(mitgebracht: GebetszeitTag[]): { jetzt: Date | null; tage: GebetszeitTag[]; bekannt: boolean } {
  const uhr = useJetzt();
  const mehr = useSyncExternalStore(abonnieren, nachgeholt, () => LEER);
  const heute = uhr ? berlinerDatum(uhr) : null;
  const { knapp, tage, bekannt } = geltendeTage(mitgebracht, mehr, heute);
  useEffect(() => {
    if (knapp && heute) monateAb(heute).forEach((m) => void holeMonat(m));
  }, [knapp, heute]);
  return { jetzt: bekannt ? uhr : null, tage, bekannt };
}
