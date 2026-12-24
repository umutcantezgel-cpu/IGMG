import { angenommen, bereiteLexikon, type Lexikon, type Urteil } from '../abgleich/vergleichsform';
import { type Auswertung, type Bewerter, brauchtHoeren, istImplementiert } from '../aufgaben/hilfen';
import type { Antwort, Aufgabe, AufgabenTyp, Lektion } from '../aufgaben/schema';
import type { EreignisEntwurf } from '../ereignisse/typen';
import { noteAus } from '../bewertung';
import { GEMELDETE_TYPEN, xpFuer } from './xp';
import { saatAus } from './zufall';

/**
 * Lektionssitzung als reiner Zustandsautomat (PLAN §4 „Ablauf der Lektion“, Vorbild `lib/elifbe/uebung.ts` und
 * `Uebungen.tsx`): frage → prüfen → Rückmeldung → weiter … → fertig.
 *
 * - Nicht angenommene Aufgaben kommen am Ende noch einmal, ohne Strafe; je Aufgabe höchstens `WEITERE_VERSUCHE`
 *   zusätzliche Versuche, damit niemand festhängt. Keine Zeitgrenze, keine Herzen.
 * - Jede Karte wird nur im ersten Versuch bewertet (richtig → gut, Tippfehler → schwer, falsch → nochmal); das Ereignis
 *   `bewertung` entsteht sofort, damit ein Abbruch nichts verliert.
 * - Übersprungen wird ohne Bewertung und ohne Wiederholung (`ueberspringe`): Hörübung ohne Audio („Audio folgt“), „Ich kann
 *   gerade nicht hören“ (dann alle übrigen Aufgaben der Lektion, die Hören brauchen), „Ich kann gerade nicht sprechen“, gelesener
 *   Grammatik-Tipp – keine Sackgasse (KERN 4.0 §4, §8). Mit „Hörübungen aus“ fallen Hörübungen schon beim Start weg
 *   (`starte(…, { ohne })`). Eine Aufgabe, die schon einen Versuch hatte (Wiederholung am Ende), bleibt gewertet; nur die
 *   offene Wiederholung entfällt.
 * - Selbstbewertung (`sprechen`, `schreiben`, ADR 0042 Nr. 6): Die Note der Auswertung (`selbst`) geht unverändert an die
 *   Karten, das Ereignis trägt `selbst: true`.
 * - Am Ende: `lektion` (richtig im ersten Versuch / Zahl der gewerteten Aufgaben, `gewertet`) und `xp` (statisch,
 *   engine/xp.ts; nur mit gewerteter Aufgabe). Wurde alles übersprungen, gilt die Lektion als ohne Fehler durchlaufen
 *   (das Ereignis verlangt `gesamt ≥ 1`), ohne XP. `lektion` nennt in `typen` die gewertet geübten Typen aus
 *   `GEMELDETE_TYPEN` (Sprechen, Schreiben; Abzeichen „Erstes Sprechen/Schreiben“); übersprungene zählen nicht.
 * - Die Funktionen geben neue Zustände und die zu speichernden Ereignis-Entwürfe zurück; Gerät, Nummer, Zeit und
 *   Lerntag ergänzt der Ausgang (lokal/ausgang.ts).
 * - Unterbrechen und weitermachen (Welle 20): `standVon` gibt den Stand als kleine Zahlenlisten ohne Antworten heraus, `setzeFort`
 *   nimmt ihn wieder auf. Eine beantwortete Aufgabe trägt darin ihren Versuch, zählt also kein zweites Mal. Etwa nach jeder
 *   achten Aufgabe hält die Lektion an (`haelt`).
 * - Die Bewertung kommt vom Aufrufer (`pruefe(s, antwort, bewerte)`): der Spieler nimmt die des geladenen Übungs-Chunks,
 *   damit keine Bewertung eines Typs in der Route liegt (KERN 4.0 §9); Tests nehmen `aufgaben/bewerte.ts`.
 */

export const WEITERE_VERSUCHE = 2;

export type Phase = 'frage' | 'rueckmeldung' | 'fertig';

