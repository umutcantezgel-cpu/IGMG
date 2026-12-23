/**
 * Aushang-Werkstatt (ADR 0055): Angaben eines Blattes und ihr Weg durch die Adresse zur Bildroute. Browser und Server lesen
 * dieselben Grenzen; die Route zeichnet nur, was hier durchkommt.
 */
export const FORMATE = {
  /** A4 hoch (1 : √2) */
  aushang: { breite: 1080, hoehe: 1528 },
  /** Beitrag 4 : 5 */
  beitrag: { breite: 1080, hoehe: 1350 },
  /** Status und Story 9 : 16 */
  story: { breite: 1080, hoehe: 1920 },
} as const;
export type Format = keyof typeof FORMATE;

export const VORLAGEN = ['kante', 'bogen', 'ziffer'] as const;
export type Vorlage = (typeof VORLAGEN)[number];

/** Glasuren der Textfläche mit passender Fliesenfamilie; Schrift ≥ 4,5 : 1, Akzent nur groß */
export const GLASUREN = {
  kobalt: { grund: 'kobalt', schrift: 'weiss', akzent: 'gold', fliese: 'kobalt' },
  tuerkis: { grund: 'tuerkis', schrift: 'weiss', akzent: 'gruen-100', fliese: 'tuerkis' },
  koralle: { grund: 'koralle', schrift: 'weiss', akzent: 'papier', fliese: 'koralle' },
  nacht: { grund: 'gruen-950', schrift: 'weiss', akzent: 'gold', fliese: 'nacht' },
  gold: { grund: 'gold', schrift: 'tinte', akzent: 'tinte', fliese: 'koralle' },
  himmel: { grund: 'tuerkis-hell', schrift: 'tinte', akzent: 'tinte', fliese: 'tuerkis' },
} as const;
export type Glasur = keyof typeof GLASUREN;

export const SPRACHEN = ['de', 'tr', 'en'] as const;
export type BlattSprache = (typeof SPRACHEN)[number];

/** Freie Felder mit der größten Länge in Zeichen */
export const TEXTFELDER = { titel: 90, zweit: 90, tagzeile: 40, zeit: 40, ort: 90, zusatz: 90 } as const;
export type Textfeld = keyof typeof TEXTFELDER;

export type Angaben = Record<Textfeld, string> & {
  format: Format;
  vorlage: Vorlage;
  glasur: Glasur;
  sprache: BlattSprache;
  /** Aus ihr entsteht die Fliese */
  kennung: string;
  /** `2026-12-26` oder leer */
  datum: string;
  /** Seite hinter dem QR-Code (Pfad auf dieser Website) oder leer */
  pfad: string;
};

const DATUM = /^\d{4}-\d{2}-\d{2}$/;
const PFAD = /^\/[\w/-]{0,160}$/;
const KENNUNG = /^[\w.-]{1,120}$/;

export function alsSuche(a: Angaben): string {
  return new URLSearchParams(Object.entries(a).filter(([, w]) => w)).toString();
}

const eins = <T extends string>(werte: readonly T[], wert: string | null, sonst: T): T => (werte.includes(wert as T) ? (wert as T) : sonst);

/** Angaben aus der Adresse; ohne Titel `null` */
export function ausSuche(s: URLSearchParams): Angaben | null {
  const texte = Object.fromEntries(
    Object.entries(TEXTFELDER).map(([feld, max]) => [feld, [...(s.get(feld) ?? '').trim()].slice(0, max).join('')]),
  ) as Record<Textfeld, string>;
  if (!texte.titel) return null;
  const passt = (feld: string, muster: RegExp) => (muster.test(s.get(feld) ?? '') ? (s.get(feld) as string) : '');
  return {
    ...texte,
    format: eins(Object.keys(FORMATE) as Format[], s.get('format'), 'beitrag'),
    vorlage: eins(VORLAGEN, s.get('vorlage'), 'kante'),
    glasur: eins(Object.keys(GLASUREN) as Glasur[], s.get('glasur'), 'kobalt'),
    sprache: eins(SPRACHEN, s.get('sprache'), 'de'),
    kennung: passt('kennung', KENNUNG) || 'igmg-wetzlar',
    datum: passt('datum', DATUM),
    pfad: passt('pfad', PFAD),
  };
}

const LOCALE: Record<BlattSprache, string> = { de: 'de-DE', tr: 'tr-TR', en: 'en-GB' };

/** „26“ und „Dezember“ aus `2026-12-26` (Mittag UTC: in jeder Zeitzone derselbe Tag) */
export function tagUndMonat(datum: string, sprache: BlattSprache): { tag: string; monat: string; wochentag: string } | null {
  if (!DATUM.test(datum)) return null;
  const d = new Date(`${datum}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  const teil = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(LOCALE[sprache], { timeZone: 'UTC', ...o }).format(d);
  return { tag: String(d.getUTCDate()), monat: teil({ month: 'long' }), wochentag: teil({ weekday: 'long' }) };
}

/** Breite eines Textes in Geviert, geschätzt für die Titelschrift (Kufi, Stärke 800) */
function breite(text: string): number {
  let b = 0;
  for (const z of text)
    b += /[ilıİIj.,:;!'’|]/.test(z) ? 0.36 : /[mwMW—]/.test(z) ? 0.95 : /[\p{Lu}\d]/u.test(z) ? 0.72 : z === ' ' ? 0.27 : 0.62;
  return b;
}

/** Größte Stufe, in der der Text in höchstens `zeilen` Zeilen auf `platz` passt und kein Wort überläuft */
export function groesse(text: string, platz: number, zeilen: number, stufen: readonly number[]): number {
  for (const s of stufen) {
    const max = platz / s;
    let anzahl = 1;
    let voll = 0;
    let passt = true;
    for (const wort of text.split(/\s+/)) {
      const w = breite(wort);
      if (w > max) passt = false;
      if (voll && voll + 0.27 + w > max) {
        anzahl += 1;
        voll = w;
      } else voll += (voll ? 0.27 : 0) + w;
    }
    if (passt && anzahl <= zeilen) return s;
  }
  return stufen[stufen.length - 1] ?? 40;
}
