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
  /** Abmelden: das Kind und der Termin, für die Aktion auf dem Server */
  kindId?: string;
};

/** Ein Kind in seiner Stunde; `eingetragen`: seine Anwesenheit, wenn die Lehrkraft sie erfasst hat */
export type Stundenkind = { name: string; vorname: string; eingetragen?: string };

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
  /** Eigene Kinder, für die der Termin gilt */
  kinder?: Stundenkind[];
  /** Eigene Kinder, die für diesen Tag schon abgemeldet sind */
  abgemeldet?: Stundenkind[];
  /** Stunde der Kinder: Termin für die Abmeldung */
  termin?: string;
  /** Weg zur Lehrkraft: der Elternkanal dieser Gruppe, wenn das Konto ihn lesen darf */
  kanal?: string;
  /** Was die Klasse in dieser Stunde lernt: nur die Titel der eingeplanten Stufen */
  dran?: string[];
  handlungen?: Handlung[];
  /** Erfasste Anwesenheit für die Lehrkraft („Anwesenheit: 8 eingetragen“) */
  eingetragen?: string;
  /** Veranstaltung der Gemeinde, keine eigene Stunde: Ist sie vorbei, steht sie nicht mehr da */
  gemeinde?: true;
};

export type Zeilenworte = {
  heute: string;
  ort: string;
  abgemeldet: string;
  /** „Heute gewesen“ vor den Stunden, die vorbei sind */
  gewesen: string;
  stand: Record<Exclude<Stand, 'vorbei'>, string>;
  kurz: Record<Exclude<Stand, 'heute' | 'vorbei'>, string>;
};

/**
 * Umschlag eines Elternkanals im Samstagsbrett: wann zuletzt jemand anderes geschrieben hat – nie was und nie wer (ADR 0034). Mit mehreren
 * Kanälen steht die Gruppe dabei. `kennung`: Name im Gerätespeicher, der sagt, bis wann auf diesem Gerät gelesen wurde.
 */
export type Brief = {
  kennung: string;
  href: string;
  gruppe?: string;
  letzte: number;
  /** „19:00“ und „23.12.“ in Berliner Zeit */
  uhr: string;
  tag: string;
};
export type Brettworte = {
  dran: string;
  /** „Neues im Elternkanal“ und „Elternkanal“ */
  neu: string;
  kanal: string;
  zuletzt: string;
  heute: string;
  gestern: string;
};
export type Brett = { briefe: Brief[]; worte: Brettworte };

/** Texte der Sternschalter, mit den Platzhaltern {namen} und {tag} */
export type Abmeldeworte = {
  /** Sprachgebiet für „Emre und Yunus“ */
  gebiet: string;
  hinweis: string;
  abgemeldet: string;
  warum: string;
  gruende: Record<'krank' | 'familie' | 'schule' | 'sonstiges', string>;
  senden: string;
  laeuft: string;
  eins: string;
  mehrere: string;
  nicht: string;
  doch: string;
  schreiben: string;
  /** Wer im Elternkanal mitliest */
  mitleser: string;
  /** Wann die Lehrkraft die Abmeldung sieht (Anwesenheitsliste, `anwesenheitsListe`) */
  gesehen: string;
  sagen: string;
  heute: string;
  morgen: string;
};

export type Anstehendes = {
  zeilen: Anstehend[];
  worte: Zeilenworte;
  /** Zeit des Servers beim Rendern (ms) */
  jetzt: number;
  /** Samstagsbrett der Eltern: „Dran ist“ und die Post */
  brett?: Brett;
  /** Eltern: Texte, um Kinder direkt an ihrem Stern abzumelden */
  abmelden?: Abmeldeworte;
};

/** `spaeter`: an einem anderen Tag */
export type Zeilenstand = Stand | 'spaeter';
export type Zeile = { zeile: Anstehend; stand: Zeilenstand };
/** Eine Zeile, die läuft oder noch kommt */
export type Kommend = Zeile & { stand: Exclude<Zeilenstand, 'vorbei'> };
export const kommtNoch = (z: Zeile): z is Kommend => z.stand !== 'vorbei';

/** Stand einer Zeile; null, wenn ihr Tag vorüber ist. */
export function zeilenstand({ zeitraum, ganztaegig, datum }: Anstehend, jetzt: number): Zeilenstand | null {
  if (!zeitraum) {
    const heute = berlinerDatum(new Date(jetzt));
    return datum === heute ? 'heute' : datum > heute ? 'spaeter' : null;
  }
  return standVon(jetzt, zeitraum, ganztaegig) ?? (jetzt < zeitraum.von ? 'spaeter' : null);
}

/**
 * Streng nach der Zeit (Welle 21, D6): was gerade läuft, dann das Nächste, dann der Rest; zur selben Zeit das Eigene vor dem der Gemeinde (so
 * ordnet der Server). Ganztägiges steht an seinem Tag nach den Uhrzeiten. Was heute schon vorbei ist, kommt ganz zum Schluss.
 */
export function tagesfolge(zeilen: readonly Anstehend[], jetzt: number): Zeile[] {
  const heute = berlinerDatum(new Date(jetzt));
  const da = zeilen.flatMap((zeile) => {
    const stand = zeilenstand(zeile, jetzt);
    return stand && !(stand === 'vorbei' && zeile.gemeinde) ? [{ zeile, stand }] : [];
  });
  // Mehrtägiges, das schon läuft, zählt zum heutigen Tag
  const wann = ({ zeile: { datum, beginn, ganztaegig } }: Zeile) =>
    `${datum < heute ? heute : datum} ${ganztaegig ? '~' : datum < heute ? '' : (beginn ?? '')}`;
  return da.toSorted((a, b) => Number(!kommtNoch(a)) - Number(!kommtNoch(b)) || (wann(a) < wann(b) ? -1 : wann(a) > wann(b) ? 1 : 0));
}

