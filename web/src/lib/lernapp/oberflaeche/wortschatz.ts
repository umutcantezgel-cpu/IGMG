import { istFaellig, type Kartenstand } from '../bewertung';
import { uebungsStufe, waehleKarten } from '../engine/kartenwahl';
import { RICHTUNGEN, zerlegeRichtung, type RichtungId } from '../kurse';
import { profilBereich } from '../lokal/db';
import { ladePaketGeprueft, ladeVerzeichnis, type Pruefung } from '../lokal/vorrat';
import type { Paket } from '../paket/typen';
import { frischAbgeleitet, vorhandenesProfil } from './geraet';
import { einheitDerKarte } from './wiederholung';

/**
 * Wortschatz (PLAN §3.1): alle Wörter und Sätze, die schon geübt wurden – aus den Karten der lokalen Datenbank (ADR 0038),
 * Text und Übersetzung aus den Einheitenpaketen im Vorrat (ADR 0039). Nur Sprachkurse; Wissen und Koran-Arabisch haben
 * eigene Karten ohne Wortpaare. Ohne Zod: Vom Paket wird nur `eintraege` gelesen und dabei je Eintrag geprüft.
 */
export type Wort = {
  karte: string;
  text: string;
  uebersetzung: string;
  /** 1 kennengelernt · 2 wird sicher · 3 sitzt (nach Stabilität, dieselben Grenzen wie die Übungsart) */
  stufe: 1 | 2 | 3;
  faellig: boolean;
  /** Text noch nicht von Muttersprachlern geprüft (ADR 0041 Nr. 8) */
  ungeprueft: boolean;
};
export type WortschatzKurs = {
  kurs: RichtungId;
  woerter: Wort[];
  saetze: Wort[];
  faellig: number;
  /** Alle fälligen und noch unsicheren Einträge (dieselbe Wahl wie „Wiederholen“, das je Runde nur einen Teil davon zeigt) */
  bereit: number;
  /** Karten, deren Paket gerade weder auf dem Gerät noch im Netz zu haben ist */
  fehlt: number;
};

type Eintraege = Pick<Paket, 'eintraege'>;
const nurEintraege: Pruefung<Eintraege> = (roh) => {
  const e = (roh as Partial<Eintraege> | null)?.eintraege;
  return e && typeof e === 'object' && !Array.isArray(e) ? { eintraege: e } : null;
};

const STUFE = { erkennen: 1, wortbank: 2, produktion: 3 } as const;
/** Satzkarten heißen `s0001`, Wortkarten nach ihrem Wort. */
const istSatz = (karte: string) => /\.s\d{3,}$/.test(karte);

/** Karten eines Kurses mit Text und Übersetzung verbinden; zuletzt Geübtes zuerst. Rein. */
export function ordneWoerter(
  kurs: RichtungId,
  karten: readonly Kartenstand[],
  eintraege: Readonly<Partial<Eintraege['eintraege']>>,
  jetzt: Date,
  /** Einheiten, deren Paket nicht geladen werden konnte */
  ohnePaket: ReadonlySet<string> = new Set(),
): WortschatzKurs {
  const { ausgang } = zerlegeRichtung(kurs);
  const erg: WortschatzKurs = {
    kurs,
    woerter: [],
    saetze: [],
    faellig: 0,
    bereit: waehleKarten(karten, { jetzt, anzahl: karten.length }).length,
    fehlt: 0,
  };
  const sortiert = [...karten].sort(
    (a, b) => (b.zuletzt ?? '').localeCompare(a.zuletzt ?? '') || (a.karte < b.karte ? -1 : a.karte > b.karte ? 1 : 0),
  );
  for (const k of sortiert) {
    const faellig = istFaellig(k, jetzt);
    if (faellig) erg.faellig++;
    const schluessel = k.karte.slice(k.karte.indexOf(':') + 1);
    const ziel = eintraege[schluessel];
    const da = eintraege[`${schluessel}@${ausgang}`];
    if (typeof ziel?.text !== 'string' || typeof da?.text !== 'string') {
      // Karten ohne Wortpaar (Buchstaben, Formen) gehören nicht in die Sammlung; gezählt wird nur, was am Netz liegt
      const einheit = einheitDerKarte(k.karte);
      if (einheit && ohnePaket.has(einheit)) erg.fehlt++;
      continue;
    }
    (istSatz(k.karte) ? erg.saetze : erg.woerter).push({
      karte: k.karte,
      text: ziel.text,
      uebersetzung: da.text,
      stufe: STUFE[uebungsStufe(k)],
      faellig,
      ungeprueft: ziel.hinweis === true || da.hinweis === true,
    });
  }
  return erg;
}

/** Wortschatz aller Sprachkurse mit mindestens einer Karte; leer ohne Profil oder ohne Karten. */
export async function ladeWortschatz(jetzt = new Date()): Promise<WortschatzKurs[]> {
  const { sp, profil } = await vorhandenesProfil();
  if (!profil) return [];
  const p = await frischAbgeleitet(sp, profil);
  const karten = await sp.alle('karten', profilBereich(p.id));
  const kurse = await Promise.all(
    RICHTUNGEN.map(async (kurs) => {
      const eigene = karten.filter((k) => k.karte.startsWith(`${kurs}:`));
      if (!eigene.length) return null;
      const noetig = new Set(eigene.map((k) => einheitDerKarte(k.karte)));
      const v = await ladeVerzeichnis(kurs).catch(() => null);
      const ohnePaket = new Set([...noetig].filter((e) => e !== null));
      const pakete = await Promise.all(
        (v?.kurs === kurs ? v.einheiten : [])
          .filter((e) => noetig.has(e.schluessel))
          .map(async (e) => {
            const paket = await ladePaketGeprueft(sp, kurs, e, nurEintraege).catch(() => null);
            if (paket) ohnePaket.delete(e.schluessel);
            return paket?.eintraege;
          }),
      );
      return ordneWoerter(kurs, eigene, Object.assign({}, ...pakete), jetzt, ohnePaket);
    }),
  );
  return kurse.filter((k) => k !== null);
}
