import type { Glasur } from '@/lib/aushang/angaben';
import type { Mehrsprachig } from '@/lib/db/schema/typen';
import { oeffnungszeitText } from '@/components/website/fuss/zeiten';
import { datumKurz, uhrzeit } from '@/lib/i18n/format';
import { text } from '@/lib/i18n/inhalt';
import { angabe } from '@/lib/inhalt/platzhalter';
import { type QrZiel, schriftmass } from './angaben';

/**
 * Faltblatt (ADR 0055, Welle 12): A4 quer, Wickelfalz, sechs Seiten. Maße in Millimetern, alles ohne DOM.
 * Auf dem Tisch von links: außen Klappe, Rückseite, Titel; innen dieselben drei Blätter von hinten – gewendet wird über die
 * kurze Kante, darum steht innen links, was außen rechts steht.
 */
export const FALZ = { titel: 100, ruecken: 100, klappe: 97 } as const;
export type Falzblatt = keyof typeof FALZ;
export const BLATT = { b: 297, h: 210 } as const;
/** Rand für die Druckerei: 3 mm Beschnitt, darum herum Platz für Schnitt- und Falzmarken */
export const BESCHNITT = 3;
export const MARKENRAND = 12;

export type Feld = { blatt: Falzblatt; x: number; b: number };
const reihe = (namen: readonly Falzblatt[]): Feld[] => {
  let x = 0;
  return namen.map((blatt) => {
    const feld = { blatt, x, b: FALZ[blatt] };
    x += feld.b;
    return feld;
  });
};
export const AUSSEN = reihe(['klappe', 'ruecken', 'titel']);
export const INNEN = reihe(['titel', 'ruecken', 'klappe']);
/** Lage der beiden Falze auf einer Druckseite */
export const falze = (felder: readonly Feld[]): number[] => felder.slice(1).map((f) => f.x);

export const FALT_SPRACHEN = ['de', 'tr', 'beide'] as const;
export type FaltSprache = (typeof FALT_SPRACHEN)[number];
export type Zunge = 'de' | 'tr';
export const zungen = (s: FaltSprache): readonly Zunge[] => (s === 'beide' ? ['de', 'tr'] : [s]);

/** Seiten, auf die der QR-Code der Rückseite führen kann */
export const FALT_ZIELE = ['website', 'gebetszeiten', 'veranstaltungen', 'korankurse', 'mitglied'] as const satisfies readonly QrZiel[];
export type FaltZiel = (typeof FALT_ZIELE)[number];

/** Alles, was in einer Sprache auf dem Blatt steht; Listen eine Zeile je Eintrag, „Name; Zusatz“ */
export type Falttexte = {
  titel: string;
  /** Name des Hauses in dieser Sprache, z. B. „Wetzlar Fatih Camii“ */
  haus: string;
  gruss: string;
  text: string;
  /** Kleingedrucktes: Der Raum auf dem Bild ist ausgedacht */
  hinweis: string;
  mitteTitel: string;
  mitte: string;
  wegTitel: string;
  zeiten: string;
  erstTitel: string;
  /** Drei Zeilen zu den drei Bildern der Klappe: Tür, Gebetsnische, Kanzel */
  erst: string;
  schluss: string;
};
export type FaltblattAngaben = {
  sprache: FaltSprache;
  glasur: Glasur;
  tor: 'zu' | 'offen';
  papier: 'a4' | 'druckerei';
  name: string;
  adresse: string;
  telefon: string;
  email: string;
  qr: FaltZiel;
  de: Falttexte;
  tr: Falttexte;
};