export type Sitzung = {
  lektion: Lektion;
  /** spielbare Aufgaben (implementierte Typen, ohne abgewählte) in Inhaltsreihenfolge */
  aufgaben: Aufgabe[];
  /** Spielreihenfolge als Indizes in `aufgaben`; wächst um Wiederholungen */
  reihe: number[];
  pos: number;
  phase: Phase;
  versuche: number[];
  /** Urteil im ersten Versuch je Aufgabe */
  erstesUrteil: (Urteil | null)[];
  /** angenommen, Versuche erschöpft oder übersprungen */
  abgeschlossen: boolean[];
  /** ohne Bewertung übersprungen (zählt nicht zur Lektion, außer sie hatte schon einen Versuch) */
  uebersprungen: boolean[];
  letzte: Auswertung | null;
};

export type Schritt = { sitzung: Sitzung; ereignisse: EreignisEntwurf[] };

/** Neue Sitzung; Aufgaben ohne Umsetzung und Typen aus `ohne` (z. B. Hörübungen aus) fallen weg. */
export function starte(lektion: Lektion, { ohne = [] }: { ohne?: readonly AufgabenTyp[] } = {}): Sitzung {
  const aufgaben = lektion.aufgaben.filter((a) => istImplementiert(a.typ) && !ohne.includes(a.typ));
  const n = aufgaben.length;
  return {
    lektion,
    aufgaben,
    reihe: Array.from({ length: n }, (_, i) => i),
    pos: 0,
    phase: n ? 'frage' : 'fertig',
    versuche: Array<number>(n).fill(0),
    erstesUrteil: Array<Urteil | null>(n).fill(null),
    abgeschlossen: Array<boolean>(n).fill(false),
    uebersprungen: Array<boolean>(n).fill(false),
    letzte: null,
  };
}

const lexika = new WeakMap<Lektion, Lexikon | null>();

/**
 * Lexikon der Lektion für den Tippfehler-Abgleich (Lexikonschutz), erst bei Bedarf bereitet und je Lektion gemerkt (Stufe C
 * N8: in B1 ≈ 900 Wörter, beim Start der Lektion ≈ 80 ms Hauptfaden bei CPU ×4). Nur die Textbewertung (frei, Lücke,
 * Hören-Schreiben, Formen) liest es.
 */
export function lexikonVon(lektion: Lektion): Lexikon | undefined {
  let l = lexika.get(lektion);
  if (l === undefined) {
    l = lektion.lexikon?.length ? bereiteLexikon(lektion.lexikon, lektion.zielsprache) : null;
    lexika.set(lektion, l);
  }
  return l ?? undefined;
}

/** Aktuelle Aufgabe mit Index; `wiederholung`, wenn sie schon einmal dran war. */
export function aktuell(s: Sitzung): { index: number; aufgabe: Aufgabe; wiederholung: boolean } | null {
  if (s.phase === 'fertig') return null;
  const index = s.reihe[s.pos];
  if (index === undefined) return null;
  const aufgabe = s.aufgaben[index];
  if (!aufgabe) return null;
  return { index, aufgabe, wiederholung: s.reihe.indexOf(index) < s.pos };
}

/** Stand der Zusatzrunde am Ende: die wievielte von allen Wiederholungen (kommt eine noch einmal, werden es mehr). */
export function zusatzrunde(s: Sitzung): { nr: number; anzahl: number } | null {
  const stellen = s.reihe.flatMap((x, i) => (s.reihe.indexOf(x) < i ? [i] : []));
  const nr = stellen.indexOf(s.pos) + 1;
  return nr ? { nr, anzahl: stellen.length } : null;
}

/** Hier zeigt der Schlüssel auf einen Entwurf, eine Aufnahme oder die geübten Buchstaben, gemischt wird nichts */
const OHNE_MISCHEN: ReadonlySet<AufgabenTyp> = new Set(['sprechen', 'schreiben', 'grammatik_tipp']);

/**
 * Mischsalz der angezeigten Aufgabe (Welle 23, A3): hängt am Schlüssel (`~<zahl>`), aus dem die Übungen ihre Reihenfolge
 * nehmen. Beim ersten Mal keines; ab dem zweiten Versuch und beim erneuten Üben liegen die Antworten anders, sonst prüfte die
 * Wiederholung das Gedächtnis für Plätze. `tag` (der Lerntag als Zahl beim erneuten Üben, sonst 0) hält die Reihenfolge am selben
 * Lerntag fest. Bewertung, Ereignisse und Stand kennen nur den echten Schlüssel.
 */
