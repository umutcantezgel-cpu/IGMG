import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { cloneElement, createElement, Fragment, isValidElement, type ReactElement, type ReactNode } from 'react';
import de from '../../../messages/de.json';
import en from '../../../messages/en.json';
import tr from '../../../messages/tr.json';
import { dingFormen, type DingName } from '@/components/website/ornament/Dinge';
import { kiel } from '@/components/website/ornament/dinge/form';
import { Fliese, type FliesenTon } from '@/components/website/ornament/Fliese';
import { baueMenues, type Bereich } from '@/components/website/navigation';
import { WAENDE_ALLE, wandZeichnung } from '@/lib/ornament/wand';
import { datenbankVerfuegbar } from '@/lib/db/verfuegbar';
import { datumLang, zeitspanne } from '@/lib/i18n/format';
import type { Sprache } from '@/lib/i18n/inhalt';

/**
 * Open-Graph-Bilder (K-16, D-O4): 1200 × 630 px als PNG über next/og (ImageResponse) aus den Dateien
 * `opengraph-image.tsx`. Gestaltung (ADR 0055): links Tiefgrün mit Kennung und
 * Titel in der Titelschrift, rechts über die ganze Höhe die Fliese des Inhalts – dieselbe wie auf der Website, aus derselben
 * Kennung gerechnet. Monogramm klein (public/symbole/symbol-512.png). Das IGMG-Logo wird hier nie verwendet (D-06).
 * Die Bilder lesen nur Inhalte und Dateien, keine Cookies, Header oder Suchparameter (statisch, K-01).
 * Texte kommen direkt aus messages/{de,tr,en}.json und nicht über next-intl: `generateImageMetadata` läuft in der
 * Phase von generateStaticParams, dort darf getTranslations keine Root-Parameter lesen (Fehler im Dev-Server belegt).
 * Satori (next/og) kennt keine CSS-Variablen und kein WOFF2: Farben und Maße sind benannte Spiegel der Tokens aus
 * src/app/globals.css, Schriften liegen als WOFF in node_modules (bereits Abhängigkeiten, Lizenz OFL). Fehlen sie
 * zur Laufzeit, nimmt next/og seine eingebaute Schrift; das Bild entsteht trotzdem.
 */

/** Texte eines Bildes in einer Sprache (Namensräume meta, start und ogBild). */
export type OgTexte = {
  wortmarke: string;
  untertitel: string;
  art: { nachricht: string; veranstaltung: string };
  alt: { standard: string; nachricht: string; veranstaltung: string };
};

const SPRACHDATEIEN = { de, tr, en };

/** Texte für eine Sprache; fehlende Sprachen gibt es nicht (Vollständigkeit prüft `pnpm sprachen:pruefen`). */
export function ogTexte(sprache: Sprache): OgTexte {
  const datei = SPRACHDATEIEN[sprache];
  return {
    wortmarke: datei.meta.titel,
    untertitel: datei.start.untertitel,
    art: datei.ogBild.art,
    alt: datei.ogBild.alt,
  };
}

/**
 * Sprache aus einem Routenparameter. Fehlt er oder ist er unbekannt, gilt Deutsch: Next ruft `generateImageMetadata`
 * beim Vorabzählen der Bilder teils ohne Routenparameter auf; die Ids sind davon unabhängig.
 */
export function spracheAus(wert: string | undefined): Sprache {
  return wert === 'tr' || wert === 'en' ? wert : 'de';
}

/** Setzt Werte in einen Text ein: `{name}` wird ersetzt (nur einfache Platzhalter, keine ICU-Pluralformen). */
export function fuelle(vorlage: string, werte: Record<string, string>): string {
  return vorlage.replace(/\{(\w+)\}/g, (platz, name: string) => werte[name] ?? platz);
}

/** Maße aller Open-Graph-Bilder. */
export const OG_GROESSE = { width: 1200, height: 630 } as const;

/**
 * Farben als Hex. Spiegel der Tokens in src/app/globals.css (Satori kennt keine CSS-Variablen); der Wert steht
 * jeweils am Token, damit eine Änderung dort hier sichtbar nachgezogen wird.
 */