/** Farben der Außenseiten und des Teppichs innen je Wahl; benachbarte Seiten nie gleich, damit man den Falz sieht */
export type Farbwelt = { titel: Glasur; klappe: Glasur; ruecken: Glasur; teppich: Glasur; nischen: readonly [Glasur, Glasur, Glasur] };
export const FARBWELT: Record<Glasur, Farbwelt> = {
  zypresse: { titel: 'zypresse', klappe: 'gold', ruecken: 'koralle', teppich: 'koralle', nischen: ['zypresse', 'nacht', 'zypresse'] },
  koralle: { titel: 'koralle', klappe: 'minze', ruecken: 'zypresse', teppich: 'koralle', nischen: ['zypresse', 'nacht', 'zypresse'] },
  salbei: { titel: 'salbei', klappe: 'gold', ruecken: 'nacht', teppich: 'koralle', nischen: ['salbei', 'nacht', 'salbei'] },
  nacht: { titel: 'nacht', klappe: 'gold', ruecken: 'koralle', teppich: 'koralle', nischen: ['nacht', 'zypresse', 'nacht'] },
  gold: { titel: 'gold', klappe: 'koralle', ruecken: 'zypresse', teppich: 'gold', nischen: ['zypresse', 'koralle', 'zypresse'] },
  minze: { titel: 'minze', klappe: 'koralle', ruecken: 'zypresse', teppich: 'zypresse', nischen: ['koralle', 'nacht', 'koralle'] },
};

/** Farbe der zweiten Sprache im Text: Gold wäre auf Kobalt zu schwach (4,2:1), das warme Licht der Lampen trägt überall */
export const zweitfarbe = (schrift: string) => (schrift === 'weiss' ? 'lampe' : schrift);

export type Listenzeile = { haupt: string; zusatz: string };
/** „Name; Zusatz“ je Zeile, leere Zeilen fallen weg */
export function listenzeilen(text: string, hoechstens: number): Listenzeile[] {
  return text
    .split(/\r?\n/)
    .map((z) => {
      const [haupt = '', ...rest] = z.split(';');
      return { haupt: haupt.trim(), zusatz: rest.join(';').trim() };
    })
    .filter((z) => z.haupt)
    .slice(0, hoechstens);
}

