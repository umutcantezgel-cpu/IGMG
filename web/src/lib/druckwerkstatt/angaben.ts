import { GLASUREN, type Glasur, groesse } from '@/lib/aushang/angaben';
import type { FaltblattAngaben } from './faltblatt';

/**
 * Druckwerkstatt (ADR 0055): Angaben je Vorlage und die Rechnung dahinter – ohne DOM. Alle Maße in Millimetern auf A4.
 * Nichts davon verlässt den Browser; Namen auf Schildern und Karten sind Personendaten.
 */
export const VORLAGEN = [
  'faltblatt',
  'tuerschild',
  'namensschild',
  'regalnummer',
  'tischkarte',
  'briefbogen',
  'liste',
  'girlande',
  'qrschild',
  'urkunde',
  'lesezeichen',
  'umschlag',
  'laterne',
] as const;
export type Vorlage = (typeof VORLAGEN)[number];

/** Eine Farbe für alles oder je Stück eine andere */
export type Farbwahl = Glasur | 'bunt';
export const BUNT: readonly Glasur[] = ['zypresse', 'koralle', 'salbei', 'gold', 'nacht', 'minze'];
/** Farbe des Stücks Nr. `i` */
export const farbeVon = (wahl: Farbwahl, i: number): Glasur => (wahl === 'bunt' ? (BUNT[i % BUNT.length] ?? 'zypresse') : wahl);

export const PFEILE = ['keiner', 'links', 'rechts', 'gerade', 'runter'] as const;
export type Pfeil = (typeof PFEILE)[number];
export type Schild = { titel: string; zweit: string; arabisch: string; pfeil: Pfeil };

export const REGAL_MASSE = {
  s: { mm: 30, spalten: 6, reihen: 9 },
  m: { mm: 45, spalten: 4, reihen: 6 },
  l: { mm: 60, spalten: 3, reihen: 4 },
  xl: { mm: 90, spalten: 2, reihen: 3 },
} as const;
export type RegalMass = keyof typeof REGAL_MASSE;

export const ERSTE_SPALTE = ['leer', 'nummern', 'tage', 'wochen'] as const;
export type ErsteSpalte = (typeof ERSTE_SPALTE)[number];

export const QR_ZIELE = ['website', 'gebetszeiten', 'veranstaltungen', 'korankurse', 'spenden', 'mitglied', 'eigen', 'wlan'] as const;
export type QrZiel = (typeof QR_ZIELE)[number];
/** Feste Seiten der Website; `eigen` und `wlan` füllt man selbst */
export const QR_PFAD: Record<Exclude<QrZiel, 'eigen' | 'wlan'>, string> = {
  website: '/',
  gebetszeiten: '/gebetszeiten',
  veranstaltungen: '/veranstaltungen',
  korankurse: '/bildung/korankurse',
  spenden: '/spenden',
  mitglied: '/mitglied-werden',
};

export type Zustand = {
  faltblatt: FaltblattAngaben;
  tuerschild: { schilder: Schild[]; format: 'a4' | 'a5'; glasur: Glasur; linien: boolean };
  namensschild: { namen: string; farbe: Farbwahl; auffuellen: boolean };
  regalnummer: { von: string; bis: string; mass: RegalMass; wort: string; farbe: Farbwahl };
  tischkarte: { gruss: string; art: 'nummern' | 'namen'; anzahl: string; namen: string; format: 'klein' | 'gross'; glasur: Glasur };
  briefbogen: {
    mitText: boolean;
    glasur: Glasur;
    empfaenger: string;
    datum: string;
    betreff: string;
    text: string;
    marken: boolean;
  };
  liste: {
    titel: string;
    hinweis: string;
    spalten: string[];
    zeilen: string;
    erste: ErsteSpalte;
    ab: string;
    lage: 'hoch' | 'quer';
    glasur: Glasur;
  };
  girlande: { text: string; format: 'klein' | 'gross'; farbe: Farbwahl; linien: boolean };
  qrschild: {
    ziel: QrZiel;
    adresse: string;
    netz: string;
    passwort: string;
    titel: string;
    zusatz: string;
    format: 'a4' | 'a5';
    glasur: Glasur;
  };
  urkunde: {
    namen: string;
    titel: string;
    zweit: string;
    text: string;
    textZweit: string;
    /** Kurzes Zeichen in der Mitte der Sonne, z. B. „1.“; leer: ein Stern */
    zeichen: string;
    ort: string;
    datum: string;
    /** Beschriftung der beiden Unterschriften */
    felder: [string, string];
    glasur: Glasur;
  };
  lesezeichen: { namen: string; spruch: string; farbe: Farbwahl };
  umschlag: { namen: string; gruss: string; von: string; glasur: Glasur };
  laterne: { glasur: Glasur; linien: boolean };
};

export const HOECHSTENS = { schilder: 12, namen: 200, nummern: 300, karten: 60, spalten: 6, zeilen: 40, zeichen: 40 } as const;

const kurz = (text: string, max: number) => [...text.trim()].slice(0, max).join('');

/** Nicht leere Zeilen eines Textfelds */
export function zeilen(text: string, hoechstens: number, laenge = 60): string[] {
  return text
    .split(/\r?\n/)
    .map((z) => kurz(z, laenge))
    .filter(Boolean)
    .slice(0, hoechstens);
}

export type Person = { name: string; aufgabe: string };
/** Eine Person je Zeile, „Name; Aufgabe“; aus einer Tabelle kopierte Zeilen trennt der Tabulator */
export function personen(text: string): Person[] {
  return zeilen(text, HOECHSTENS.namen, 120).flatMap((z) => {
    const [name = '', aufgabe = ''] = z.split(/[;\t]/);
    return name.trim() ? [{ name: kurz(name, 48), aufgabe: kurz(aufgabe, 40) }] : [];
  });
}