export const OG_FARBEN = {
  /** Spiegel von --color-papier: Fuge und Schrift auf Glasur. */
  papier: '#f8fbf9',
  /** Spiegel von --color-weiss: Titel auf Glasur. */
  weiss: '#ffffff',
  /** Spiegel von --color-tinte: dunkle Schrift. */
  tinte: '#10231c',
  /** Spiegel von --color-gold: Kennung und Linie auf Tiefgrün. */
  gold: '#d7ae58',
  /** Spiegel von --color-gruen-950: Fläche. */
  gruen950: '#0e3929',
  /** Spiegel von --color-gold-tief: Schatten auf Messing. */
  goldTief: '#664b11',
  /** Spiegel von --color-lampe: Licht in den Zeichnungen. */
  lampe: '#fff1c9',
  /** Spiegel von --color-gruen-800: Zeichnungen. */
  gruen800: '#1b5d45',
  /** Spiegel von --color-gruen-700: Fliese. */
  gruen700: '#227355',
  /** Spiegel von --color-gruen-100: Zeile unter dem Titel, Fliese. */
  gruen100: '#d3f0e2',
  /** Spiegel von --color-zypresse: Fläche und Fliese. */
  zypresse: '#1b5440',
  /** Spiegel von --color-salbei: Fläche und Fliese. */
  salbei: '#366f5a',
  /** Spiegel von --color-minze: Fliese. */
  minze: '#a5c9b8',
  /** Spiegel von --color-tuerkis: Fliese. */
  tuerkis: '#08707f',
  /** Spiegel von --color-tuerkis-hell: Fliese. */
  tuerkisHell: '#5fcbd6',
  /** Spiegel von --color-kobalt: Fliese. */
  kobalt: '#19479a',
  /** Spiegel von --color-koralle: Fliese. */
  koralle: '#b23a1c',
  /** Spiegel von --color-org-kt: Fliese. */
  orgKt: '#592e81',
  /** Spiegel von --color-org-kt-toenung: Fliese. */
  orgKtToenung: '#f7f0ff',
  /** Spiegel von --color-org-kgt: Fliese. */
  orgKgt: '#9b255a',
  /** Spiegel von --color-org-kgt-toenung: Fliese. */
  orgKgtToenung: '#ffeef3',
  /** Spiegel von --color-org-gt-text: Fliese. */
  orgGtText: '#1b6059',
} as const;

/**
 * Schriftgrößen in Pixeln des 1200-px-Bildes. Spiegel der Tokens in src/app/globals.css (Satori kennt keine
 * CSS-Variablen; im Bild sind die Stufen unmittelbar in Pixeln gemeint, nicht in rem).
 */
export const OG_SCHRIFT = {
  /** Spiegel von --text-anzeige-96: kurze Titel. */
  titelGross: 96,
  /** zwischen --text-anzeige-64 und --text-display-1 (80 px): mittlere Titel. */
  titelMittel: 72,
  /** Spiegel der Obergrenze von --text-display-2 (52 px): längere Titel. */
  titelKlein: 52,
  /** 40 px: lange Titel. */
  titelLang: 40,
  /** Spiegel von --text-30: Wortmarke, Kennung und Zeile unter dem Titel. */
  zeile: 30,
  /** Spiegel von --text-display-1--line-height für den Titel. */
  titelZeilenhoehe: 1.12,
} as const;

/**
 * Abstände und Flächen in Pixeln. Vielfache des 4-px-Rasters (Abstandsraster des Designsystems, KERN K-005).
 * Das Monogramm ist 512 px groß (Originalgröße der Datei) und wird mit 72 px nur verkleinert gezeigt.
 */
export const OG_MASS = {
  rand: 64,
  /** Textfläche links; rechts die Fliese über die ganze Höhe */
  textflaeche: 740,
  fliese: OG_GROESSE.width - 740,
  /** Monogramm in der Anzeige; Originalgröße der Quelldatei: 512 × 512 px. */
  symbol: 64,
  symbolAbstand: 20,
  kennungAbstand: 18,
  zeileAbstand: 24,
} as const;

