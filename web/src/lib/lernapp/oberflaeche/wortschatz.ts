import { istFaellig, type Kartenstand } from '../bewertung';
import { uebungsStufe, waehleKarten } from '../engine/kartenwahl';
import { RICHTUNGEN, zerlegeRichtung, type RichtungId } from '../kurse';
import { profilBereich } from '../lokal/db';
import { ladePaketGeprueft, ladeVerzeichnis, type Pruefung } from '../lokal/vorrat';
import type { Paket } from '../paket/typen';
import { ladeBuchstaben } from './buchstaben';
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
  /** Artikel des deutschen Nomens, leise davor („die Vergangenheit“); fehlt er im Paket, steht das Wort allein */
  artikel?: 'der' | 'die' | 'das';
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
  /** Kennengelernte arabische Buchstaben aus dem Schrift-Vorkurs (Slugs wie in `lib/elifbe`, zuletzt kennengelernte am Ende) */
  buchstaben: string[];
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

const ARTIKEL: ReadonlySet<unknown> = new Set(['der', 'die', 'das']);
/** Nur ein echter Artikel, und nur, wenn der Eintrag ihn nicht schon selbst trägt („der Alltag“) */
const artikelVon = (e: { text: string; artikel?: unknown }): Pick<Wort, 'artikel'> =>
  ARTIKEL.has(e.artikel) && !e.text.startsWith(`${String(e.artikel)} `) ? { artikel: e.artikel as Wort['artikel'] } : {};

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
    buchstaben: [],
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
      ...artikelVon(ziel),
      uebersetzung: da.text,
      stufe: STUFE[uebungsStufe(k)],
      faellig,
      ungeprueft: ziel.hinweis === true || da.hinweis === true,
    });
  }
  return erg;
}

/** Wortschatz aller Sprachkurse mit mindestens einer Karte oder einem kennengelernten Buchstaben; sonst leer. */
export async function ladeWortschatz(jetzt = new Date()): Promise<WortschatzKurs[]> {
  const { sp, profil } = await vorhandenesProfil();
  if (!profil) return [];
  const p = await frischAbgeleitet(sp, profil);
  const [karten, buchstaben] = await Promise.all([sp.alle('karten', profilBereich(p.id)), ladeBuchstaben(sp, p.id)]);
  const kurse = await Promise.all(
    RICHTUNGEN.map(async (kurs) => {
      const eigene = karten.filter((k) => k.karte.startsWith(`${kurs}:`));
      const schrift = { buchstaben: buchstaben.get(kurs) ?? [] };
      if (!eigene.length) return schrift.buchstaben.length ? { ...ordneWoerter(kurs, [], {}, jetzt), ...schrift } : null;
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
      return { ...ordneWoerter(kurs, eigene, Object.assign({}, ...pakete), jetzt, ohnePaket), ...schrift };
    }),
  );
  return kurse.filter((k) => k !== null);
}