export function mischsalz(s: Sitzung, tag = 0): string {
  const i = s.reihe[s.pos];
  const aufgabe = i === undefined ? undefined : s.aufgaben[i];
  if (!aufgabe || OHNE_MISCHEN.has(aufgabe.typ)) return '';
  const vorher = s.reihe.slice(0, s.pos).filter((x) => x === i).length;
  const zahl = tag * (WEITERE_VERSUCHE + 1) + vorher;
  return zahl ? `~${zahl}` : '';
}

/** Antwort mit der Bewertung des Übungstyps prüfen (nur in der Phase „frage“). */
export function pruefe(s: Sitzung, antwort: Antwort, bewerte: Bewerter): Schritt {
  const a = aktuell(s);
  if (!a || s.phase !== 'frage') return { sitzung: s, ereignisse: [] };
  // Lexikon erst, wenn die Bewertung es liest (nur Textantworten)
  const auswertung = bewerte(a.aufgabe, antwort, {
    get lexikon() {
      return lexikonVon(s.lektion);
    },
  });
  const versuche = [...s.versuche];
  versuche[a.index] = (versuche[a.index] ?? 0) + 1;
  const erster = versuche[a.index] === 1;
  const erstesUrteil = [...s.erstesUrteil];
  const ereignisse: EreignisEntwurf[] = [];
  if (erster) {
    erstesUrteil[a.index] = auswertung.urteil;
    for (const k of auswertung.karten)
      ereignisse.push({
        art: 'bewertung',
        daten: {
          karte: k.karte,
          note: auswertung.selbst ?? noteAus(k.urteil),
          kurs: s.lektion.kurs,
          aufgabe: a.aufgabe.schluessel,
          ...(auswertung.selbst ? { selbst: true as const } : {}),
        },
      });
  }
  const abgeschlossen = [...s.abgeschlossen];
  const reihe = [...s.reihe];
  if (angenommen(auswertung) || (versuche[a.index] ?? 0) > WEITERE_VERSUCHE) abgeschlossen[a.index] = true;
  else reihe.push(a.index);
  return { sitzung: { ...s, versuche, erstesUrteil, abgeschlossen, reihe, phase: 'rueckmeldung', letzte: auswertung }, ereignisse };
}

/** Zahl der Aufgaben, die im ersten Versuch angenommen wurden. */
export const richtigImErstenVersuch = (s: Sitzung): number => s.erstesUrteil.filter((u) => u === 'richtig' || u === 'tippfehler').length;

/** Gewertet: nicht übersprungen oder schon mit einem Versuch (Wiederholung, die übersprungen wurde). */
const istGewertet = (s: Sitzung, i: number): boolean => !(s.uebersprungen[i] && s.erstesUrteil[i] == null);

/** Zahl der gewerteten Aufgaben (Quote der Lektion). */
export const gewertet = (s: Sitzung): number => s.aufgaben.filter((_, i) => istGewertet(s, i)).length;

/** Verschiedene Karten der gewerteten Aufgaben (für die XP der Wiederholung). */
const kartenDerSitzung = (s: Sitzung): number =>
  new Set(
    s.aufgaben
      .filter((_, i) => istGewertet(s, i))
      .flatMap((a) => [
        ...(a.karten ?? []),
        ...(a.typ === 'paare' ? a.paare.flatMap((p) => (p.karte ? [p.karte] : [])) : []),
        ...(a.typ === 'geschichte' ? a.fragen.flatMap((f) => (f.karte ? [f.karte] : [])) : []),
      ]),
  ).size;

/** Gewertet geübte Typen aus `GEMELDETE_TYPEN` in fester Reihenfolge (Feld `typen` des Ereignisses `lektion`). */
const gemeldeteTypen = (s: Sitzung) => GEMELDETE_TYPEN.filter((typ) => s.aufgaben.some((a, i) => a.typ === typ && istGewertet(s, i)));

/** XP dieser Lektion (statisch). */
export const xpDerSitzung = (s: Sitzung): number => (gewertet(s) ? xpFuer(s.lektion.art, kartenDerSitzung(s)) : 0);