/** Schriftdateien für next/og: nur WOFF und TTF/OTF, kein WOFF2 (Fehler „Unsupported OpenType signature wOF2“). */
const SCHRIFTDATEIEN = [
  { name: 'Titel', weight: 800, datei: 'src/fonts/igmg-wetzlar-kufi-latin-800.woff' },
  {
    name: 'Text',
    weight: 400,
    datei: 'node_modules/@fontsource/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-400-normal.woff',
  },
  {
    name: 'Text',
    weight: 400,
    datei: 'node_modules/@fontsource/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-ext-400-normal.woff',
  },
  {
    name: 'Text',
    weight: 700,
    datei: 'node_modules/@fontsource/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-700-normal.woff',
  },
  {
    name: 'Text',
    weight: 700,
    datei: 'node_modules/@fontsource/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-ext-700-normal.woff',
  },
] as const;

/**
 * Längster Titel im Bild in Zeichen; darüber wird an einer Wortgrenze gekürzt. Bei 40 px passen real etwa 43–50 Zeichen
 * je Zeile, 120 Zeichen ergeben höchstens drei Zeilen (geprüft mit einem synthetischen 180-Zeichen-Titel).
 */
const TITEL_MAX = 120;

/** Emoji, Hautton, Flaggen, Verbindungs- und Variationszeichen. © ® ™ bleiben erhalten. */
const EMOJI = /(?![©®™])\p{Extended_Pictographic}|\p{Emoji_Modifier}|\p{Regional_Indicator}|[‍️⃣]/gu;

/*
 * Feste Dateien werden synchron gelesen (Next-Doku Cache Components, „Predictable values“): Die Bildrouten unter
 * [locale] werden zur Laufzeit erzeugt (ISR), und ein ungecachter asynchroner Dateizugriff außerhalb von 'use cache'
 * gilt dort als dynamische Datenquelle – die erste Anfrage endete mit DYNAMIC_SERVER_USAGE und 500 (Produktion,
 * Beispielmodus). Im OG-Pfad darf deshalb kein asynchroner Dateizugriff außerhalb von 'use cache' stehen.
 */
let monogramm: string | undefined;

/**
 * Monogramm als PNG-Datenadresse. Die Datei wird einmal gelesen (Projektwurzel = process.cwd(), im Image unter /app/public);
 * ein Lesefehler wird nicht zwischengespeichert.
 */
export async function ladeOgSymbol(): Promise<string> {
  monogramm ??= `data:image/png;base64,${readFileSync(join(process.cwd(), 'public', 'symbole', 'symbol-512.png')).toString('base64')}`;
  return monogramm;
}

let raumbild: string | undefined;

/** Der Gebetsraum mit Mihrab und Leuchter (Ausschnitt aus `moschee/Raumbild.tsx`, 920 × 1260) für „Die Moschee entdecken“. */
export async function ladeRaumbild(): Promise<string> {
  raumbild ??= `data:image/jpeg;base64,${readFileSync(join(process.cwd(), 'public', 'bilder', 'raum', 'mihrab.jpg')).toString('base64')}`;
  return raumbild;
}

/** Schrift für ImageResponse (Satori): Name, Stärke und die Bytes der Datei. */
export type OgSchrift = { name: string; weight: 400 | 700 | 800; style: 'normal'; data: Buffer };

let schriften: OgSchrift[] | undefined;

/**
 * Schriften: Titelschrift der Website als fester Schnitt (`scripts/schrift-kufam.py`), Text aus den Fontsource-Paketen. Die Dateien werden einmal gelesen.
 * Fehlen sie zur Laufzeit (standalone-Bau, Vercel ohne Datei-Verfolgung, devDependencies), ist das Ergebnis `undefined`:
 * next/og nimmt dann seine eingebaute Schrift. Ein leeres Array wäre schlechter, Satori bricht dann mit „No fonts are
 * loaded“ ab. Ein Lesefehler wird nicht zwischengespeichert, beim nächsten Bild wird erneut gelesen.
 */
