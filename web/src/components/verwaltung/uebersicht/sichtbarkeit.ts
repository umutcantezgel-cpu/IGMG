import { darf, type RollenZuweisung } from '@/lib/rechte/matrix';
import {
  type Modul,
  MODULE,
  type ModulFunktion,
  type ModulSchluessel,
  rechtListe,
  ZAEHLER_MODULE,
  type ZaehlerModul,
} from '../shell/module';

/**
 * Module, die diese Person sieht: gebaut, eingeschaltet und mit einem ihrer Leserechte. Übersicht und Seitenleiste nehmen
 * dieselbe Liste.
 */
export function sichtbareModule(
  rollen: readonly RollenZuweisung[],
  schalter: Readonly<Record<ModulFunktion, boolean>>,
  module: readonly Modul[] = MODULE,
): Modul[] {
  return module.filter((m) => m.gebaut && (!m.funktion || schalter[m.funktion]) && rechtListe(m).some((r) => darf(rollen, r)));
}

/** Module mit einer Kennzahl auf der Übersicht (Blatt V01): dieselben, die in der Seitenleiste einen Zähler tragen. */
export type KennzahlModul = ZaehlerModul;

export type SichtbareKachel = { schluessel: KennzahlModul; pfad: string };

function istKennzahlModul(schluessel: ModulSchluessel): schluessel is KennzahlModul {
  return (ZAEHLER_MODULE as readonly ModulSchluessel[]).includes(schluessel);
}

const AUS: Record<ModulFunktion, boolean> = { lernplattform: false, konten: false, lernapp: false, ehrenamt: false };

/**
 * Kacheln, die diese Person sieht: gebautes, eingeschaltetes Modul mit Kennzahl und mindestens einem Leserecht des Moduls.
 * Die Reihenfolge folgt der übergebenen Modulliste (`MODULE`), damit ein später freigeschaltetes Modul ohne
 * Änderung an der Übersicht erscheint.
 */
export function sichtbareKacheln(
  modul: readonly Modul[],
  rollen: readonly RollenZuweisung[],
  schalter: Readonly<Record<ModulFunktion, boolean>> = AUS,
): SichtbareKachel[] {
  return sichtbareModule(rollen, schalter, modul).flatMap((m) =>
    istKennzahlModul(m.schluessel) ? [{ schluessel: m.schluessel, pfad: m.pfad }] : [],
  );
}