/** Nächste Aufgabe an `pos` oder Ende der Lektion mit `lektion` und `xp` (XP nur mit gewerteten Aufgaben). */
function weiterAb(s: Sitzung, pos: number): Schritt {
  if (pos < s.reihe.length) return { sitzung: { ...s, pos, phase: 'frage', letzte: null }, ereignisse: [] };
  const fertig: Sitzung = { ...s, pos, phase: 'fertig', letzte: null };
  // das Ereignis verlangt gesamt ≥ 1: wurde alles übersprungen, gilt die Lektion als ohne Fehler durchlaufen
  const gesamt = gewertet(s);
  const typen = gemeldeteTypen(s);
  const ereignisse: EreignisEntwurf[] = [
    {
      art: 'lektion',
      daten: {
        kurs: s.lektion.kurs,
        lektion: s.lektion.schluessel,
        art: s.lektion.art,
        richtig: gesamt ? richtigImErstenVersuch(s) : 1,
        gesamt: Math.max(1, gesamt),
        ...(typen.length ? { typen } : {}),
      },
    },
  ];
  const xp = xpDerSitzung(s);
  if (xp > 0) ereignisse.push({ art: 'xp', daten: { menge: xp, grund: s.lektion.art, bezug: s.lektion.schluessel } });
  return { sitzung: fertig, ereignisse };
}

/** Weiter nach der Rückmeldung; am Ende entstehen `lektion` und `xp`. */
export function weiter(s: Sitzung): Schritt {
  if (s.phase !== 'rueckmeldung') return { sitzung: s, ereignisse: [] };
  return weiterAb(s, s.pos + 1);
}

/**
 * Aktuelle Aufgabe ohne Wertung überspringen (nur in der Phase „frage“; KERN 4.0 §8: Hörübung ohne Audio, „Ich kann gerade
 * nicht hören/sprechen“, gelesener Grammatik-Tipp): keine Bewertung, keine Wiederholung. Mit `typen` fallen auch alle
 * späteren, noch offenen Aufgaben dieser Typen weg (z. B. „Ich kann gerade nicht sprechen“); mit `hoeren` alle späteren, die
 * Hören brauchen – Bedingung je Aufgabe (`brauchtHoeren`: Hörtypen und Schrift-Aufgaben nur mit Hörbeispiel, „Ich kann gerade
 * nicht hören“). Eine schon gewertete Aufgabe (Wiederholung am Ende) bleibt gewertet. Am Ende wie `weiter`.
 */
export function ueberspringe(
  s: Sitzung,
  { typen = [], hoeren = false }: { typen?: readonly AufgabenTyp[]; hoeren?: boolean } = {},
): Schritt {
  const a = aktuell(s);
  if (!a || s.phase !== 'frage') return { sitzung: s, ereignisse: [] };
  const weg = new Set([a.index]);
  for (const i of s.reihe.slice(s.pos + 1)) {
    const x = s.aufgaben[i];
    if (x && (typen.includes(x.typ) || (hoeren && brauchtHoeren(x))) && !s.abgeschlossen[i]) weg.add(i);
  }
  const abgeschlossen = s.abgeschlossen.map((v, i) => v || weg.has(i));
  const uebersprungen = s.uebersprungen.map((v, i) => v || weg.has(i));
  const reihe = [...s.reihe.slice(0, s.pos + 1), ...s.reihe.slice(s.pos + 1).filter((i) => !weg.has(i))];
  return weiterAb({ ...s, abgeschlossen, uebersprungen, reihe }, s.pos + 1);
}

/** Anteil abgeschlossener Aufgaben (0…1) für die Lektionsleiste (B-28). */
export function fortschritt(s: Sitzung): number {
  if (!s.aufgaben.length) return 1;
  return s.abgeschlossen.filter(Boolean).length / s.aufgaben.length;
}

export type Zusammenfassung = { richtig: number; gesamt: number; xp: number };

export const zusammenfassung = (s: Sitzung): Zusammenfassung => ({
  richtig: richtigImErstenVersuch(s),
  gesamt: gewertet(s),
  xp: xpDerSitzung(s),
});

// ——— Unterbrechen und weitermachen (Welle 20, E2) ———

/** Stand einer laufenden Lektion: nur Zahlen und Urteile, keine Antworten. `kennung` steht für genau diese Aufgaben. */
export type SitzungsStand = {
  kennung: string;
  reihe: number[];
  /** nächste Aufgabe in `reihe`; ihre Länge, wenn nach der letzten Rückmeldung nur noch „Weiter“ fehlte */
  pos: number;
  versuche: number[];
  urteile: (Urteil | null)[];
  abgeschlossen: boolean[];
  uebersprungen: boolean[];
};