const ganz = (text: string, sonst: number) => {
  const n = Number.parseInt(text, 10);
  return Number.isFinite(n) ? Math.min(9999, Math.max(0, n)) : sonst;
};
/** Zahl aus einem Feld, das beim Tippen auch leer sein darf */
export const anzahl = (text: string, min: number, max: number) => Math.min(max, Math.max(min, ganz(text, min)));

/** Alle Nummern von – bis, auch falsch herum eingetragen */
export function nummern(von: string, bis: string): number[] {
  const a = ganz(von, 1);
  const b = ganz(bis, a);
  const [k, g] = a <= b ? [a, b] : [b, a];
  return Array.from({ length: Math.min(g - k + 1, HOECHSTENS.nummern) }, (_, i) => k + i);
}

/** Liste in Blätter zu je `n` Stück; mindestens ein Blatt */
export function blaetter<T>(liste: readonly T[], n: number): T[][] {
  if (liste.length === 0) return [[]];
  return Array.from({ length: Math.ceil(liste.length / n) }, (_, i) => liste.slice(i * n, i * n + n));
}

/** Ein Wimpel je Buchstabe; Wortabstand wird zu einem Wimpel ohne Buchstaben (`''`), Satzzeichen hängen am Buchstaben davor */
export function wimpel(text: string): string[] {
  const aus: string[] = [];
  for (const z of [...text.normalize('NFC').trim().replace(/\s+/g, ' ')].slice(0, HOECHSTENS.zeichen)) {
    if (/[\p{P}\p{M}]/u.test(z) && aus.length && aus.at(-1)) aus[aus.length - 1] += z;
    else aus.push(z === ' ' ? '' : z);
  }
  return aus;
}

/** Zugang zum WLAN als QR-Text; Handys verbinden sich damit ohne Tippen */
export function wlanText(netz: string, passwort: string): string {
  const s = (t: string) => t.replace(/([\\;,:"])/g, '\\$1');
  return `WIFI:T:${passwort ? 'WPA' : 'nopass'};S:${s(netz)};${passwort ? `P:${s(passwort)};` : ''};`;
}

/** Adresse aus einem Eingabefeld: `https://` darf fehlen, andere Protokolle gibt es nicht */
export function webadresse(text: string): string | null {
  const t = text.trim();
  if (!t || /\s/.test(t)) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`);
    return u.hostname.includes('.') && !u.username ? u.href : null;
  } catch {
    return null;
  }
}

/** Was im QR-Code steht und was darunter zu lesen ist; `null`, solange Angaben fehlen */
export function qrInhalt(
  a: Pick<Zustand['qrschild'], 'ziel' | 'adresse' | 'netz' | 'passwort'>,
  website: string,
): { code: string; lesbar: string } | null {
  if (a.ziel === 'wlan') return a.netz.trim() ? { code: wlanText(a.netz.trim(), a.passwort), lesbar: '' } : null;
  const adresse = a.ziel === 'eigen' ? webadresse(a.adresse) : `${website}${QR_PFAD[a.ziel]}`;
  return adresse ? { code: adresse, lesbar: adresse.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '') } : null;
}

const TAG_MS = 86_400_000;
/** Vorgedruckte erste Spalte der Liste */
export function ersteSpalte(art: ErsteSpalte, anzahlZeilen: number, ab: string): string[] {
  const datum = (d: Date, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('de-DE', { timeZone: 'UTC', ...o }).format(d);
  return Array.from({ length: anzahlZeilen }, (_, i) => {
    if (art === 'nummern') return String(i + 1);
    // 5. Januar 1970 war ein Montag
    if (art === 'tage') return datum(new Date((4 + (i % 7)) * TAG_MS), { weekday: 'long' });
    const start = Date.parse(`${ab}T12:00:00Z`);
    if (art === 'wochen' && Number.isFinite(start))
      return datum(new Date(start + i * 7 * TAG_MS), { weekday: 'short', day: '2-digit', month: '2-digit' });
    return '';
  });
}

/** `2026-12-26` → „26. Dezember 2026“ */
export function briefdatum(datum: string): string {
  const d = new Date(`${datum}T12:00:00Z`);
  return Number.isNaN(d.getTime()) ? '' : new Intl.DateTimeFormat('de-DE', { dateStyle: 'long', timeZone: 'UTC' }).format(d);
}

/** Schriftgröße in Millimetern: die größte, mit der der Text auf `platz` in `zeilenzahl` Zeilen passt */
export function schriftmass(text: string, platz: number, zeilenzahl: number, von: number, bis: number): number {
  const stufen: number[] = [];
  for (let s = von; s > bis; s *= 0.93) stufen.push(Math.round(s * 100) / 100);
  return groesse(text, platz, zeilenzahl, [...stufen, bis]);
}

/** Größte Schrift, mit der der Text in ein oder zwei Zeilen in einen Kasten passt (Zeilenhöhe 1,08) */
export function schriftImKasten(text: string, breite: number, hoehe: number, von: number, bis: number): { mass: number; zeilen: 1 | 2 } {
  const eine = Math.min(hoehe / 1.08, schriftmass(text, breite, 1, von, bis));
  const zwei = /\s/.test(text.trim()) ? Math.min(hoehe / 2.16, schriftmass(text, breite, 2, von, bis)) : 0;
  return zwei > eine ? { mass: zwei, zeilen: 2 } : { mass: eine, zeilen: 1 };
}

export { GLASUREN, type Glasur };