/** Läuft oder kommt noch; ohne Ende gilt der ganze Tag */
export const istOffen = ({ zeitraum }: Pick<Anstehend, 'zeitraum'>, jetzt: number) =>
  !zeitraum || zeitraum.bis === null || zeitraum.bis > jetzt;

/**
 * Was der Server mitgibt (nach Datum und Uhrzeit geordnet): die ersten `platz` Zeilen, die laufen oder noch kommen. Die von heute, die
 * schon vorbei sind, kosten keinen Platz – sie stehen als eine Zeile am Ende.
 */
export function ausschnitt<Z extends Pick<Anstehend, 'zeitraum'>>(zeilen: readonly Z[], jetzt: number, platz: number): Z[] {
  const kommend = new Set(zeilen.filter((z) => istOffen(z, jetzt)).slice(0, platz));
  return zeilen.filter((z) => !istOffen(z, jetzt) || kommend.has(z));
}

/** So früh stehen Ort und „Anwesenheit öffnen“ da */
const VORLAUF = 60 * 60_000;

/** Steht der Beginn kurz bevor oder läuft der Termin schon? */
export function istNah({ zeile, stand }: Zeile, jetzt: number): boolean {
  if (stand === 'laeuft' || stand === 'begonnen') return true;
  return stand === 'heute' && zeile.zeitraum !== null && !zeile.ganztaegig && jetzt >= zeile.zeitraum.von - VORLAUF;
}

/**
 * Die Handlungen, die gerade helfen: abmelden jederzeit bis zum Beginn (auch am Vorabend, nie für eine Stunde, die läuft oder vorbei ist);
 * Anwesenheit von kurz vor dem Beginn an, nach dem Ende nur noch, solange nichts eingetragen ist.
 */
export function handlungenJetzt(z: Zeile, jetzt: number): Handlung[] {
  return (z.zeile.handlungen ?? []).filter(({ art }) =>
    art === 'abmelden' ? z.stand === 'heute' || z.stand === 'spaeter' : istNah(z, jetzt) || (z.stand === 'vorbei' && !z.zeile.eingetragen),
  );
}

/**
 * In welchen Zeilen die Sterne der Kinder Schalter sind: in jeder Stunde, die heute noch kommt, und in der nächsten. Weiter hinten bleiben
 * sie Zeichen, sonst meldet jemand aus Versehen für die falsche Woche ab.
 */
export function schalterZeilen(folge: readonly Zeile[], jetzt: number): Set<string> {
  const offen = folge.filter((z) => handlungenJetzt(z, jetzt).some((h) => h.art === 'abmelden'));
  return new Set(offen.filter((z, i) => i === 0 || z.stand === 'heute').map((z) => z.zeile.schluessel));
}

/**
 * Wo die Sterne in der Fassung der Abmeldung stehen: in den Schalterzeilen und überall, wo schon ein Kind abgemeldet ist. Ist das letzte
 * Kind abgemeldet, ist die Zeile kein Schalter mehr – Bestätigung, Fokus und der Weg zur Lehrkraft müssen trotzdem stehen bleiben.
 */
export function mitAbmeldung({ zeile, stand }: Zeile, schalter: ReadonlySet<string>): boolean {
  return schalter.has(zeile.schluessel) || (!!zeile.abgemeldet?.length && stand !== 'vorbei');
}

/** Kalendertag in Berlin, verschoben um Tage; mittags gerechnet, damit die Zeitumstellung keinen Tag verschluckt */
const mittagsTag = (ms: number, tage: number) =>
  new Date(Date.parse(`${berlinerDatum(new Date(ms))}T12:00:00Z`) + tage * 86_400_000).toISOString().slice(0, 10);

/** Wie der Tag einer Stunde im Satz heißt: „heute“, „morgen“, „Samstag“ – ab einer Woche mit Datum */
export function tagwort({ datum, wochentag, wann }: Anstehend, jetzt: number, worte: Pick<Abmeldeworte, 'heute' | 'morgen'>): string {
  if (datum === mittagsTag(jetzt, 0)) return worte.heute;
  if (datum === mittagsTag(jetzt, 1)) return worte.morgen;
  return datum < mittagsTag(jetzt, 7) ? wochentag : `${wochentag}, ${wann}`;
}

/** Wann der letzte Brief kam: „heute 19:00“, „gestern 19:00“ oder „19.12.“ */
export function briefzeit({ letzte, uhr, tag }: Brief, jetzt: number, worte: Pick<Brettworte, 'heute' | 'gestern'>): string {
  const am = berlinerDatum(new Date(letzte));
  if (am === mittagsTag(jetzt, 0)) return `${worte.heute} ${uhr}`;
  return am === mittagsTag(jetzt, -1) ? `${worte.gestern} ${uhr}` : tag;
}

/** Wie viel eines laufenden Termins vergangen ist (0 … 1), in ganzen Minuten; ohne Ende null. */
export function vergangen({ zeile: { zeitraum }, stand }: Zeile, jetzt: number): number | null {
  if (stand !== 'laeuft' || !zeitraum || zeitraum.bis === null) return null;
  const minuten = (ms: number) => Math.floor(ms / 60_000);
  return minuten(jetzt - zeitraum.von) / Math.max(1, minuten(zeitraum.bis - zeitraum.von));
}