const kennungen = new WeakMap<readonly Aufgabe[], string>();
/** Fingerabdruck der gespielten Aufgaben: ändert sich mit dem Paket und mit „Hörübungen aus“ bzw. „Sprechübungen aus“. */
function kennungVon(aufgaben: readonly Aufgabe[]): string {
  let k = kennungen.get(aufgaben);
  if (!k) {
    const text = JSON.stringify(aufgaben);
    k = `${text.length}.${saatAus(text)}`;
    kennungen.set(aufgaben, k);
  }
  return k;
}

/** Was zum Weitermachen nötig ist; `null` vor der ersten Antwort und nach dem Ende. */
export function standVon(s: Sitzung): SitzungsStand | null {
  // Die Rückmeldung ist gelesen, bewertet wurde schon beim Prüfen: weiter geht es mit der nächsten Aufgabe
  const pos = s.phase === 'rueckmeldung' ? s.pos + 1 : s.pos;
  if (s.phase === 'fertig' || pos < 1) return null;
  const { reihe, versuche, erstesUrteil: urteile, abgeschlossen, uebersprungen } = s;
  return { kennung: kennungVon(s.aufgaben), reihe, pos, versuche, urteile, abgeschlossen, uebersprungen };
}

const liste = <T>(x: unknown, n: number, gut: (y: unknown) => y is T): x is T[] => Array.isArray(x) && x.length === n && x.every(gut);
const istZahl =
  (bis: number) =>
  (y: unknown): y is number =>
    Number.isInteger(y) && (y as number) >= 0 && (y as number) <= bis;
const istJa = (y: unknown): y is boolean => typeof y === 'boolean';
const istUrteil = (y: unknown): y is Urteil | null => y === null || y === 'richtig' || y === 'tippfehler' || y === 'falsch';

/**
 * Eine unterbrochene Lektion wieder aufnehmen: `frisch` ist die gerade geladene. Passt der Stand nicht ganz dazu (anderes
 * Paket, andere Übungen, beschädigt), beginnt sie neu (`null`). Jede Aufgabe vor `pos` muss einen Versuch haben oder
 * übersprungen sein, sonst würde sie ein zweites Mal gewertet.
 */
export function setzeFort(frisch: Sitzung, stand: SitzungsStand): Sitzung | null {
  const n = frisch.aufgaben.length;
  const { reihe, pos, versuche, urteile, abgeschlossen, uebersprungen } = stand;
  if (
    stand.kennung !== kennungVon(frisch.aufgaben) ||
    !Array.isArray(reihe) ||
    !liste(reihe, reihe.length, istZahl(n - 1)) ||
    !istZahl(reihe.length)(pos) ||
    pos < 1 ||
    !liste(versuche, n, istZahl(WEITERE_VERSUCHE + 1)) ||
    !liste(urteile, n, istUrteil) ||
    !liste(abgeschlossen, n, istJa) ||
    !liste(uebersprungen, n, istJa) ||
    reihe.slice(0, pos).some((i) => !versuche[i] && !uebersprungen[i]) ||
    urteile.some((u, i) => (u === null) !== (versuche[i] === 0))
  )
    return null;
  return { ...frisch, reihe, pos, versuche, erstesUrteil: urteile, abgeschlossen, uebersprungen };
}

/** Wieder aufgenommen nach der letzten Rückmeldung: Es fehlt nur noch „Weiter“, dann entstehen `lektion` und `xp` (einmal). */
export function beende(s: Sitzung): Schritt {
  return s.phase === 'frage' && s.pos >= s.reihe.length ? weiterAb(s, s.pos) : { sitzung: s, ereignisse: [] };
}

/** Stellen für einen Halt: gleiche Stücke von etwa acht Aufgaben, unter vierzehn keiner. */
export function haltepunkte(anzahl: number): number[] {
  if (anzahl < 14) return [];
  const stuecke = Math.max(2, Math.round(anzahl / 8));
  return Array.from({ length: stuecke - 1 }, (_, i) => Math.round(((i + 1) * anzahl) / stuecke));
}

/** So viele Aufgaben sind durch, wenn die Lektion gerade an einem Halt steht (im ersten Durchgang), sonst `null`. */
export function haelt(s: Sitzung): number | null {
  const a = aktuell(s);
  if (!a || a.wiederholung || s.phase !== 'frage') return null;
  const vorher = s.reihe[s.pos - 1] ?? a.index;
  return haltepunkte(s.aufgaben.length).some((h) => vorher < h && h <= a.index) ? a.index : null;
}