export async function ladeOgSchriften(): Promise<OgSchrift[] | undefined> {
  try {
    schriften ??= SCHRIFTDATEIEN.map(({ name, weight, datei }) => ({
      name,
      weight,
      style: 'normal' as const,
      // Ohne `turbopackIgnore` verfolgt der Bau das ganze Projekt in jede Seite (Vercel bricht ab); die Dateien nennt next.config.ts
      data: readFileSync(join(/*turbopackIgnore: true*/ process.cwd(), datei)),
    }));
    return schriften;
  } catch (fehler: unknown) {
    console.warn('[og-bild] Schriftdateien nicht lesbar; next/og nimmt seine eingebaute Schrift.', fehler);
    return undefined;
  }
}

/**
 * Inhalt eines Bildes (Beitrag, Veranstaltung) oder `null` für das Standardbild. Zur Laufzeit des Beispielmodus (Vercel
 * ohne Datenbank, ADR 0019) wird gar nicht erst abgefragt: Die Bildrouten entstehen dort zur Laufzeit (ISR), und eine
 * scheiternde 'use cache'-Abfrage ließ die Antwort hängen (Gegenprobe ohne Datenbank, 0 % CPU, keine Antwort) oder
 * endete mit 500. Mit Datenbank, in Entwicklung und beim Bau wird normal geladen; ein Fehler geht dann weiter.
 */
export async function inhaltOderStandard<T>(laden: () => Promise<T | null>): Promise<T | null> {
  return datenbankVerfuegbar() ? laden() : null;
}

/** Optionen für `new ImageResponse(…)`: Maße und, wenn lesbar, die Schriften (sonst die eingebaute Schrift von next/og). */
export async function ogOptionen(): Promise<{ width: number; height: number; fonts?: OgSchrift[] }> {
  const fonts = await ladeOgSchriften();
  return fonts ? { ...OG_GROESSE, fonts } : { ...OG_GROESSE };
}

/** Entfernt Emoji aus einem Text. next/og lädt für Emoji Bilder aus einem fremden Netz (K-14), das soll im Bild nicht passieren. */
export function ohneEmoji(text: string): string {
  return text.replace(EMOJI, '').replace(/\s+/g, ' ').trim();
}

/** Titel für das Bild: ohne Emoji, bei mehr als `max` Zeichen an einer Wortgrenze mit „…“ gekürzt. */
export function bildTitel(titel: string, max = TITEL_MAX): string {
  const text = ohneEmoji(titel);
  const zeichen = [...text];
  if (zeichen.length <= max) return text;
  const schnitt = zeichen.slice(0, max).join('');
  const luecke = schnitt.lastIndexOf(' ');
  const basis = luecke > schnitt.length * 0.6 ? schnitt.slice(0, luecke) : schnitt;
  return `${basis.trimEnd()}…`;
}

/** Stufe nach Gesamtlänge: bis 16 Zeichen 96 px, bis 36 72 px, bis 72 52 px, sonst 40 px (Spalte 612 px, höchstens vier Zeilen). */
function stufeNachLaenge(laenge: number): number {
  if (laenge <= 16) return OG_SCHRIFT.titelGross;
  if (laenge <= 36) return OG_SCHRIFT.titelMittel;
  if (laenge <= 72) return OG_SCHRIFT.titelKlein;
  return OG_SCHRIFT.titelLang;
}

/** Stufe nach dem längsten Wort: ein Kompositum darf nicht über den Bildrand laufen (Satori bricht es sonst nicht). */
function stufeNachWort(wort: number): number {
  if (wort > 18) return OG_SCHRIFT.titelLang;
  if (wort > 13) return OG_SCHRIFT.titelKlein;
  if (wort > 9) return OG_SCHRIFT.titelMittel;
  return OG_SCHRIFT.titelGross;
}

/**
 * Schriftgröße des Titels in der Textspalte. Maßgeblich ist die kleinere von zwei Stufen: nach Gesamtlänge und nach
 * dem längsten Wort. So füllt der Titel höchstens drei Zeilen und kein Wort überläuft (Satori bricht nicht an `lineClamp`).
 */
export function titelSchriftgroesse(titel: string): number {
  const laenge = [...titel].length;
  const wort = Math.max(0, ...titel.split(/\s+/).map((w) => [...w].length));
  return Math.min(stufeNachLaenge(laenge), stufeNachWort(wort));
}

