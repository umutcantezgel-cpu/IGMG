import 'server-only';
import { modulZu, type ModulFunktion } from '@/components/verwaltung/shell/module';
import { sichtbareModule } from '@/components/verwaltung/uebersicht/sichtbarkeit';
import { routingZielFuer } from '@/lib/cms/ziele';
import { type Aktion, darf, type RollenZuweisung } from '@/lib/rechte/matrix';
import { findeBand } from './buecher';
import type { Wege } from './typen';

/** Seiten zum Anlegen verlangen mehr als das Lesen ihres Bereichs */
const NUR_MIT: readonly (readonly [string, Aktion])[] = [
  ['/verwaltung/neuigkeiten/neu', 'nachricht.bearbeiten'],
  ['/verwaltung/veranstaltungen/neu', 'veranstaltung.bearbeiten'],
  ['/verwaltung/ankuendigungen/neu', 'ankuendigung.bearbeiten'],
  ['/verwaltung/benutzer/einladen', 'benutzer.einladen'],
];
/** Offen für jeden, der angemeldet ist */
const FREI = ['/verwaltung', '/verwaltung/konto'];

/**
 * Welche Adressen im Handbuch darf diese Person öffnen? Nur die werden zu Links, der Rest bleibt ruhiger Text. Das ist eine
 * Hilfe beim Lesen, kein Schutz: Jede Seite prüft ihr Recht selbst.
 */
export function oeffnetVerwaltung(rollen: readonly RollenZuweisung[], schalter: Readonly<Record<ModulFunktion, boolean>>) {
  const sichtbar = new Set(sichtbareModule(rollen, schalter).map((m) => m.schluessel));
  return (adresse: string): boolean => {
    const pfad = adresse.split(/[?#]/)[0]!;
    if (/[<>{}[\]…*]/.test(pfad) || /^\/mein-bereich(?:\/|$)/.test(pfad)) return false;
    // Öffentliche Seite, wenn es sie gibt; „/alte-seite“ ist im Text nur ein Beispiel
    if (!/^\/verwaltung(?:\/|$)/.test(pfad)) return routingZielFuer(pfad) !== null;
    if (FREI.includes(pfad) || pfad === '/verwaltung/hilfe') return true;
    const band = /^\/verwaltung\/hilfe\/([a-z-]+)$/.exec(pfad)?.[1];
    if (band) return findeBand('verwaltung', band) !== undefined;
    const modul = modulZu(pfad);
    const recht = NUR_MIT.find(([p]) => pfad === p)?.[1];
    return modul !== undefined && sichtbar.has(modul.schluessel) && (!recht || darf(rollen, recht));
  };
}

/** Die Verwaltung gibt es nur auf Deutsch: Adresse und Ziel sind dasselbe */
export const wegeZu = (adressen: readonly string[], oeffnet: (adresse: string) => boolean): Wege =>
  Object.fromEntries(adressen.filter(oeffnet).map((a) => [a, a]));