const SCHMAL = /[iıİIjlftr.,:;!'’|()[\]\- ]/;
const BREIT = /[mwMW%@&]/;
/** Breite in Geviert, geschätzt für die Textschrift (Atkinson Hyperlegible Next); lieber etwas zu breit */
export function textbreite(text: string, fett = false): number {
  let b = 0;
  for (const z of text) b += SCHMAL.test(z) ? 0.32 : BREIT.test(z) ? 0.84 : /[\p{Lu}\d]/u.test(z) ? 0.66 : 0.54;
  return b * (fett ? 1.07 : 1);
}

/** Zeilen, die ein Text in der Größe `mass` auf `breite` braucht; überlange Wörter brechen um */
export function zeilenzahl(text: string, breite: number, mass: number, fett = false): number {
  const max = breite / mass;
  return text.split(/\r?\n/).reduce((summe, absatz) => {
    let anzahl = 1;
    let voll = 0;
    for (const wort of absatz.trim().split(/\s+/)) {
      const w = textbreite(wort, fett);
      if (voll && voll + 0.3 + w > max) {
        anzahl += 1;
        voll = 0;
      }
      if (w > max) anzahl += Math.ceil(w / max) - 1;
      voll = voll ? voll + 0.3 + w : w % max;
    }
    return summe + anzahl;
  }, 0);
}

/** Ein Textstück im Satzspiegel: Größe im Verhältnis zur Grundschrift, Abstand davor in Zeilen der Grundschrift */
export type Stueckmass = { text: string; mal?: number; davor?: number; fett?: boolean; zeile?: number; breite?: number };

/** Größte Grundschrift zwischen `bis` und `von`, in der alle Stücke übereinander in den Kasten passen */
export function grundschrift(stuecke: readonly Stueckmass[], breite: number, hoehe: number, von: number, bis: number): number {
  for (let s = von; s > bis; s -= 0.1) {
    const braucht = stuecke.reduce((h, t) => {
      if (!t.text.trim()) return h;
      const mass = s * (t.mal ?? 1);
      return h + (t.davor ?? 0) * s + zeilenzahl(t.text, t.breite ?? breite, mass, t.fett) * mass * (t.zeile ?? 1.3);
    }, 0);
    if (braucht <= hoehe) return Math.round(s * 100) / 100;
  }
  return bis;
}

/** Größte Titelschrift in Millimetern für einen Kasten, über höchstens `zeilen` Zeilen (Zeilenhöhe 1) */
export function titelmass(titel: string, breite: number, hoehe: number, von: number, bis: number, zeilen = 4): number {
  const woerter = titel.trim().split(/\s+/).length;
  return Math.max(
    bis,
    ...Array.from({ length: Math.min(zeilen, woerter) }, (_, i) => Math.min(hoehe / (i + 1), schriftmass(titel, breite, i + 1, von, bis))),
  );
}

/** Was die mittlere Seite zeigen kann; die Listen kommen aus der Datenbank */
export type Mittevorschlag = { name: string; de: Pick<Falttexte, 'mitteTitel' | 'mitte'>; tr: Pick<Falttexte, 'mitteTitel' | 'mitte'> };
type Kontakt = {
  adresse: string;
  telefon: string;
  email: string;
  oeffnungszeiten: readonly { tage: Mehrsprachig; zeiten: string; start: string; ende: string }[];
  angebote: readonly Mehrsprachig[];
};
type Kurs = { titel: Mehrsprachig; zeiten: Mehrsprachig | null };
type Termin = { titel: Mehrsprachig; beginn: string; ganztaegig: boolean; vergangen: boolean };
/** Höchstens so viele Punkte stehen in der Mitte, damit sie groß bleiben */
export const PUNKTE = 6;

/** „Mo.–Fr.“ bleibt in einer Zeile */
export const zusammen = (text: string) => text.replaceAll('–', '\u2060–\u2060');

/** Kontaktdaten für das Blatt: Platzhalter „[…]“ der Gemeinde fallen weg, erfunden wird nichts */
export function kontaktVorgabe(
  kontakt: Kontakt,
): Pick<FaltblattAngaben, 'adresse' | 'telefon' | 'email'> & Record<Zunge, { zeiten: string }> {
  const zeiten = (z: Zunge) =>
    kontakt.oeffnungszeiten
      .filter((o) => angabe(text(o.tage, z)) && angabe(o.zeiten))
      .map((o) => `${text(o.tage, z)}; ${oeffnungszeitText(o, z)}`)
      .join('\n');
  return {
    adresse: angabe(kontakt.adresse) ?? '',
    telefon: angabe(kontakt.telefon) ?? '',
    email: angabe(kontakt.email) ?? '',
    de: { zeiten: zeiten('de') },
    tr: { zeiten: zeiten('tr') },
  };
}

/** Listen für die Mitte: Angebote, Kurse, nächste Termine – leere Listen gibt es nicht zur Auswahl */
export function mitteVorgabe(
  daten: { angebote: readonly Mehrsprachig[]; kurse: readonly Kurs[]; termine: readonly Termin[] },
  namen: Record<'angebote' | 'kurse' | 'termine', { name: string; de: string; tr: string }>,
): Mittevorschlag[] {
  const zeile = (haupt: string, zusatz: string) => (zusatz ? `${haupt.replaceAll(';', ',')}; ${zusatz}` : haupt.replaceAll(';', ','));
  const listen: Record<keyof typeof namen, (z: Zunge) => string[]> = {
    angebote: (z) => daten.angebote.map((a) => zeile(text(a, z), '')),
    kurse: (z) => daten.kurse.map((k) => zeile(text(k.titel, z), text(k.zeiten, z))),
    termine: (z) =>
      daten.termine
        .filter((t) => !t.vergangen)
        .map((t) => {
          const d = new Date(t.beginn);
          return zeile(text(t.titel, z), t.ganztaegig ? datumKurz(d, z) : `${datumKurz(d, z)}, ${uhrzeit(d, z)}`);
        }),
  };
  return (Object.keys(listen) as (keyof typeof namen)[]).flatMap((art) => {
    const fassung = (z: Zunge) => ({
      mitteTitel: namen[art][z],
      mitte: listen[art](z)
        .filter((l) => angabe(l))
        .slice(0, PUNKTE)
        .join('\n'),
    });
    const [de, tr] = [fassung('de'), fassung('tr')];
    return de.mitte ? [{ name: namen[art].name, de, tr }] : [];
  });
}