/** Zeile zum Termin: Datum und Zeitspanne wie auf den Seiten, z. B. „Sa., 2. August 2025, 18:30–20:00 Uhr“. */
export function terminZeile(beginn: Date, ende: Date | null, sprache: Sprache): string {
  return `${datumLang(beginn, sprache)}, ${zeitspanne(beginn, ende, sprache)}`;
}

/** Kennung über dem Titel: Bereich und Datum, z. B. „Neuigkeit · Sa., 2. August 2025“. */
export function kennungMitDatum(art: string, datum: Date, sprache: Sprache): string {
  return `${art} · ${datumLang(datum, sprache)}`;
}

/** Uhrzeit eines Termins (ohne Datum), z. B. „18:30–20:00 Uhr“; das Datum steht in der Kennung. */
export function terminUhrzeit(beginn: Date, ende: Date | null, sprache: Sprache): string {
  return zeitspanne(beginn, ende, sprache);
}

export type OgInhalt = {
  /** Schriftzug oben neben dem Monogramm, Text aus `meta.titel`. */
  wortmarke: string;
  /** Monogramm als PNG-Datenadresse (von `ladeOgSymbol`). */
  symbol: string;
  /** Hauptzeile: Beitragstitel, Terminname oder im Standardbild der Name der Gemeinde. */
  titel: string;
  /** Kennung über dem Titel: Bereich und Datum, z. B. „Veranstaltung · Do., 15. Oktober 2026“. */
  kennung?: string;
  /** Zeile unter dem Titel, z. B. die Uhrzeit eines Termins oder im Standardbild der Untertitel der Startseite. */
  zeile?: string;
  /** Standardbild: die Kopfzeile zeigt nur das Monogramm, weil der Name dann groß als Titel steht. */
  ohneWortmarke?: boolean;
  /** Fliese des Inhalts, wie auf der Website (Kennung = Adresse des Beitrags) */
  fliese?: { kennung: string; ton?: FliesenTon };
  /** Zeichnung statt der Fliese, wie auf der Website in einer Nische; `org` färbt die Wand (`bildwahl.ts`) */
  ding?: { name: DingName; org?: string | null };
  /** Bild statt der Fliese (Datenadresse, Hochformat im Maß der Fliesenfläche) */
  bild?: string;
  /** Glasur der Textfläche und Wand des Bereichs darauf (Seiten des Menüs); ohne Angabe Tiefgrün ohne Wand */
  grund?: string;
  wand?: (typeof WAENDE_ALLE)[number];
};

/** Wand des Bereichs als feine Linien am unteren Rand der Textfläche, nach oben auslaufend */
function Wandlinien({ wand }: { wand: (typeof WAENDE_ALLE)[number] }) {
  const w = wandZeichnung(wand, wand === 'organisationen' ? [1, 1, 1, 1] : [1, 1]);
  const [b, h] = [OG_MASS.textflaeche, OG_GROESSE.height];
  return (
    <svg width={b} height={h} viewBox={`0 0 ${b} ${h}`} style={{ position: 'absolute', left: 0, top: 0 }}>
      <defs>
        <pattern id="wand" width={w.breite} height={w.hoehe} patternUnits="userSpaceOnUse">
          <path d={w.linien} fill="none" stroke={OG_FARBEN.weiss} strokeWidth="1.6" />
        </pattern>
        <linearGradient id="auslauf" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0.35" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.42" />
        </linearGradient>
        <mask id="maske">
          <rect width={b} height={h} fill="url(#auslauf)" />
        </mask>
      </defs>
      <rect width={b} height={h} fill="url(#wand)" mask="url(#maske)" />
    </svg>
  );
}

/** Tokenname (`--color-gruen-950`) → Schlüssel in `OG_FARBEN` (`gruen950`, `tuerkisHell`). */
const farbSchluessel = (token: string) => token.replace(/-(\w)/g, (_, c: string) => c.toUpperCase());

