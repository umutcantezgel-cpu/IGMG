import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { type Stand, standVon, type Zeitraum } from '@/lib/termine/stand';

/** Was jemand zu einer Stunde tun darf; der Server prüft das Recht und liefert nur Erlaubtes. */
export type Handlung = {
  art: 'abmelden' | 'anwesenheit';
  href: string;
  text: string;
  /** Zusatz nur für Screenreader */
  zu?: string;
  /** Name des Kindes für seinen Stern */
  kind?: string;
};

/**
 * Eine Zeile von „Was ansteht“, wie der Server sie liefert: alle Zeiten, der Ort, die erlaubten Handlungen und was schon eingetragen
 * ist. Der Browser wählt nur aus, was davon gerade dasteht.
 */
export type Anstehend = {
  schluessel: string;
  /** Kalendertag „JJJJ-MM-TT“ und wie er dasteht: „23.12.“, „Mittwoch“ */
  datum: string;
  wann: string;
  wochentag: string;
  titel: string;
  /** Uhrzeit und Zusatz hinter dem Tag */
  einzelheit: string;
  href: string;
  /** Beginn und Ende; null, wenn nur der Tag bekannt ist */
  zeitraum: Zeitraum | null;
  ganztaegig?: boolean;
  /** „16:00“ und „17:30“ */
  beginn?: string;
  ende?: string;
  ort?: string;
  /** Eigene Kinder, für die der Termin gilt; `eingetragen`: ihre Anwesenheit, wenn die Lehrkraft sie erfasst hat */
  kinder?: { name: string; vorname: string; eingetragen?: string }[];
  handlungen?: Handlung[];
  /** Erfasste Anwesenheit für die Lehrkraft („Anwesenheit: 8 eingetragen“) */
  eingetragen?: string;
};

export type Zeilenworte = { heute: string; ort: string; stand: Record<Stand, string>; kurz: Record<Exclude<Stand, 'heute'>, string> };
export type Anstehendes = { zeilen: Anstehend[]; worte: Zeilenworte; /** Zeit des Servers beim Rendern (ms) */ jetzt: number };

/** `spaeter`: an einem anderen Tag */
export type Zeilenstand = Stand | 'spaeter';
export type Zeile = { zeile: Anstehend; stand: Zeilenstand };

/** Stand einer Zeile; null, wenn ihr Tag vorüber ist. */
export function zeilenstand({ zeitraum, ganztaegig, datum }: Anstehend, jetzt: number): Zeilenstand | null {
  if (!zeitraum) {
    const heute = berlinerDatum(new Date(jetzt));
    return datum === heute ? 'heute' : datum > heute ? 'spaeter' : null;
  }
  return standVon(jetzt, zeitraum, ganztaegig) ?? (jetzt < zeitraum.von ? 'spaeter' : null);
}

/**
 * Reihenfolge der Zeilen: Oben steht, was heute noch kommt oder gerade läuft, sonst der nächste Termin, das Eigene vor dem der Gemeinde (so
 * ordnet der Server). Darunter geht es nach Datum und Uhrzeit weiter.
 */
export function tagesfolge(zeilen: readonly Anstehend[], jetzt: number): Zeile[] {
  const da = zeilen.flatMap((zeile) => {
    const stand = zeilenstand(zeile, jetzt);
    return stand ? [{ zeile, stand }] : [];
  });
  const heute = da.findIndex((x) => x.stand !== 'vorbei' && x.stand !== 'spaeter' && !x.zeile.ganztaegig);
  const oben = heute >= 0 ? heute : da.findIndex((x) => x.stand !== 'vorbei');
  const rest = da.filter((_, i) => i !== Math.max(0, oben));
  const wann = ({ zeile }: Zeile) => `${zeile.datum} ${zeile.beginn ?? ''}`;
  return [...da.slice(Math.max(0, oben), Math.max(0, oben) + 1), ...rest.toSorted((a, b) => wann(a).localeCompare(wann(b)))];
}

/**
 * Die ersten `platz` Zeilen (nach Datum und Uhrzeit geordnet). Sind an einem langen Tag schon so viele vorbei, rückt der Ausschnitt nach:
 * Eine Zeile, die läuft oder noch kommt, ist immer dabei.
 */
export function ausschnitt<Z extends Pick<Anstehend, 'zeitraum'>>(zeilen: readonly Z[], jetzt: number, platz: number): Z[] {
  const offen = zeilen.findIndex(({ zeitraum }) => !zeitraum || zeitraum.bis === null || zeitraum.bis > jetzt);
  const ab = Math.max(0, offen - platz + 1);
  return zeilen.slice(ab, ab + platz);
}

/** So früh stehen Ort und „Anwesenheit öffnen“ da */
const VORLAUF = 60 * 60_000;

/** Steht der Beginn kurz bevor oder läuft der Termin schon? */
export function istNah({ zeile, stand }: Zeile, jetzt: number): boolean {
  if (stand === 'laeuft' || stand === 'begonnen') return true;
  return stand === 'heute' && zeile.zeitraum !== null && !zeile.ganztaegig && jetzt >= zeile.zeitraum.von - VORLAUF;
}

/**
 * Die Handlungen, die gerade helfen: abmelden den ganzen Tag bis zum Beginn (Kinder werden morgens krank, nicht erst kurz vorher);
 * Anwesenheit von kurz vor dem Beginn an, nach dem Ende nur noch, solange nichts eingetragen ist.
 */
export function handlungenJetzt(z: Zeile, jetzt: number): Handlung[] {
  return (z.zeile.handlungen ?? []).filter(({ art }) =>
    art === 'abmelden' ? z.stand === 'heute' : istNah(z, jetzt) || (z.stand === 'vorbei' && !z.zeile.eingetragen),
  );
}

/** Wie viel eines laufenden Termins vergangen ist (0 … 1), in ganzen Minuten; ohne Ende null. */
export function vergangen({ zeile: { zeitraum }, stand }: Zeile, jetzt: number): number | null {
  if (stand !== 'laeuft' || !zeitraum || zeitraum.bis === null) return null;
  const minuten = (ms: number) => Math.floor(ms / 60_000);
  return minuten(jetzt - zeitraum.von) / Math.max(1, minuten(zeitraum.bis - zeitraum.von));
}
