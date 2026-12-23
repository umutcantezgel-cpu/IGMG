import { GEBETE, type Gebet, type GebetszeitTag } from '@/lib/gebetszeiten/typen';

/**
 * Liest Tag und Uhrzeit aus einem Satz, wie Menschen ihn schreiben: „Fr nach Asr“, „Sa 10–12“, „Cuma ikindiden sonra“ (Welle 19, D4).
 * Reine Funktion auf Deutsch und Türkisch, ohne Netz und ohne Sprachmodell. Sie rät nicht: Was zwei Lesarten hat, wird eine `Frage`
 * mit Antworten zum Antippen (`Wahl`), was fehlt, steht in `fehlt`. Gebetszeiten kommen fertig herein und werden nur nachgeschlagen.
 */

export type Gebetstag = GebetszeitTag & { vorlaeufig: boolean };
export type Kontext = {
  /** Heutiges Datum in Wetzlar, JJJJ-MM-TT */
  heute: string;
  /** Uhrzeit in Wetzlar, HH:MM; nur für den Hinweis „schon vorbei“ */
  jetzt?: string;
  gebete: readonly Gebetstag[];
  /** Eine eingefügte Nachricht kann älter sein: „morgen“ zählt dann ab `geschrieben`, ohne dieses Datum wird gefragt */
  nachricht?: { geschrieben?: string };
};
/** Antworten auf Fragen; sie gelten, bis der Satz sich ändert */
export type Wahl = {
  datum?: string;
  beginn?: string;
  gebet?: Gebet;
  versatz?: number;
  serie?: 'zweiwoechig' | 'monatlich';
  /** Der neue Tag passt nicht zur Wiederholung, die schon im Formular steht (fragt `Zeitzeile`, nicht der Satz) */
  bestand?: 'verlegen' | 'einmalig';
};
export type Serie = {
  art: 'woechentlich' | 'monatlich_wochentag' | 'taeglich';
  intervall: number;
  tage: Wochentagkuerzel[];
  position: number;
};
export type Wochentagkuerzel = 'MO' | 'TU' | 'WE' | 'TH' | 'FR' | 'SA' | 'SU';

export type Frage =
  | { art: 'tag'; grund: 'heute' | 'naechster' | 'jahr' | 'widerspruch' | 'mehrere' | 'relativ'; antworten: string[] }
  | { art: 'zeit'; grund: 'halbtag' | 'mehrere' | 'widerspruch'; antworten: string[] }
  | { art: 'gebet'; grund: 'welches'; antworten: Gebet[] }
  | { art: 'cuma'; grund: 'ende'; antworten: number[] }
  | { art: 'vor'; grund: 'abstand'; antworten: number[] }
  | { art: 'serie'; grund: 'zweiter'; antworten: ('zweiwoechig' | 'monatlich')[] };
export type Hinweis = 'vergangen' | 'gibtEsNicht' | 'umstellung' | 'gebetUnbekannt' | 'absage' | 'mitternacht';
export type Gebetsbezug = {
  name: Gebet;
  /** Minuten nach (+) oder vor (−) dem Gebet */
  versatz: number;
  /** Der Abstand stand im Satz; sonst bietet die Zeile +0, +10 und +20 an */
  genau: boolean;
  richtung: 'vor' | 'um' | 'nach';
  /** Uhrzeit des Gebets selbst; `null`, wenn für den Tag noch keine bekannt ist */
  uhr: string | null;
  vorlaeufig: boolean;
};
export type Lesung = {
  datum: string | null;
  beginn: string | null;
  ende: string | null;
  ganztaegig: boolean;
  gebet: Gebetsbezug | null;
  serie: Serie | null;
  fragen: Frage[];
  fehlt: ('tag' | 'zeit')[];
  hinweise: Hinweis[];
  /** Stellen im Text, die Tag und Zeit nennen; die Nachricht nimmt sie aus dem Titel heraus */
  stellen: [number, number][];
};

/* ---------- Kalender ohne Zeitzone: Tage sind Zeichenketten, gerechnet wird in UTC (keine Sommerzeit dazwischen) ---------- */

const zwei = (n: number) => String(n).padStart(2, '0');
const alsUtc = (d: string) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));
export const tagePlus = (d: string, n: number) => new Date(alsUtc(d) + n * 86_400_000).toISOString().slice(0, 10);
/** 0 = Sonntag … 6 = Samstag */
export const wochentagVon = (d: string) => new Date(alsUtc(d)).getUTCDay();
const abstand = (von: string, bis: string) => Math.round((alsUtc(bis) - alsUtc(von)) / 86_400_000);
/** Der nächste Monat, der diesen Tag hat (ab heute, höchstens `monate` weit) */
function tagImMonat(t: number, heute: string, monate: number): string | null {
  for (let i = 0; i < monate; i++) {
    const m = +heute.slice(5, 7) - 1 + i;
    const d = gueltig(+heute.slice(0, 4) + Math.floor(m / 12), (m % 12) + 1, t);
    if (d && d >= heute) return d;
  }
  return null;
}
function gueltig(j: number, m: number, t: number): string | null {
  const d = new Date(Date.UTC(j, m - 1, t));
  return d.getUTCFullYear() === j && d.getUTCMonth() === m - 1 && d.getUTCDate() === t ? `${j}-${zwei(m)}-${zwei(t)}` : null;
}
const alsUhr = (min: number) => `${zwei(Math.floor(min / 60))}:${zwei(min % 60)}`;
const alsMinuten = (uhr: string) => +uhr.slice(0, 2) * 60 + +uhr.slice(3, 5);
/** 02:00 bis 02:59 am letzten Sonntag im März gibt es nicht (EU-Sommerzeit) */
function faelltAus(datum: string, min: number): boolean {
  if (datum.slice(5, 7) !== '03' || min < 120 || min >= 180) return false;
  return wochentagVon(datum) === 0 && tagePlus(datum, 7).slice(5, 7) === '04';
}

/* ---------- Falten: jeder Buchstabe wird genau ein Zeichen, damit die Stellen im Text stimmen ---------- */

const FALTE: Record<string, string> = Object.fromEntries(
  ['aäâàá', 'cç', 'eéèê', 'gğ', 'iıİîí', 'oöôó', 'sşß', 'uüûú'].flatMap((g) => [...g].map((z) => [z, g[0]!])),
);
for (const [k, v] of Object.entries({ Ä: 'a', Â: 'a', Ç: 'c', Ğ: 'g', I: 'i', Î: 'i', Ö: 'o', Ş: 's', Ü: 'u', ẞ: 's' })) FALTE[k] = v;
for (const z of ['–', '—', '−', '‑', '‐']) FALTE[z] = '-';
for (const z of ['’', '‘', '`', '´', 'ʼ']) FALTE[z] = "'";
for (const z of ['\u00a0', '\u202f', '\u2009', '\t', '\r']) FALTE[z] = ' ';
export function falte(text: string): string {
  let aus = '';
  for (let i = 0; i < text.length; i++) {
    const z = text[i]!;
    const g = FALTE[z] ?? z.toLowerCase();
    aus += g.length === 1 ? g : z;
  }
  return aus;
}

/** Schon Gelesenes; steht für „hier ist nichts mehr“ */
const WEG = '\u0001';
/** Gelesener Tag bzw. gelesene Zeit; daran erkennt „10–12“, dass ein Tag davorsteht */
const TAG = '\u0002';

/* ---------- Wörter ---------- */

const MONATE: [RegExp, number][] = [
  [/^(?:jan|ocak)/, 1],
  [/^(?:feb|subat)/, 2],
  [/^(?:mar|maer|mrz)/, 3],
  [/^(?:apr|nisan)/, 4],
  [/^(?:mai|mayis)/, 5],
  [/^(?:jun|haz)/, 6],
  [/^(?:jul|tem)/, 7],
  [/^(?:aug|agu)/, 8],
  [/^(?:sep|eyl)/, 9],
  [/^(?:okt|eki)/, 10],
  [/^(?:nov|kas)/, 11],
  [/^(?:dez|ara)/, 12],
];
const MONAT =
  '(?:januar|jan|februar|feb|marz|maerz|mrz|april|apr|mai|juni|jun|juli|jul|august|aug|september|sept|sep|oktober|okt|november|nov|dezember|dez|' +
  "ocak|subat|mart|nisan|mayis|haziran|temmuz|agustos|eylul|ekim|kasim|aralik)(?:'?(?:ta|te|da|de|a|e|i|in|tan|dan|ya|ye))?";