/**
 * Baum für Satori mit eigenen Bausteinen (Aushang-Werkstatt): Komponenten und Fragmente werden aufgelöst, Farb-Tokens auch
 * in `style` durch ihre Spiegel ersetzt.
 */
export function fuerSatori(knoten: ReactNode): ReactNode {
  if (Array.isArray(knoten)) return knoten.map(fuerSatori);
  if (!isValidElement<Record<string, unknown>>(knoten)) return knoten;
  if (typeof knoten.type === 'function') return fuerSatori((knoten.type as (p: unknown) => ReactNode)(knoten.props));
  const { children, style, ...rest } = knoten.props;
  if ((knoten.type as unknown) === Fragment) return fuerSatori(children as ReactNode);
  const fest = (v: unknown) => {
    const t = typeof v === 'string' ? /^var\(--color-([\w-]+)\)$/.exec(v)?.[1] : undefined;
    return t ? (OG_FARBEN[farbSchluessel(t) as keyof typeof OG_FARBEN] ?? OG_FARBEN.gruen700) : v;
  };
  const alle = (o: object) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, fest(v)]));
  return createElement(
    knoten.type as string,
    { ...alle(rest), ...(style ? { style: alle(style) } : {}), key: knoten.key },
    fuerSatori(children as ReactNode),
  );
}

/** Satori kennt keine CSS-Variablen: ersetzt `var(--color-…)` in einem SVG-Baum durch die gespiegelten Werte. */
function mitFesterFarbe(knoten: ReactNode): ReactNode {
  if (Array.isArray(knoten)) return knoten.map(mitFesterFarbe);
  if (!isValidElement<Record<string, unknown>>(knoten)) return knoten;
  const { children, ...rest } = knoten.props;
  const neu = Object.fromEntries(
    Object.entries(rest).map(([k, v]) => {
      const t = typeof v === 'string' ? /^var\(--color-([\w-]+)\)$/.exec(v)?.[1] : undefined;
      return [k, t ? (OG_FARBEN[farbSchluessel(t) as keyof typeof OG_FARBEN] ?? OG_FARBEN.gruen700) : v];
    }),
  );
  return createElement(knoten.type as string, { ...neu, key: knoten.key }, mitFesterFarbe(children as ReactNode));
}

/** Zusätze der Zeichnungen aus `dinge.css`: Schatten, Glanz und Lichthof als Farbe mit Deckkraft */
const DING_KLASSE: Record<string, object> = {
  'dinge-schatten': { fill: OG_FARBEN.gruen950, fillOpacity: 0.26 },
  'dinge-glanz': { fill: OG_FARBEN.weiss, fillOpacity: 0.42 },
  'dinge-schein': { fill: OG_FARBEN.lampe, fillOpacity: 0.2 },
};
/** Tailwind-Farbklassen einer Zeichnung (`fill-gold stroke-gold-tief`) als SVG-Attribute; Komponenten werden aufgelöst */
function mitKlassenfarbe(knoten: ReactNode): ReactNode {
  if (Array.isArray(knoten)) return knoten.map(mitKlassenfarbe);
  if (!isValidElement<Record<string, unknown>>(knoten)) return knoten;
  if (typeof knoten.type === 'function') return mitKlassenfarbe((knoten.type as (p: unknown) => ReactNode)(knoten.props));
  const { children, className, ...rest } = knoten.props;
  if ((knoten.type as unknown) === Fragment) return mitKlassenfarbe(children as ReactNode);
  const farben = String(className ?? '')
    .split(/\s+/)
    .map((k) => {
      const [, art, token] = /^(fill|stroke)-([\w-]+)$/.exec(k) ?? [];
      return art && token
        ? { [art]: token === 'none' ? 'none' : OG_FARBEN[farbSchluessel(token) as keyof typeof OG_FARBEN] }
        : DING_KLASSE[k];
    });
  return createElement(
    knoten.type as string,
    Object.assign({}, rest, ...farben, { key: knoten.key }),
    mitKlassenfarbe(children as ReactNode),
  );
}

/** Wand je Organisation wie `.dingbild[data-org]` */
const DING_WAND: Record<string, string> = { kt: OG_FARBEN.orgKt, kgt: OG_FARBEN.orgKgt, gt: OG_FARBEN.orgGtText };

/** Das Ding in seiner Nische vor der Wand der Organisation, wie `Dingbild` auf der Website */
function dingWand({ name, org }: { name: DingName; org?: string | null }): ReactElement {
  const [b, h, brett] = [OG_MASS.fliese, OG_GROESSE.height, 72];
  const { formen, grund } = dingFormen(name);
  const wand = wandZeichnung('moschee', [1, 1]);
  const farbe = OG_FARBEN[farbSchluessel(grund.replace('bg-', '')) as keyof typeof OG_FARBEN];
  // Der Bogen ist oben 1, unten 1,25 Breiten hoch; die Goldleiste liegt ringsum 8 px davor
  const [breite, oben] = [372, 76];
  const links = (b - breite) / 2;
  const nische = kiel(links, oben, breite, h - brett - oben);
  return (
    <svg width={b} height={h} viewBox={`0 0 ${b} ${h}`}>
      <defs>
        <pattern id="dingmuster" width={wand.breite} height={wand.hoehe} patternUnits="userSpaceOnUse">
          <path d={wand.linien} fill="none" stroke={OG_FARBEN.weiss} strokeOpacity="0.3" strokeWidth="1.8" />
        </pattern>
        <linearGradient id="laibung" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity="0.26" />
          <stop offset="0.13" stopColor="#000" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="tiefe" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0.28" />
          <stop offset="0.42" stopColor="#000" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width={b} height={h} fill={(org && DING_WAND[org]) || OG_FARBEN.zypresse} />
      <rect width={b} height={h} fill="url(#dingmuster)" />
      <path d={kiel(links - 9, oben - 15, breite + 18, h - brett - oben + 15)} fill={OG_FARBEN.gold} />
      <path d={nische} fill={farbe} />
      <path d={nische} fill="url(#laibung)" />
      <path d={nische} fill="url(#tiefe)" />
      <g transform={`translate(${b / 2 - 155} ${h - brett - 310}) scale(1.55)`}>{mitKlassenfarbe(formen)}</g>
      <rect y={h - brett} width={b} height={brett} fill={OG_FARBEN.gruen950} />
      <rect y={h - brett} width={b} height="7" fill={OG_FARBEN.gold} />
    </svg>
  );
}