const WOCHENTAG: [string, number][] = [
  ['montag', 1],
  ['dienstag', 2],
  ['mittwoch', 3],
  ['donnerstag', 4],
  ['freitag', 5],
  ['samstag', 6],
  ['sonnabend', 6],
  ['sonntag', 0],
  ['pazartesi', 1],
  ['carsamba', 3],
  ['persembe', 4],
  ['cumartesi', 6],
  ['cuma', 5],
  ['sali', 2],
  ['pazar', 0],
  ['pzt', 1],
  ['crs', 3],
  ['prs', 4],
  ['cmt', 6],
  ['cts', 6],
];
const KURZTAG: Record<string, number> = { mo: 1, di: 2, mi: 3, do: 4, fr: 5, sa: 6, so: 0 };
export const KUERZEL: readonly Wochentagkuerzel[] = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
/** Endungen an türkischen Tagen: cumaya, cumartesi günü, pazara, ayın son pazarı, cumaları */
const TR_ENDUNG = "(?:'?(?:ya|ye|yi|a|e|nin|si|sina|sinda|sindan|i|ina|inda|indan|dan|den|lari|leri))?(?:\\s(?:gunleri|gunu|gun))?";
/** Was nach „Fr“, „Sa“, „So“ stehen darf, damit es ein Tag ist und kein Wort („So findet …“) */
const NACH_KURZTAG =
  /^\.?,?(?:\s*(?:$|\n|\d|[-/&+(]|(?:um|ab|vor|nach|von|bis|den|am|abend|morgen|vormittag|nachmittag|fruh|mittag|und|zwischen|zum|gegen|ganztag|asr|dhuhr|maghrib|magrib|isha|ischa|fajr|ikindi|aksam|yatsi|ogle|halb|viertel)\b|[\u0001\u0002]))/;

const ZAHLWORT: Record<string, number> = {
  eins: 1,
  zwei: 2,
  drei: 3,
  vier: 4,
  funf: 5,
  sechs: 6,
  sieben: 7,
  acht: 8,
  neun: 9,
  zehn: 10,
  elf: 11,
  zwolf: 12,
  bir: 1,
  iki: 2,
  uc: 3,
  dort: 4,
  bes: 5,
  alti: 6,
  yedi: 7,
  sekiz: 8,
  dokuz: 9,
  on: 10,
  'on bir': 11,
  'on iki': 12,
};
const WORT_DE = 'eins|zwei|drei|vier|funf|sechs|sieben|acht|neun|zehn|elf|zwolf';
const WORT_TR = 'on\\sbir|on\\siki|iki|uc|dort|bes|alti|yedi|sekiz|dokuz|on';
const alsZahl = (s: string) => (/^\d/.test(s) ? parseInt(s, 10) : (ZAHLWORT[s] ?? NaN));

const DAUER =
  '(?:\\d{1,3}\\s?(?:minuten|minute|min\\.?|dakika|dk\\.?)|\\d(?:[.,]5)?\\s?(?:stunden|stunde|std\\.?|h|saat)|(?:einer?\\s|ner?\\s)?halben?\\s(?:stunde|std\\.?)|' +
  'einer?\\s(?:stunde|std\\.?|viertelstunde)|(?:drei)?viertelstunde|anderthalb\\sstunden|(?:zwei|drei)\\sstunden|(?:funf|zehn|funfzehn|zwanzig|dreisig)\\sminuten|' +
  'yarim\\ssaat|ceyrek(?:\\ssaat)?|bir\\sbucuk\\ssaat|bir\\ssaat|iki\\ssaat|(?:on\\sbes|kirk\\sbes|bes|on|yirmi|otuz)\\s(?:dakika|dk\\.?))';
function dauer(s: string): number {
  const zahl = /^(\d+)(?:[.,](5))?/.exec(s);
  if (zahl) return /min|dk|dakika/.test(s) ? +zahl[1]! : +zahl[1]! * 60 + (zahl[2] ? 30 : 0);
  if (/dreiviertel/.test(s)) return 45;
  if (/viertel|ceyrek/.test(s)) return 15;
  if (/anderthalb|bucuk/.test(s)) return 90;
  if (/halbe|yarim/.test(s)) return 30;
  const worte: [RegExp, number][] = [
    [/^(?:funfzehn|on\sbes)/, 15],
    [/^(?:funf|bes)/, 5],
    [/^kirk/, 45],
    [/^(?:zehn|on)/, 10],
    [/^(?:zwanzig|yirmi)/, 20],
    [/^(?:dreisig|otuz)/, 30],
    [/^(?:zwei|iki)/, 120],
    [/^drei/, 180],
  ];
  return worte.find(([r]) => r.test(s))?.[1] ?? 60;
}

const NAMAZ = '(?:\\s(?:namaz|ezan|vakti)[a-z]*)';
const GEBETSNAMEN: [Gebet | 'cuma', string][] = [
  ['cuma', `(?:freitagsgebet[a-z]*|jumm?u?'?ah?|dschumu?a|cuma${NAMAZ}|cumadan(?=\\s(?:sonra|once|hemen|evvel)))`],
  ['imsak', `(?:fajr|fadschr|fedschr|morgengebet[a-z]*|fruhgebet[a-z]*|sabah${NAMAZ}|imsak[a-z]*)`],
  ['gunes', '(?:sonnenaufgang[a-z]*|gunes(?:in)?\\sdogu[a-z]*|gundogumu[a-z]*)'],
  ['ogle', `(?:dhuhr|dhur|zuhr|duhr|dohr|mittagsgebet[a-z]*|ogle${NAMAZ})`],
  ['ikindi', `(?:assr|asr|nachmittagsgebet[a-z]*|ikindi[a-z]*${NAMAZ}?)`],
  [
    'aksam',
    `(?:maghrib|magrib|maghreb|abendgebet[a-z]*|aksam${NAMAZ}|aksamdan(?=\\s(?:sonra|once|hemen|evvel|\\d|yarim|bir|on|yirmi))|iftar[a-z]*)`,
  ],
  ['yatsi', `(?:ischaa|ischa|isha|nachtgebet[a-z]*|yatsi[a-z]*${NAMAZ}?)`],
];
const GEBETSENDE = "(?:[-\\s]?(?:gebets?|namaz[a-z]*|ezan[a-z]*))?(?:'?(?:dan|den|tan|ten|nin|in|de|da|te|ta|ye|ya))?";
const EIN_GEBET = `(?:${GEBETSNAMEN.map(([, q]) => q).join('|')})${GEBETSENDE}`;
/** Zwischen zwei Gebeten und nach „vor/nach“ meint auch das bloße „akşam“ oder „öğle“ das Gebet */
const AUCH_BLOSS = `(?:${EIN_GEBET}|aksam(?:la|dan|a|i)?|ogle(?:yle|den|ye)?)`;
function welchesGebet(s: string): Gebet | 'cuma' {
  const t = s.trim();
  return GEBETSNAMEN.find(([, q]) => new RegExp(`^${q}`).test(t))?.[0] ?? (t.startsWith('ogle') ? 'ogle' : 'aksam');
}

type Tagesteil = 'morgen' | 'mittag' | 'nachmittag' | 'abend' | 'nacht';
const TAGESTEILE: [RegExp, Tagesteil][] = [
  [/\bogleden\ssonra\b/g, 'nachmittag'],
  [/\b(?:ogleden\sonce|vormittags?|morgens|fruh|sabah(?:leyin|lari|i)?|(?:am\s)?morgen)\b/g, 'morgen'],
  [/\bnachmittags?\b/g, 'nachmittag'],
  [/\b(?:mittags?|oglen(?:leyin)?|ogleyin|ogle)\b/g, 'mittag'],
  [/\b(?:abends?|aksam(?:leyin|lari|ustu|i)?)\b/g, 'abend'],
  [/\b(?:nachts?|gece(?:si|leyin)?)\b/g, 'nacht'],
];
/** Mögliche Uhrzeiten in Minuten: eindeutig eine, sonst morgens und abends */
function lesarten(h: number, min: number, teil: Tagesteil | null, fest: boolean): number[] {
  if (h > 24 || min > 59 || (h === 24 && min > 0)) return [];
  if (h === 24) return [];
  const frueh = h * 60 + min;
  const spaet = frueh + 720;
  if (h > 12 || h === 0) return [frueh];
  if (teil === 'morgen') return [frueh];
  if (teil === 'mittag') return h <= 3 ? [spaet] : [frueh];
  if (teil === 'nachmittag') return h <= 7 ? [spaet] : [frueh];
  if (teil === 'abend') return h >= 4 && h <= 11 ? [spaet] : h === 12 ? [] : [frueh, spaet];
  if (teil === 'nacht') return h >= 8 && h <= 11 ? [spaet] : h === 12 ? [] : [frueh];
  // Ohne Tagesteil: „10 Uhr“ ist im Deutschen 10 Uhr, „um 7“ kann beides sein
  return fest || h >= 9 ? [frueh] : [frueh, spaet];
}

type Uhr = { lesarten: number[]; ende: number[] | null; stark: boolean; schwach: boolean; von: number; bis: number };
type Bezug = {
  name: Gebet | 'cuma' | null;
  richtung: 'vor' | 'um' | 'nach';
  versatz: number;
  genau: boolean;
  ende: Gebet | null;
  von: number;
  bis: number;
};
type Tagwort = {
  tag: number;
  modus: 'kommend' | 'naechster' | 'naechsteWoche' | 'uebernaechster' | null;
  plus: number;
  von: number;
  bis: number;
};

const GRUSS =
  /\b(?:(?:hayirli|iyi|nurlu|mubarek)\s(?:cuma|aksam|sabah|gece|gun|ramazan|bayram)(?:lar|ler)?[a-z]*|cuma(?:niz|miz)?\s?(?:mubarek)[a-z\s]{0,8}|gut(?:en|e)\s(?:morgen|abend|tag|nacht)|(?:schone[ns]?|gesegneten?|frohen?)\s(?:abend|tag|freitag|sonntag|samstag|morgen|wochenende|mittag)|jumu?'?ah?\smubarak)/g;
/** Zahlen, die keine Uhrzeit sind: Alter, Geld, Personen */
const KEINE_UHR =
  /\b(?:ab|von|fur|unter|uber|bis|zwischen)?\s?\d{1,4}(?:\s?(?:-|bis|und|ile)\s?\d{1,4})?(?:[.,]\d{2})?\s?(?:€|(?:euro|eur|tl|lira|jahr[a-z]*|yas[a-z]*|person[a-z]*|kisi[a-z]*|teilnehm[a-z]*|kinder|cocu[a-z]*|platz[a-z]*|plaetze|klasse|sinif[a-z]*|%|prozent|km|stuck|tane|adet)\b)|\bdauer[a-z]*:?\s(?:ca\.?\s|etwa\s)?\d+(?:[.,]\d)?\s?(?:h|std|stunden?|min[a-z]*)\b/g;

export function liesTermin(text: string, k: Kontext, wahl: Wahl = {}): Lesung {
  const roh = text.normalize('NFC');
  const f = falte(roh);
  const kurz = roh.trim().length <= 60 && !roh.trim().includes('\n');
  let rest = f;
  const stellen: [number, number][] = [];
  const decke = (von: number, bis: number, zeichen = WEG) => {
    rest = rest.slice(0, von) + zeichen.repeat(bis - von) + rest.slice(bis);
  };
  const nimm = (von: number, bis: number, zeichen = WEG) => {
    decke(von, bis, zeichen);
    stellen.push([von, bis]);
  };
  const jeder = (r: RegExp, tu: (m: RegExpExecArray) => void) => {
    const muster = new RegExp(r.source, r.flags.includes('g') ? r.flags : `${r.flags}g`);
    for (let m = muster.exec(rest); m; m = muster.exec(rest)) {
      if (!m[0]) muster.lastIndex++;
      else tu(m);
    }
  };
  const davor = (i: number, n = 40) => f.slice(Math.max(0, i - n), i);
  const danach = (i: number, n = 40) => f.slice(i, i + n);

  const l: Lesung = {
    datum: null,
    beginn: null,
    ende: null,
    ganztaegig: false,
    gebet: null,
    serie: null,
    fragen: [],
    fehlt: [],
    hinweise: [],
    stellen,
  };
  /** Zwischenstände, die erst am Ende zählen */
  const offen: { zahl: { datum: string; minuten: number[] } | null; endeUhr: number[] | null; endeGebet: Gebet | null } = {
    zahl: null,
    endeUhr: null,
    endeGebet: null,
  };
  const hinweis = (h: Hinweis) => {
    if (!l.hinweise.includes(h)) l.hinweise.push(h);
  };

  if (/\b(?:fallt\s(?:leider\s)?aus|abgesagt|findet\s(?:leider\s)?nicht\sstatt|iptal|ertelendi|yapilmayacak)/.test(f)) hinweis('absage');

  jeder(GRUSS, (m) => decke(m.index, m.index + m[0].length));
  jeder(KEINE_UHR, (m) => decke(m.index, m.index + m[0].length));

  /* ---- Gebete ---- */
  const bezuege: Bezug[] = [];
  const gebetAn = (m: RegExpExecArray, b: Omit<Bezug, 'von' | 'bis'>) => {
    bezuege.push({ ...b, von: m.index, bis: m.index + m[0].length });
    nimm(m.index, m.index + m[0].length);
  };
  const echt = (g: Gebet | 'cuma'): Gebet => (g === 'cuma' ? 'ogle' : g);
  // „zwischen Maghrib und Isha“, „akşamla yatsı arası“, „von Asr bis Maghrib“, „ikindiden akşama kadar“
  const VON_BIS = [
    `\\b(?:zwischen|von|ab)\\s(?:dem\\s)?(${AUCH_BLOSS})\\s?(?:und|bis|-)\\s?(?:zum\\s|dem\\s)?(${AUCH_BLOSS})(?![a-z])`,
    `\\b(${EIN_GEBET})\\s?(?:bis|-)\\s?(?:zum\\s)?(${AUCH_BLOSS})(?![a-z])`,
    `\\b(${AUCH_BLOSS})\\s?(?:ile|ve|-)?\\s?(${AUCH_BLOSS})\\s(?:arasi[a-z]*|kadar)`,
  ];
  for (const q of VON_BIS)
    jeder(new RegExp(q), (m) =>
      gebetAn(m, { name: welchesGebet(m[1]!), richtung: 'um', versatz: 0, genau: true, ende: echt(welchesGebet(m[2]!)) }),
    );
  // „30 Min. vor Maghrib“, „direkt nach dem Asr-Gebet“
  jeder(
    new RegExp(
      `\\b(?:(${DAUER})\\s)?(?:(?:direkt|gleich|kurz|unmittelbar|sofort)\\s)?(vor|nach|before|after)\\s(?:(?:dem|der|den|das)\\s)?(${AUCH_BLOSS})(?![a-z])`,
    ),
    (m) => {
      const richtung = m[2] === 'vor' || m[2] === 'before' ? 'vor' : 'nach';
      const min = m[1] ? dauer(m[1]) : 0;
      gebetAn(m, { name: welchesGebet(m[3]!), richtung, versatz: richtung === 'vor' ? -min : min, genau: Boolean(m[1]), ende: null });
    },
  );
  // „ikindiden yarım saat sonra“, „akşam namazından hemen sonra“, „yatsı sonrası“
  jeder(new RegExp(`\\b(${EIN_GEBET})\\s(?:(?:hemen|biraz)\\s)?(?:(${DAUER})\\s)?(sonra(?:si[a-z]*)?|once(?:si[a-z]*)?|evvel)\\b`), (m) => {
    const richtung = m[3]!.startsWith('sonra') ? 'nach' : 'vor';
    const min = m[2] ? dauer(m[2]) : 0;
    gebetAn(m, { name: welchesGebet(m[1]!), richtung, versatz: richtung === 'vor' ? -min : min, genau: Boolean(m[2]), ende: null });
  });
  // Ende: „bis Maghrib“, „yatsıya kadar“
  jeder(new RegExp(`(?:\\bbis\\s(?:zum\\s)?(${EIN_GEBET})(?![a-z])|\\b(${EIN_GEBET})\\skadar\\b)`), (m) => {
    offen.endeGebet = echt(welchesGebet((m[1] ?? m[2])!));
    nimm(m.index, m.index + m[0].length);
  });
  // „vor/nach dem Gebet“, „namazdan sonra“: welches Gebet?
  jeder(
    /\b(?:direkt\s|gleich\s|kurz\s)?(vor|nach)\sdem\s(?:gemeinsamen\s)?gebet\b|\bnamaz(?:dan|\s?)\s?(?:hemen\s)?(sonra|once)(?:si)?\b/,
    (m) =>
      gebetAn(m, {
        name: null,
        richtung: m[1] === 'vor' || m[2] === 'once' ? 'vor' : 'nach',
        versatz: 0,
        genau: false,
        ende: null,
      }),
  );
  // Das Gebet selbst: „zum Asr“, „yatsıda“, „iftar“
  jeder(new RegExp(`\\b(?:(?:zum|beim|um|ab|bei|mit)\\s(?:dem\\s)?)?(${EIN_GEBET})(?![a-z])`), (m) =>
    gebetAn(m, { name: welchesGebet(m[1]!), richtung: 'um', versatz: 0, genau: false, ende: null }),
  );

  /* ---- Tage ---- */
  const basis = k.nachricht?.geschrieben ?? k.heute;
  type Datum = { datum: string; frist: boolean; ohneJahr: string | null; von: number; bis: number };
  const daten: Datum[] = [];
  /** „Anmeldung bis 5.1.“ und „5 Ocak'a kadar“ nennen eine Frist, keinen Termin */
  const istFrist = (von: number, bis: number) =>
    (/\b(?:bis|spatestens|vor)(?:\s(?:zum|spatestens|den|dem|am))*\s$/.test(davor(von)) &&
      !/\u0002\s?bis(?:\s(?:zum|den|dem))?\s$/.test(rest.slice(Math.max(0, von - 20), von))) ||
    /^\s?(?:kadar\b|a\skadar|'?[a-z]{1,3}\skadar)/.test(danach(bis));
  const datumAn = (von: number, bis: number, t: number, m: number, jahr: string | undefined) => {
    const frist = istFrist(von, bis);
    if (jahr) {
      const d = gueltig(jahr.length === 2 ? 2000 + +jahr : +jahr, m, t);
      if (d) daten.push({ datum: d, frist, ohneJahr: null, von, bis });
      else hinweis('gibtEsNicht');
      nimm(von, bis, TAG);
      return;
    }
    // Ohne Jahr gilt der nächste solche Tag; liegt der letzte erst kurz zurück, wird gefragt
    const j = +k.heute.slice(0, 4);
    const dieses = gueltig(j, m, t);
    const treffer = [dieses, gueltig(j + 1, m, t), gueltig(j + 2, m, t)].find((d) => d && d >= k.heute) ?? null;
    if (!treffer) {
      if (m < 1 || m > 12 || t < 1) return; // „um 10.30.“ ist kein Datum
      hinweis('gibtEsNicht');
      nimm(von, bis, TAG);
      return;
    }
    const vorher = treffer === dieses ? gueltig(j - 1, m, t) : dieses;
    const knapp = vorher && abstand(vorher, k.heute) <= 60 ? vorher : null;
    daten.push({ datum: treffer, frist, ohneJahr: knapp, von, bis });
    nimm(von, bis, TAG);
  };
  const monatNr = (s: string) => MONATE.find(([r]) => r.test(s))?.[1] ?? 0;

  jeder(/(?<!\d)(20\d\d)-(\d\d)-(\d\d)(?!\d)/, (m) => datumAn(m.index, m.index + m[0].length, +m[3]!, +m[2]!, m[1]));
  // „10./11. Januar“, „10.–12.1.“, „10 ve 11 Ocak“: mehrere Tage
  jeder(
    new RegExp(
      `(?<![\\d.:])(\\d{1,2})\\.?\\s?(?:-|/|und|bis|ve|&|\\+)\\s?(\\d{1,2})\\.?\\s?(?:(${MONAT})\\b|(?<=\\.\\s?)(\\d{1,2})\\.)(?:\\s?(20\\d\\d))?`,
    ),
    (m) => {
      const monat = m[3] ? monatNr(m[3]) : +m[4]!;
      const ende = m.index + m[0].length;
      datumAn(m.index, ende, +m[1]!, monat, m[5]);
      datumAn(m.index, ende, +m[2]!, monat, m[5]);
    },
  );
  // „10. Januar 2027“, „10 Ocak Cumartesi“
  jeder(new RegExp(`(?<![\\d.:])(\\d{1,2})\\.?\\s?(${MONAT})\\b\\.?(?:\\s(20\\d\\d)(?!\\d))?`), (m) =>
    datumAn(m.index, m.index + m[0].length, +m[1]!, monatNr(m[2]!), m[3]),
  );
  // „10.1.“, „10.01.2027“, „10.1.27“, „10/01/2027“
  jeder(/(?<![\d.:])(\d{1,2})\.\s?(\d{1,2})\.(?:\s?(20\d\d)(?!\d)|(\d\d)(?![\d:]|\s?uhr))?/, (m) =>
    datumAn(m.index, m.index + m[0].length, +m[1]!, +m[2]!, m[3] ?? m[4]),
  );
  jeder(/(?<![\d./])(\d{1,2})\/(\d{1,2})(?:\/(20\d\d|\d\d))?(?![\d/])/, (m) =>
    datumAn(m.index, m.index + m[0].length, +m[1]!, +m[2]!, m[3]),
  );
  // „am 10.1 um 18 Uhr“: Punkt am Ende vergessen; „um 10.30“ und „10.30 Uhr“ sind Uhrzeiten
  jeder(/(?<![\d.:])(\d{1,2})\.(\d{1,2})(?![\d.:]|\s?(?:uhr|h\b|-\s?\d|bis\s\d))/, (m) => {
    if (+m[2]! < 1 || +m[2]! > 12 || +m[1]! < 1 || +m[1]! > 31) return;
    if (/\b(?:um|ab|gegen|saat|bis|von|ca\.?)\s$/.test(davor(m.index)) || /^'?(?:de|da|te|ta)\b/.test(danach(m.index + m[0].length)))
      return;
    // „Samstag 10.10“: nur dann ein Datum, wenn der 10.10. ein Samstag ist
    const vorn = new RegExp(`(?:(${WOCHENTAG.map(([w]) => w).join('|')})|\\b(mo|di|mi|do|fr|sa|so))\\.?,?\\s$`).exec(davor(m.index));
    if (vorn && m[2]!.length === 2) {
      const tag = vorn[1] ? WOCHENTAG.find(([w]) => w === vorn[1])![1] : KURZTAG[vorn[2]!];
      const j = +k.heute.slice(0, 4);
      const d = [gueltig(j, +m[2]!, +m[1]!), gueltig(j + 1, +m[2]!, +m[1]!)].find((x) => x && x >= k.heute);
      if (!d || wochentagVon(d) !== tag) return;
    }
    datumAn(m.index, m.index + m[0].length, +m[1]!, +m[2]!, undefined);
  });
  // „am 10. um 14 Uhr“, „Samstag, den 10.“, „ayın 10'u“: nur der Tag im Monat
  jeder(
    /(?:(?:\bam|(?:tag|woch|abend|\b(?:mo|di|mi|do|fr|sa|so)\.?),?(?:\sden)?)\s(\d{1,2})\.(?=\s*(?:$|\n|[,;:()!-]|(?:um|ab|von|nach|vor|zum|im|saat|findet|gibt|ist|haben|laden|abends|vormittags|nachmittags)\b|\u0001))|\bayin\s(\d{1,2})'?[a-z]{0,5})/,
    (m) => {
      const t = +(m[1] ?? m[2])!;
      const von = m.index + m[0].search(/\d/);
      const bis = m.index + m[0].length;
      const d = tagImMonat(t, k.heute, 3);
      if (!d) return;
      daten.push({ datum: d, frist: istFrist(von, bis), ohneJahr: null, von, bis });
      nimm(m[1] && !m[0].startsWith('am') ? von : m.index, bis, TAG);
    },
  );

  /** Tage, die sich aus dem Heute ergeben: heute, morgen, in 3 Tagen */
  const relativ: { datum: string; unsicher: boolean; woche: boolean }[] = [];
  const relativAn = (m: RegExpExecArray, n: number, unsicher = Boolean(k.nachricht) && !k.nachricht?.geschrieben) => {
    relativ.push({ datum: tagePlus(basis, n), unsicher, woche: /woche|hafta\s/.test(m[0]) && !/heute|morgen|bugun|yarin/.test(m[0]) });
    nimm(m.index, m.index + m[0].length, TAG);
  };
  const anzahl = (s: string) => (/^(?:einer?|bir)$/.test(s) ? 1 : alsZahl(s));
  const ZAHL = '(\\d{1,2}|einer?|zwei|drei|vier|bir|iki|uc|dort)';
  jeder(new RegExp(`\\b(heute|morgen|bugun|yarin)\\s(?:in\\s${ZAHL}\\s(?:wochen?)|haftaya)\\b`), (m) =>
    relativAn(m, (m[1] === 'morgen' || m[1] === 'yarin' ? 1 : 0) + 7 * anzahl(m[2] ?? 'bir')),
  );
  jeder(new RegExp(`\\bhaftaya\\sbugun\\b`), (m) => relativAn(m, 7));
  jeder(new RegExp(`(?<!(?:tag|woch|abend)\\s)\\bin\\s${ZAHL}\\s(tag|woche)(?:en|n)?\\b`), (m) =>
    relativAn(m, anzahl(m[1]!) * (m[2] === 'woche' ? 7 : 1)),
  );
  jeder(new RegExp(`\\b${ZAHL}\\s(gun|hafta)\\ssonra\\b`), (m) => relativAn(m, anzahl(m[1]!) * (m[2] === 'hafta' ? 7 : 1)));
  jeder(/\b(?:ubermorgen|uebermorgen|obur\sgun)\b/, (m) => relativAn(m, 2));
  jeder(/\b(?:heute|bugun|bu(?=\s(?:aksam|gece|sabah|ogle|\u0001)))\b/, (m) => relativAn(m, 0));
  jeder(/\byarin\b/, (m) => relativAn(m, 1));
  jeder(/\bmorgen\b/, (m) => {
    // „Samstag Morgen“, „heute Morgen“, „am Morgen“ meinen die Tageszeit
    if (/(?:tag|abend|woch|heute|\b(?:am|jeden|den|mo|di|mi|do|fr|sa|so)\.?)\s?$/.test(davor(m.index, 12))) return;
    relativAn(m, 1);
  });

  const tagworte: Tagwort[] = [];
  let serie: Serie | null = null;
  const serienTage = new Set<number>();
  let position = 0;
  let letzterSerientag = 0;
  let intervall = /\b(?:alle\s(?:2|zwei)\swochen|14[-\s]?tagig|zweiwochentlich|(?:iki|2)\shaftada\sbir|on\sbes\sgunde\sbir)\b/.test(f)
    ? 2
    : 1;
  const jedeWoche = /\b(?:jede\swoche|wochentlich|her\shafta|alle\s(?:2|zwei)\swochen|zweiwochentlich|(?:iki|2)\shaftada\sbir)\b/.test(f);
  jeder(/\b(?:jede\swoche|wochentlich|her\shafta|alle\s(?:2|zwei)\swochen|(?:iki|2)\shaftada\sbir)\b/, (m) =>
    nimm(m.index, m.index + m[0].length),
  );
  const POSITION: [RegExp, number][] = [
    [/(?:\b1\.|\bersten?r?|\bilk|\bbirinci)\s$/, 1],
    [/(?:\b2\.|\bzweiten?r?|\bikinci)\s$/, 2],
    [/(?:\b3\.|\bdritten?r?|\bucuncu)\s$/, 3],
    [/(?:\b4\.|\bvierten?r?|\bdorduncu)\s$/, 4],
    [/(?:\bletzten?r?|\bson)\s$/, -1],
  ];
  let zweiterUnklar = false;
  const tagAn = (von: number, bis: number, tag: number, wort: string) => {
    const v = davor(von);
    const n = danach(bis);
    const frist = istFrist(von, bis);
    let ab = von;
    const zurueck = (r: RegExp) => {
      const m = r.exec(v);
      if (!m) return false;
      ab = Math.min(ab, von - m[0].length);
      return true;
    };
    const pos = POSITION.find(([r]) => r.test(v))?.[1] ?? 0;
    const imMonat = /^\s(?:im|des|jeden|eines)\s(?:jeden\s)?monats?\b/.exec(n);
    const vielemale = /(?:tags|wochs|abends|lari|leri)$/.test(wort);
    const jeden =
      zurueck(/\b(?:jeden?|jeweils|immer|her)\s(?:(?:am)\s)?(?:(?:\d\.|[a-z]+)\s)?$/) &&
      /\b(?:jeden?|jeweils|immer|her)\s/.test(v.slice(-24));
    if (pos && (jeden || imMonat || /\bayin\s\S+\s$/.test(v))) {
      zurueck(/(?:\bher\s)?\bayin\s\S+\s$/);
      if (pos === 2 && jeden && !imMonat) zweiterUnklar = true;
      position = pos;
      serienTage.add(tag);
      nimm(ab, bis + (imMonat?.[0].length ?? 0), TAG);
      return;
    }
    // Auch „jeden Montag und Mittwoch“ und „Mo und Mi, jede Woche“
    const mitVorigem = serienTage.size > 0 && /\u0002(?:,|\s?(?:und|ve|bis|-|\+|&))\s?$/.test(rest.slice(Math.max(0, von - 8), von));
    if ((jeden && !frist) || vielemale || (jedeWoche && !frist) || mitVorigem) {
      // „montags bis freitags“ meint alle Tage dazwischen
      if (mitVorigem && /(?:bis|-)\s?$/.test(v)) for (let t = letzterSerientag; t !== tag; t = (t + 1) % 7) serienTage.add(t);
      letzterSerientag = tag;
      serienTage.add(tag);
      nimm(ab, bis, TAG);
      return;
    }
    if (/\b(?:letzten?r?|vergangenen?r?|gecen)\s$/.test(v)) {
      decke(von, bis);
      return;
    }
    let modus: Tagwort['modus'] = null;
    if (
      zurueck(/\b(?:nachste|naechste|kommende|gelecek|onumuzdeki|haftaya)\s?(?:woche|hafta)?(?:\sam)?\s$/) &&
      /\b(?:woche|hafta|haftaya)(?:\sam)?\s$/.test(v)
    )
      modus = 'naechsteWoche';
    else if (zurueck(/\b(?:ubernachsten?r?|uebernaechsten?r?)\s$/)) modus = 'uebernaechster';
    else if (zurueck(/\b(?:am\s)?(?:nachsten?r?|naechsten?r?|gelecek|sonraki)\s$/)) modus = 'naechster';
    else if (zurueck(/\b(?:am\s)?(?:kommenden?r?|diesen?r?|onumuzdeki|bu)\s(?:(?:woche|hafta)\s)?$/)) modus = 'kommend';
    let bisHier = bis;
    let plus = 0;
    const woche = /^\s(?:nachster?|naechster?|kommender?)\swoche\b|^\shaftaya\b/.exec(n);
    if (woche) {
      modus = 'naechsteWoche';
      bisHier += woche[0].length;
    }
    const inWochen = new RegExp(`^\\sin\\s${ZAHL}\\swochen?\\b`).exec(n);
    if (inWochen) {
      plus = 7 * anzahl(inWochen[1]!);
      bisHier += inWochen[0].length;
    }
    if (!frist) tagworte.push({ tag, modus, plus, von: ab, bis: bisHier });
    nimm(ab, bisHier, TAG);
  };
  jeder(
    new RegExp(`\\b(${WOCHENTAG.map(([w]) => w).join('|')})(s|${TR_ENDUNG})(?=\\b|abend|nachmittag|vormittag|morgen|mittag|nacht|fruh)`),
    (m) => tagAn(m.index, m.index + m[0].length, WOCHENTAG.find(([w]) => w === m[1])![1], m[0]),
  );
  jeder(/\b(mo|di|mi|do|fr|sa|so)\b\.?/, (m) => {
    const wort = roh.slice(m.index, m.index + 2);
    const n = rest.slice(m.index + 2, m.index + 24);
    // „Die Mi-Gruppe“ nennt keinen Termin, „Mo-Fr“ schon
    if (/^-(?!(?:mo|di|mi|do|fr|sa|so)\b)[a-z]/.test(n)) return;
    if (!NACH_KURZTAG.test(n) && !(kurz && /^[A-Z]/.test(wort) && m[1] !== 'so')) return;
    // „so gegen 10“: klein geschrieben ist es nur ganz am Anfang ein Tag, „So um 10“ mitten im Satz nie
    if (m[1] === 'so' && (/^\s?(?:um|gegen|von)?\s?gegen/.test(n) || (/^s/.test(wort) && !(kurz && !davor(m.index).trim())))) return;
    if (/^[a-z]/.test(wort) && !kurz) return;
    tagAn(m.index, m.index + m[0].length, KURZTAG[m[1]!]!, m[1]!);
  });
  let wochenende = false;
  jeder(/\b(?:am\s)?(?:(?:nachsten|naechsten|kommenden|diesen?|bu)\s)?(?:wochenende|hafta\ssonu)\b/, (m) => {
    wochenende = true;
    nimm(m.index, m.index + m[0].length, TAG);
  });
  const taeglich = /\b(?:taglich|taeglich|jeden\stag|her\sgun)\b/.test(f);
  jeder(/\b(?:taglich|taeglich|jeden\stag|her\sgun)\b/, (m) => nimm(m.index, m.index + m[0].length));

  if (serienTage.size) {
    const tage = [...serienTage].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
    if (position && zweiterUnklar && !wahl.serie)
      l.fragen.push({ art: 'serie', grund: 'zweiter', antworten: ['zweiwoechig', 'monatlich'] });
    if (position && zweiterUnklar && wahl.serie === 'zweiwoechig') {
      position = 0;
      intervall = 2;
    }
    serie =
      position !== 0
        ? { art: 'monatlich_wochentag', intervall: 1, tage: [], position }
        : { art: 'woechentlich', intervall, tage: tage.map((t) => KUERZEL[t]!), position: 1 };
  } else if (taeglich) serie = { art: 'taeglich', intervall: 1, tage: [], position: 1 };
  l.serie = serie;

  /* ---- Uhrzeiten ---- */
  const teile: { teil: Tagesteil; von: number; bis: number }[] = [];
  for (const [r, teil] of TAGESTEILE)
    jeder(r, (m) => {
      teile.push({ teil, von: m.index, bis: m.index + m[0].length });
      nimm(m.index, m.index + m[0].length, TAG);
    });
  /** Der Tagesteil derselben Zeile, der am nächsten steht */
  const teilBei = (i: number): Tagesteil | null => {
    const nah = teile
      .filter((t) => !f.slice(Math.min(t.bis, i), Math.max(t.von, i)).includes('\n') && (kurz || Math.abs(t.von - i) < 28))
      .sort((a, b) => Math.abs(a.von - i) - Math.abs(b.von - i));
    return nah[0]?.teil ?? null;
  };
  if (/\b(?:ganztagig|ganztaegig|den\sganzen\stag|ganzer\stag|(?:butun|tum)\sgun)\b/.test(rest)) {
    l.ganztaegig = true;
    jeder(/\b(?:ganztagig|ganztaegig|den\sganzen\stag|ganzer\stag|(?:butun|tum)\sgun)\b/, (m) => nimm(m.index, m.index + m[0].length));
  }

  const uhren: Uhr[] = [];
  const nachTag = (i: number) => /\u0002[\s,.:(-]*$/.test(rest.slice(Math.max(0, i - 6), i));
  const STARK =
    /\b(?:beginn|start|anfang|los\sgeht(?:'?s|\ses)?|startet|beginnt|baslangic|baslama(?:\ssaati)?|basliyor|baslar)[\s:]*(?:ist\s|ca\.?\s|um\s|ab\s|von\s|saat\s)*$/;
  const SCHWACH =
    /\b(?:einlass|treffpunkt|treffen|aufbau|abfahrt|ankunft|kapi(?:lar)?(?:\sacilis[a-z]*)?|toplanma|bulusma|kahvalti|essen)[\s:]*(?:ist\s|ca\.?\s|um\s|ab\s|von\s|saat\s)*$/;
  const uhrAn = (von: number, bis: number, zeiten: number[], ende: number[] | null) => {
    const ziffer =
      von +
      Math.max(
        0,
        f.slice(von, bis).search(/\d|\b(?:halb|viertel|dreiviertel|eins|zwei|drei|vier|funf|sechs|sieben|acht|neun|zehn|elf|zwolf)/),
      );
    nimm(von, bis);
    if (!zeiten.length) {
      hinweis(/24|12/.test(f.slice(von, bis)) ? 'mitternacht' : 'gibtEsNicht');
      return;
    }
    const v = davor(ziffer);
    uhren.push({ lesarten: zeiten, ende, stark: STARK.test(v), schwach: SCHWACH.test(v), von, bis });
  };
  const fest = (h: string, min: string | undefined, uhr: string | undefined) => h.length === 2 || (Boolean(min) && Boolean(uhr));

  // Spannen: „10–12“, „von 14 bis 17 Uhr“, „18.00-20.00“, „10 ile 12 arası“, „14'ten 17'ye kadar“
  jeder(
    /(?<![\d.,:/])(?:\b(von|zwischen|ab|um|saat)\s)?(?<!\d)(\d{1,2})(?:[:.](\d\d))?\s?(uhr|h\b)?('?(?:dan|den|tan|ten)\b)?\s?(-|bis(?:\sca\.?)?|und|ile|ve|ila|(?<=(?:dan|den|tan|ten)\s))\s?(\d{1,2})(?:[:.](\d\d))?(?![\d:]|\.\d)\s?(uhr|h\b)?('?(?:ye|ya|e|a)\b)?(\s?(?:arasi[a-z]*|kadar))?/,
    (m) => {
      const [, vor, h1, m1, u1, von1, trenner, h2, m2, u2, , nach] = m;
      const klar = vor || von1 || m1 || m2 || u1 || u2 || nach || kurz || nachTag(m.index);
      if (!klar || (/^(?:und|ve)$/.test(trenner!) && !(vor === 'zwischen' || nach))) return;
      const teil = teilBei(m.index);
      const beginn = lesarten(+h1!, +(m1 ?? 0), teil, fest(h1!, m1, u1 ?? u2) || (h1!.length === 1 && +h2! > 12));
      const roheEnden = +h2! === 24 ? [] : lesarten(+h2!, +(m2 ?? 0), null, false);
      uhrAn(m.index, m.index + m[0].length, beginn, [...new Set(roheEnden.flatMap((e) => [e, e < 720 ? e + 720 : e]))]);
    },
  );
  // „halb acht“, „Viertel nach 7“, „yedi buçuk“
  jeder(new RegExp(`\\b(?:(?:um|gegen|ab)\\s)?(halb|dreiviertel|viertel\\s(?:vor|nach))\\s(\\d{1,2}|${WORT_DE})\\b(?:\\suhr)?`), (m) => {
    const h = alsZahl(m[2]!);
    const [stunde, min] =
      m[1] === 'halb' ? [h - 1, 30] : m[1] === 'dreiviertel' ? [h - 1, 45] : m[1]!.endsWith('vor') ? [h - 1, 45] : [h, 15];
    uhrAn(m.index, m.index + m[0].length, lesarten(stunde, min, teilBei(m.index), false), null);
  });
  jeder(new RegExp(`\\b(?:saat\\s)?(\\d{1,2}|${WORT_TR})\\s?bucuk(?:ta|a|dan)?\\b`), (m) =>
    uhrAn(m.index, m.index + m[0].length, lesarten(alsZahl(m[1]!), 30, teilBei(m.index), false), null),
  );
  // „bis 20 Uhr“, „Ende: 20:00“, „20:00'ye kadar“
  jeder(
    /(?:\b(?:bis(?:\sca\.?|\sgegen)?|ende[\s:]*(?:ca\.?|gegen|um)?|bitis[\s:]*)\s?)(\d{1,2})(?:[:.](\d\d))?(?:\s?(?:uhr|h\b))?(?![\d.:]*\d|\.)/,
    (m) => {
      offen.endeUhr = lesarten(+m[1]!, +(m[2] ?? 0), teilBei(m.index), false);
      nimm(m.index, m.index + m[0].length);
    },
  );
  jeder(/(?<![\d.,:/])(\d{1,2})(?:[:.](\d\d))?'?(?:ye|ya|e|a)\skadar\b/, (m) => {
    offen.endeUhr = lesarten(+m[1]!, +(m[2] ?? 0), teilBei(m.index), false);
    nimm(m.index, m.index + m[0].length);
  });
  // Einzelne Uhrzeiten: „18 Uhr“, „um 7“, „saat 18:30“, „18'de“, „18.30 Uhr“
  jeder(
    /(?<![\d.,:/])(?:\b(um|ab|gegen|saat(?:leri)?|ca\.?|punkt|beginn:?|start:?|uhrzeit:?|baslangic:?|einlass:?|zeit:?)\s?)?(?<!\d)(\d{1,2})(?:[:.](\d\d))?(?:\s?(uhr|h)(?:\b|(?=[0-5]\d\b))(?:\s?([0-5]\d)(?![\d:.]))?)?(?:'(?:de|da|te|ta|den|dan|ten|tan)\b|(?:de|da|te|ta)\b)?(?![\d:/]|[.,]\d|\s?-\s?\d)/,
    (m) => {
      const [, vor, h, min, uhr, nachUhr] = m;
      const endung = /'?(?:de|da|te|ta|den|dan|ten|tan)$/.test(m[0]);
      const allein = kurz && nachTag(m.index);
      if (!vor && !min && !uhr && !endung && !allein) return;
      if (!vor && !uhr && min && f[m.index + h!.length] === '.' && !kurz && !nachTag(m.index)) return;
      const minuten = +(min ?? nachUhr ?? 0);
      const von = m.index;
      // „Fr 18“: Uhrzeit oder der 18.? Nur fragen, wenn der 18. wirklich ein Freitag ist
      const wort = tagworte.length === 1 && !daten.length && !teile.length ? tagworte[0] : null;
      if (allein && !vor && !min && !uhr && !endung && wort) {
        const amTag = tagImMonat(+h!, k.heute, 2);
        const passt = amTag && wochentagVon(amTag) === wort.tag ? amTag : null;
        // „Fr 25“ am 23.: Beides ist derselbe Tag, die Uhrzeit fehlt noch
        if (passt && passt === tagFuer(wort, k.heute)) {
          nimm(von, m.index + m[0].length);
          return;
        }
        if (passt) {
          daten.push({ datum: passt, frist: false, ohneJahr: null, von, bis: m.index + m[0].length });
          offen.zahl = { datum: passt, minuten: lesarten(+h!, 0, teilBei(m.index), false) };
          nimm(von, m.index + m[0].length);
          return;
        }
      }
      uhrAn(von, m.index + m[0].length, lesarten(+h!, minuten, teilBei(m.index), fest(h!, min, uhr) || nachUhr !== undefined), null);
    },
  );
  jeder(new RegExp(`\\b(?:um|gegen|ab)\\s(${WORT_DE})\\b(?:\\suhr)?`), (m) =>
    uhrAn(m.index, m.index + m[0].length, lesarten(alsZahl(m[1]!), 0, teilBei(m.index), false), null),
  );
  jeder(new RegExp(`\\b(?:saat\\s(${WORT_TR}|bir)(?:de|da|te|ta)?|(${WORT_TR})(?:de|da|te|ta))\\b(?!\\sbir)`), (m) => {
    if (!m[1] && !teile.length && !kurz) return;
    uhrAn(m.index, m.index + m[0].length, lesarten(alsZahl((m[1] ?? m[2])!), 0, teilBei(m.index), false), null);
  });

  /* ---- Tag bestimmen ---- */
  const tagFrage = (grund: Extract<Frage, { art: 'tag' }>['grund'], antworten: string[]) => {
    const liste = [...new Set(antworten)].sort();
    if (wahl.datum && liste.includes(wahl.datum)) l.datum = wahl.datum;
    else if (liste.length === 1) l.datum = liste[0]!;
    else l.fragen.push({ art: 'tag', grund, antworten: liste.slice(0, 4) });
  };
  const termine = daten.filter((d) => !d.frist);
  const freitag = bezuege.some((b) => b.name === 'cuma');
  if (offen.zahl) tagFrage('widerspruch', [offen.zahl.datum, tagFuer(tagworte[0]!, k.heute) ?? k.heute]);
  else if (new Set(termine.map((d) => d.datum)).size > 1)
    tagFrage(
      'mehrere',
      termine.map((d) => d.datum),
    );
  else if (termine.length) {
    const d = termine[0]!;
    // Ein Wochentag direkt am Datum muss dazu passen
    const nah = tagworte.find((w) => kurz || Math.min(Math.abs(w.bis - d.von), Math.abs(d.bis - w.von)) <= 8);
    if (nah && wochentagVon(d.datum) !== nah.tag) {
      const jahresfrei = d.ohneJahr && wochentagVon(d.ohneJahr) === nah.tag ? [d.ohneJahr] : [];
      const naechst = [-3, -2, -1, 1, 2, 3].map((n) => tagePlus(d.datum, n)).filter((x) => wochentagVon(x) === nah.tag);
      tagFrage('widerspruch', [d.datum, ...naechst, ...jahresfrei]);
    } else if (d.ohneJahr && !nah) tagFrage('jahr', [d.ohneJahr, d.datum]);
    else l.datum = d.datum;
  } else if (relativ.length) {
    const r = relativ[0]!;
    const andere = tagworte.filter((w) => w.tag !== wochentagVon(r.datum));
    if (r.woche && andere.length === 1) l.datum = tagePlus(r.datum, ((andere[0]!.tag + 6) % 7) - ((wochentagVon(r.datum) + 6) % 7));
    else if (andere.length) tagFrage('mehrere', [r.datum, ...andere.map((w) => tagFuer(w, basis) ?? tagePlus(basis, 7))]);
    else if (r.unsicher && !tagworte.length)
      tagFrage(
        'relativ',
        [r.datum, tagePlus(r.datum, -1)].filter((d) => d >= k.heute),
      );
    else l.datum = r.datum;
  } else if (tagworte.length) {
    const verschieden = [...new Set(tagworte.map((w) => w.tag))];
    if (verschieden.length > 1)
      tagFrage(
        'mehrere',
        tagworte.map((w) => tagFuer(w, basis) ?? tagePlus(basis, 7)),
      );
    else {
      const w = tagworte.find((x) => x.modus || x.plus) ?? tagworte[0]!;
      const einer = tagFuer(w, basis);
      const bald = tagePlus(basis, (w.tag - wochentagVon(basis) + 7) % 7);
      if (einer) l.datum = einer;
      else if (w.modus === 'naechster') tagFrage('naechster', [bald, tagePlus(bald, 7)]);
      else tagFrage('heute', [basis, tagePlus(basis, 7)]);
    }
  } else if (serienTage.size) {
    const passt = (d: string) =>
      serienTage.has(wochentagVon(d)) &&
      (serie?.art !== 'monatlich_wochentag' ||
        (serie.position === -1 ? tagePlus(d, 7).slice(5, 7) !== d.slice(5, 7) : Math.ceil(+d.slice(8, 10) / 7) === serie.position));
    const naechste = Array.from({ length: 70 }, (_, i) => tagePlus(k.heute, i)).filter(passt);
    if (naechste[0] === k.heute) tagFrage('heute', [k.heute, naechste[1]!]);
    else if (naechste[0]) l.datum = naechste[0];
  } else if (wochenende) {
    const sa = tagePlus(basis, (6 - wochentagVon(basis) + 7) % 7);
    tagFrage('mehrere', [sa, tagePlus(sa, 1)]);
  } else if (freitag) {
    const bald = tagFuer({ tag: 5, modus: null, plus: 0, von: 0, bis: 0 }, basis);
    if (bald) l.datum = bald;
    else tagFrage('heute', [basis, tagePlus(basis, 7)]);
  }
  if (!l.datum && wahl.datum && !l.fragen.some((x) => x.art === 'tag')) l.datum = wahl.datum;

  /* ---- Zeit bestimmen ---- */
  const tafel = l.datum ? k.gebete.find((g) => g.datum === l.datum) : undefined;
  const uhrVon = (g: Gebet) => (tafel ? tafel[g] : null);
  // Ein gerichtetes Gebet („nach Asr“) geht einem nur genannten vor
  const bezug = bezuege.find((b) => b.richtung !== 'um' || b.ende) ?? bezuege[0] ?? null;
  const zeitFrage = (grund: Extract<Frage, { art: 'zeit' }>['grund'], minuten: number[]) => {
    const liste = [...new Set(minuten)].sort((a, b) => a - b).map(alsUhr);
    if (liste.length === 1) l.beginn = liste[0]!;
    else if (wahl.beginn && liste.includes(wahl.beginn)) l.beginn = wahl.beginn;
    else l.fragen.push({ art: 'zeit', grund, antworten: liste.slice(0, 4) });
  };
  const setzeGebet = (b: Bezug) => {
    const name = b.name === null ? wahl.gebet : echt(b.name);
    if (!name) {
      l.fragen.push({ art: 'gebet', grund: 'welches', antworten: GEBETE.filter((g) => g !== 'gunes') });
      return;
    }
    const uhr = uhrVon(name);
    const cumaEnde = b.name === 'cuma' && b.richtung === 'nach';
    const versatz = !b.genau && wahl.versatz !== undefined ? wahl.versatz : b.versatz;
    l.gebet = { name, versatz, genau: b.genau, richtung: b.richtung, uhr, vorlaeufig: tafel?.vorlaeufig ?? false };
    if (!uhr) {
      if (l.datum) hinweis('gebetUnbekannt');
      return;
    }
    // Wann das Freitagsgebet zu Ende ist, weiß die Tabelle nicht
    if (cumaEnde && wahl.versatz === undefined) {
      l.fragen.push({ art: 'cuma', grund: 'ende', antworten: [30, 45, 60] });
      return;
    }
    // „vor Asr“ ist nicht „um Asr“: Wie lange davor, sagt der Satz nicht
    if (b.richtung === 'vor' && !b.genau && wahl.versatz === undefined) {
      l.fragen.push({ art: 'vor', grund: 'abstand', antworten: [-30, -20, -10] });
      return;
    }
    if (cumaEnde) l.gebet.versatz = wahl.versatz!;
    const min = alsMinuten(uhr) + l.gebet.versatz;
    if (min >= 0 && min < 1440) l.beginn = alsUhr(min);
    if (b.ende) l.ende = uhrVon(b.ende);
  };

  const beste = uhren.some((u) => u.stark)
    ? uhren.filter((u) => u.stark)
    : uhren.some((u) => !u.schwach)
      ? uhren.filter((u) => !u.schwach)
      : uhren;
  const eindeutig = new Set(beste.map((u) => u.lesarten.join()));
  const uhr = eindeutig.size === 1 ? (beste.find((u) => u.ende) ?? beste[0]!) : null;
  if (offen.zahl) {
    if (l.datum && l.datum !== offen.zahl.datum) zeitFrage('halbtag', offen.zahl.minuten);
  } else if (l.ganztaegig && !uhren.length && !bezug) {
    /* steht fest */
  } else if (eindeutig.size > 1)
    zeitFrage(
      'mehrere',
      beste.flatMap((u) => u.lesarten),
    );
  else if (uhr) {
    l.ganztaegig = false;
    const g = bezug?.name && bezug.richtung !== 'um' && !uhr.stark ? uhrVon(echt(bezug.name)) : null;
    // „nach Asr, 16:30“: Die Uhrzeit gilt, solange sie zum Gebet passt
    const stimmt = (min: number) => !g || (bezug!.richtung === 'nach' ? min >= alsMinuten(g) : min <= alsMinuten(g));
    const passend = uhr.lesarten.filter(stimmt);
    if (g && !passend.length) zeitFrage('widerspruch', [...uhr.lesarten, alsMinuten(g) + bezug!.versatz]);
    else if (passend.length === 1) l.beginn = alsUhr(passend[0]!);
    else zeitFrage('halbtag', passend);
  } else if (bezug) setzeGebet(bezug);
  else if (wahl.gebet) setzeGebet({ name: wahl.gebet, richtung: 'nach', versatz: 0, genau: false, ende: null, von: 0, bis: 0 });

  if (l.beginn && !l.ende) {
    const b = alsMinuten(l.beginn);
    const enden = uhren.find((u) => u.ende && u.lesarten.includes(b))?.ende ?? offen.endeUhr;
    const spaeter = (enden ?? []).filter((e) => e > b).sort((x, y) => x - y);
    const amGebet = offen.endeGebet ? uhrVon(offen.endeGebet) : null;
    if (spaeter.length) l.ende = alsUhr(spaeter[0]!);
    else if (enden) hinweis('mitternacht');
    else if (amGebet && amGebet > l.beginn) l.ende = amGebet;
  }
  if (!l.beginn && wahl.beginn && !l.fragen.some((x) => x.art === 'zeit') && !l.gebet) l.beginn = wahl.beginn;
  if (l.beginn && l.ende && l.ende <= l.beginn) l.ende = null;
  if (l.datum && l.beginn && faelltAus(l.datum, alsMinuten(l.beginn))) {
    l.beginn = null;
    hinweis('umstellung');
  }

  const etwas = l.datum || l.beginn || l.gebet || l.ganztaegig || l.fragen.length || l.serie;
  if (etwas) {
    if (!l.datum && !l.fragen.some((x) => x.art === 'tag')) l.fehlt.push('tag');
    if (
      !l.beginn &&
      !l.ganztaegig &&
      !(l.gebet && !l.datum) &&
      !l.fehlt.includes('zeit') &&
      !l.fragen.some((x) => x.art !== 'tag' && x.art !== 'serie')
    )
      l.fehlt.push('zeit');
  }
  if (l.datum && (l.datum < k.heute || (l.datum === k.heute && l.beginn && k.jetzt && l.beginn < k.jetzt))) hinweis('vergangen');
  stellen.sort((a, b) => a[0] - b[0]);
  return l;
}

/** Nächster solcher Wochentag; `null`, wenn er heute ist oder „nächsten“ zwei Lesarten hat */
function tagFuer(w: Tagwort, basis: string): string | null {
  const weg = (w.tag - wochentagVon(basis) + 7) % 7;
  if (w.modus === 'naechsteWoche') {
    const montag = tagePlus(basis, 8 - (wochentagVon(basis) || 7));
    return tagePlus(montag, (w.tag + 6) % 7);
  }
  if (w.modus === 'uebernaechster') return tagePlus(basis, (weg || 7) + 7);
  if (w.plus) return tagePlus(basis, weg + w.plus);
  if (w.modus === 'naechster') return null;
  return weg === 0 ? null : tagePlus(basis, weg);
}

/** Gebetstage aus `ladeGebetszeitenFenster()`: Gerechnete Zeiten heißen vorläufig, bis die Gemeinde sie bestätigt hat */
export const gebetstage = ({ tage, bestaetigt }: { tage: readonly GebetszeitTag[]; bestaetigt: boolean }): Gebetstag[] =>
  tage.map(({ datum, imsak, gunes, ogle, ikindi, aksam, yatsi, quelle }) => ({
    datum,
    imsak,
    gunes,
    ogle,
    ikindi,
    aksam,
    yatsi,
    quelle,
    vorlaeufig: quelle === 'berechnet' && !bestaetigt,
  }));