/** Gestaltung eines Bildes als Element für ImageResponse. Satori kennt nur Flexbox und einen Teil der CSS-Eigenschaften. */
export function ogGestaltung({
  wortmarke,
  symbol,
  titel,
  kennung,
  zeile,
  ohneWortmarke,
  fliese,
  ding,
  bild: foto,
  grund,
  wand,
}: OgInhalt): ReactElement {
  const anzeige = bildTitel(titel);
  const zeileAnzeige = zeile ? ohneEmoji(zeile) : undefined;
  const bild = Fliese({
    kennung: fliese?.kennung ?? 'igmg-wetzlar',
    ton: fliese?.ton ?? 'nacht',
    ausschnitt: (300 * OG_MASS.fliese) / OG_GROESSE.height,
  });
  return (
    <div style={{ display: 'flex', width: '100%', height: '100%', backgroundColor: grund ?? OG_FARBEN.gruen950, color: OG_FARBEN.weiss }}>
      {wand ? Wandlinien({ wand }) : null}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          width: OG_MASS.textflaeche,
          height: '100%',
          padding: OG_MASS.rand,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center' }}>
          {/* next/og (Satori) rendert nur <img>, keine next/image-Komponente */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={symbol} alt="" width={OG_MASS.symbol} height={OG_MASS.symbol} />
          {ohneWortmarke ? null : (
            <div
              style={{
                display: 'flex',
                marginLeft: OG_MASS.symbolAbstand,
                fontFamily: 'Titel',
                fontWeight: 800,
                fontSize: OG_SCHRIFT.zeile,
              }}
            >
              {wortmarke}
            </div>
          )}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {kennung ? (
            <div
              style={{
                display: 'flex',
                marginBottom: OG_MASS.kennungAbstand,
                fontFamily: 'Text',
                fontWeight: 700,
                fontSize: OG_SCHRIFT.zeile,
                color: grund ? OG_FARBEN.weiss : OG_FARBEN.gold,
              }}
            >
              {kennung}
            </div>
          ) : null}
          <div
            style={{
              display: 'flex',
              fontFamily: 'Titel',
              fontWeight: 800,
              fontSize: titelSchriftgroesse(anzeige),
              lineHeight: OG_SCHRIFT.titelZeilenhoehe,
              letterSpacing: '-0.01em',
              wordBreak: 'break-word',
            }}
          >
            {anzeige}
          </div>
          {zeileAnzeige ? (
            <div
              style={{
                display: 'flex',
                marginTop: OG_MASS.zeileAbstand,
                fontFamily: 'Text',
                fontSize: OG_SCHRIFT.zeile,
                lineHeight: 1.35,
                color: grund ? OG_FARBEN.weiss : OG_FARBEN.gruen100,
              }}
            >
              {zeileAnzeige}
            </div>
          ) : null}
        </div>
      </div>
      <div style={{ display: 'flex', width: OG_MASS.fliese, height: '100%' }}>
        {foto ? (
          // eslint-disable-next-line @next/next/no-img-element -- Satori kennt nur <img>
          <img src={foto} alt="" width={OG_MASS.fliese} height={OG_GROESSE.height} />
        ) : ding ? (
          dingWand(ding)
        ) : isValidElement<Record<string, unknown>>(bild) ? (
          mitFesterFarbe(cloneElement(bild, { width: OG_MASS.fliese, height: OG_GROESSE.height, className: undefined }))
        ) : null}
      </div>
    </div>
  );
}

/** Glasur und Fliesenton je Bereich (wie „Weiter mit“ und die Menüfelder); Organisationen in ihrer eigenen Farbe. */
const GLASUR: Partial<Record<Bereich, { grund: string; ton: FliesenTon }>> = {
  moschee: { grund: OG_FARBEN.gruen950, ton: 'gruen' },
  islam: { grund: OG_FARBEN.zypresse, ton: 'zypresse' },
  organisationen: { grund: OG_FARBEN.gruen700, ton: 'koralle' },
  bildung: { grund: OG_FARBEN.salbei, ton: 'salbei' },
};

/**
 * Seiten mit eigenem Vorschaubild: alle Punkte des Menüs mit Namen, Beschreibung und Bereich. `ziel` ist das Muster der Route
 * (bei Organisationen mit Kürzel), damit `seitenbildFuer` auch Unterseiten zuordnet.
 */
export function seitenbilder(sprache: Sprache) {
  const texte = SPRACHDATEIEN[sprache].kopf as Record<string, unknown>;
  return baueMenues(
    (k) => String(texte[k]),
    (z) =>
      typeof z === 'string'
        ? z
        : 'params' in z
          ? Object.values(z.params ?? {}).reduce<string>((p, w) => p.replace(/\[\w+\]/, String(w)), z.pathname)
          : z.pathname,
    { hatim: true, newsletter: true },
  ).flatMap((m) => {
    const glasur = GLASUR[m.schluessel];
    return glasur
      ? m.punkte.map((p) => ({
          ...glasur,
          id: p.schluessel,
          ziel: p.href,
          titel: p.label,
          zeile: p.beschreibung,
          kennung: m.label,
          wand: m.schluessel as (typeof WAENDE_ALLE)[number],
        }))
      : [];
  });
}

/** Kennung des Vorschaubilds zu einem Pfad: die Seite selbst oder die Seite, zu der sie gehört; sonst undefined (Standardbild). */
export function seitenbildFuer(ziel: string | { pathname: string; params?: object }): string | undefined {
  const pfad =
    typeof ziel === 'string'
      ? ziel
      : Object.values(ziel.params ?? {}).reduce<string>((p, w) => p.replace(/\[\w+\]/, String(w)), ziel.pathname);
  return seitenbilder('de')
    .filter((s) => pfad === s.ziel || pfad.startsWith(`${s.ziel}/`))
    .sort((a, b) => b.ziel.length - a.ziel.length)[0]?.id;
}
