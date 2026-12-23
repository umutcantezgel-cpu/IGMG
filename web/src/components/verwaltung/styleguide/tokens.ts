/**
 * Designwerte der Nachschlageseite „Styleguide“ (V14, Blatt _lauf/blaetter/V14-verwaltung-styleguide.md).
 *
 * Diese Liste ist die Quelle der Seite. Jeder Eintrag nennt eine Variable aus `src/app/globals.css` (@theme) und den
 * Wert, den sie dort hat. `tests/unit/styleguide-tokens.test.ts` prüft gegen globals.css: Jeder Eintrag existiert mit
 * diesem Wert, keine Variable fehlt, Kontrastangaben stehen im Token-Kommentar, und die Beispielpaare ergeben die
 * genannten Verhältnisse. Verwendungstexte stehen in `messages/verwaltung/styleguide.json` (Schlüssel `schluessel`).
 *
 * `klasse` ist die Tailwind-Klasse, mit der die Seite den Token zeigt. Tailwind erzeugt Klassen nur aus vollständig im
 * Quelltext stehenden Namen, deshalb stehen sie hier ausgeschrieben und werden nicht zusammengesetzt.
 */

export type FarbGruppe = 'marke' | 'neutral' | 'glasuren' | 'status' | 'organisationen' | 'tags' | 'tajwid';

export type FarbToken = {
  /** CSS-Variable im Theme, z. B. `--color-gruen-700` */
  name: string;
  /** Wert wie in globals.css */
  wert: string;
  gruppe: FarbGruppe;
  /** Schlüssel der Verwendung unter `styleguide.farben.verwendungen` */
  schluessel: string;
  /** Tailwind-Klasse, mit der die Vorschau den Token als Fläche zeigt */
  klasse: string;
  /** Kontrastangabe: nur, wenn der Token-Kommentar in globals.css ein Verhältnis nennt */
  kontrast?: string;
};

/** Reihenfolge der Farbgruppen wie in globals.css. */
export const FARBGRUPPEN: readonly FarbGruppe[] = ['marke', 'neutral', 'glasuren', 'status', 'organisationen', 'tags', 'tajwid'];

export const FARBEN: readonly FarbToken[] = [
  { name: '--color-gruen-950', wert: '#0e3929', gruppe: 'marke', schluessel: 'gruen950', klasse: 'bg-gruen-950' },
  { name: '--color-gruen-800', wert: '#1b5d45', gruppe: 'marke', schluessel: 'gruen800', klasse: 'bg-gruen-800' },
  { name: '--color-gruen-700', wert: '#227355', gruppe: 'marke', schluessel: 'gruen700', klasse: 'bg-gruen-700' },
  { name: '--color-gruen-100', wert: '#d3f0e2', gruppe: 'marke', schluessel: 'gruen100', klasse: 'bg-gruen-100' },
  { name: '--color-gruen-50', wert: '#ebf9f2', gruppe: 'marke', schluessel: 'gruen50', klasse: 'bg-gruen-50' },
  { name: '--color-tinte', wert: '#10231c', gruppe: 'neutral', schluessel: 'tinte', klasse: 'bg-tinte' },
  { name: '--color-tinte-2', wert: '#3d5048', gruppe: 'neutral', schluessel: 'tinte2', klasse: 'bg-tinte-2' },
  { name: '--color-tinte-3', wert: '#55685f', gruppe: 'neutral', schluessel: 'tinte3', klasse: 'bg-tinte-3' },
  { name: '--color-rand', wert: '#6f8479', gruppe: 'neutral', schluessel: 'rand', klasse: 'bg-rand', kontrast: '≥ 3:1' },
  { name: '--color-linie', wert: '#c7d4cd', gruppe: 'neutral', schluessel: 'linie', klasse: 'bg-linie' },
  { name: '--color-sand', wert: '#edf4f0', gruppe: 'neutral', schluessel: 'sand', klasse: 'bg-sand' },
  { name: '--color-papier', wert: '#f8fbf9', gruppe: 'neutral', schluessel: 'papier', klasse: 'bg-papier' },
  { name: '--color-weiss', wert: '#ffffff', gruppe: 'neutral', schluessel: 'weiss', klasse: 'bg-weiss' },
  { name: '--color-zypresse', wert: '#1b5440', gruppe: 'glasuren', schluessel: 'zypresse', klasse: 'bg-zypresse', kontrast: '8,8:1' },
  { name: '--color-salbei', wert: '#366f5a', gruppe: 'glasuren', schluessel: 'salbei', klasse: 'bg-salbei', kontrast: '5,9:1' },
  { name: '--color-minze', wert: '#a5c9b8', gruppe: 'glasuren', schluessel: 'minze', klasse: 'bg-minze' },
  { name: '--color-tuerkis', wert: '#08707f', gruppe: 'glasuren', schluessel: 'tuerkis', klasse: 'bg-tuerkis', kontrast: '5,54:1' },
  { name: '--color-tuerkis-hell', wert: '#5fcbd6', gruppe: 'glasuren', schluessel: 'tuerkisHell', klasse: 'bg-tuerkis-hell' },
  { name: '--color-kobalt', wert: '#19479a', gruppe: 'glasuren', schluessel: 'kobalt', klasse: 'bg-kobalt' },
  { name: '--color-koralle', wert: '#b23a1c', gruppe: 'glasuren', schluessel: 'koralle', klasse: 'bg-koralle' },
  { name: '--color-gold', wert: '#d7ae58', gruppe: 'glasuren', schluessel: 'gold', klasse: 'bg-gold' },
  { name: '--color-lampe', wert: '#fff1c9', gruppe: 'glasuren', schluessel: 'lampe', klasse: 'bg-lampe' },
  { name: '--color-gold-tief', wert: '#664b11', gruppe: 'glasuren', schluessel: 'goldTief', klasse: 'bg-gold-tief' },
  { name: '--color-fehler', wert: '#af2b25', gruppe: 'status', schluessel: 'fehler', klasse: 'bg-fehler' },
  { name: '--color-fehler-toenung', wert: '#ffedea', gruppe: 'status', schluessel: 'fehlerToenung', klasse: 'bg-fehler-toenung' },
  { name: '--color-warnung', wert: '#81520a', gruppe: 'status', schluessel: 'warnung', klasse: 'bg-warnung' },
  { name: '--color-warnung-toenung', wert: '#fef2d9', gruppe: 'status', schluessel: 'warnungToenung', klasse: 'bg-warnung-toenung' },
  { name: '--color-info', wert: '#225899', gruppe: 'status', schluessel: 'info', klasse: 'bg-info' },
  { name: '--color-info-toenung', wert: '#e9f3ff', gruppe: 'status', schluessel: 'infoToenung', klasse: 'bg-info-toenung' },
  { name: '--color-org-at', wert: '#227355', gruppe: 'organisationen', schluessel: 'orgAt', klasse: 'bg-org-at' },
  { name: '--color-org-at-text', wert: '#1b5d45', gruppe: 'organisationen', schluessel: 'orgAtText', klasse: 'bg-org-at-text' },
  { name: '--color-org-at-toenung', wert: '#e7f8f0', gruppe: 'organisationen', schluessel: 'orgAtToenung', klasse: 'bg-org-at-toenung' },
  { name: '--color-org-kt', wert: '#592e81', gruppe: 'organisationen', schluessel: 'orgKt', klasse: 'bg-org-kt' },
  { name: '--color-org-kt-text', wert: '#592e81', gruppe: 'organisationen', schluessel: 'orgKtText', klasse: 'bg-org-kt-text' },
  { name: '--color-org-kt-toenung', wert: '#f7f0ff', gruppe: 'organisationen', schluessel: 'orgKtToenung', klasse: 'bg-org-kt-toenung' },
  { name: '--color-org-kgt', wert: '#9b255a', gruppe: 'organisationen', schluessel: 'orgKgt', klasse: 'bg-org-kgt' },
  { name: '--color-org-kgt-text', wert: '#9b255a', gruppe: 'organisationen', schluessel: 'orgKgtText', klasse: 'bg-org-kgt-text' },
  { name: '--color-org-kgt-toenung', wert: '#ffeef3', gruppe: 'organisationen', schluessel: 'orgKgtToenung', klasse: 'bg-org-kgt-toenung' },
  { name: '--color-org-gt', wert: '#2f8980', gruppe: 'organisationen', schluessel: 'orgGt', klasse: 'bg-org-gt', kontrast: '4,02:1' },
  { name: '--color-org-gt-text', wert: '#1b6059', gruppe: 'organisationen', schluessel: 'orgGtText', klasse: 'bg-org-gt-text' },
  { name: '--color-org-gt-toenung', wert: '#e6f7f4', gruppe: 'organisationen', schluessel: 'orgGtToenung', klasse: 'bg-org-gt-toenung' },
  { name: '--color-tag-bildung', wert: '#225899', gruppe: 'tags', schluessel: 'tagBildung', klasse: 'bg-tag-bildung' },
  { name: '--color-tag-bildung-bg', wert: '#e9f3ff', gruppe: 'tags', schluessel: 'tagBildungBg', klasse: 'bg-tag-bildung-bg' },
  { name: '--color-tag-veranstaltung', wert: '#81520a', gruppe: 'tags', schluessel: 'tagVeranstaltung', klasse: 'bg-tag-veranstaltung' },
  {
    name: '--color-tag-veranstaltung-bg',
    wert: '#fef2d9',
    gruppe: 'tags',
    schluessel: 'tagVeranstaltungBg',
    klasse: 'bg-tag-veranstaltung-bg',
  },
  { name: '--color-tag-jugend', wert: '#1b6059', gruppe: 'tags', schluessel: 'tagJugend', klasse: 'bg-tag-jugend' },
  { name: '--color-tag-jugend-bg', wert: '#e6f7f4', gruppe: 'tags', schluessel: 'tagJugendBg', klasse: 'bg-tag-jugend-bg' },
  { name: '--color-tag-wichtig', wert: '#af2b25', gruppe: 'tags', schluessel: 'tagWichtig', klasse: 'bg-tag-wichtig' },
  { name: '--color-tag-wichtig-bg', wert: '#ffedea', gruppe: 'tags', schluessel: 'tagWichtigBg', klasse: 'bg-tag-wichtig-bg' },
  { name: '--color-tag-neuigkeiten', wert: '#1b5d45', gruppe: 'tags', schluessel: 'tagNeuigkeiten', klasse: 'bg-tag-neuigkeiten' },
  { name: '--color-tag-neuigkeiten-bg', wert: '#ebf9f2', gruppe: 'tags', schluessel: 'tagNeuigkeitenBg', klasse: 'bg-tag-neuigkeiten-bg' },
  { name: '--color-tag-gemeinde', wert: '#3d5048', gruppe: 'tags', schluessel: 'tagGemeinde', klasse: 'bg-tag-gemeinde' },
  { name: '--color-tag-gemeinde-bg', wert: '#edf4f0', gruppe: 'tags', schluessel: 'tagGemeindeBg', klasse: 'bg-tag-gemeinde-bg' },
  // Koran-Leser: Tajwid-Familien (Schriftfarbe, je Familie zusätzlich ein Linienmuster)
  {
    name: '--color-tajwid-ghunna',
    wert: '#94430a',
    gruppe: 'tajwid',
    schluessel: 'tajwidGhunna',
    klasse: 'bg-tajwid-ghunna',
    kontrast: '6,57:1',
  },
  {
    name: '--color-tajwid-ikhfa',
    wert: '#2e6a1e',
    gruppe: 'tajwid',
    schluessel: 'tajwidIkhfa',
    klasse: 'bg-tajwid-ikhfa',
    kontrast: '6,30:1',
  },
  {
    name: '--color-tajwid-iqlab',
    wert: '#6a3d9a',
    gruppe: 'tajwid',
    schluessel: 'tajwidIqlab',
    klasse: 'bg-tajwid-iqlab',
    kontrast: '7,33:1',
  },
  {
    name: '--color-tajwid-qalqala',
    wert: '#1e5a96',
    gruppe: 'tajwid',
    schluessel: 'tajwidQalqala',
    klasse: 'bg-tajwid-qalqala',
    kontrast: '6,81:1',
  },
  {
    name: '--color-tajwid-madd',
    wert: '#a3271f',
    gruppe: 'tajwid',
    schluessel: 'tajwidMadd',
    klasse: 'bg-tajwid-madd',
    kontrast: '7,03:1',
  },
  {
    name: '--color-tajwid-stumm',
    wert: '#706a63',
    gruppe: 'tajwid',
    schluessel: 'tajwidStumm',
    klasse: 'bg-tajwid-stumm',
    kontrast: '5,12:1',
  },
];

export type SchriftgroesseToken = {
  /** CSS-Variable der Schriftgröße, z. B. `--text-48`; die Zeilenhöhe steht in `--text-48--line-height` */
  name: string;
  wert: string;
  zeile: string;
  /** Schlüssel für Rolle und Muster unter `styleguide.typografie` */
  schluessel: string;
  /** Klassen des Musters: Schriftfamilie, Größe, Gewicht */
  muster: string;
};

/** Schriftskala text-16 bis text-48, größte Stufe zuerst. */
export const SCHRIFTGROESSEN: readonly SchriftgroesseToken[] = [
  { name: '--text-48', wert: '3rem', zeile: '1.15', schluessel: 't48', muster: 'font-display text-48 font-semibold' },
  { name: '--text-36', wert: '2.25rem', zeile: '1.2', schluessel: 't36', muster: 'font-display text-36 font-semibold' },
  { name: '--text-30', wert: '1.875rem', zeile: '1.25', schluessel: 't30', muster: 'font-display text-30 font-semibold' },
  { name: '--text-24', wert: '1.5rem', zeile: '1.25', schluessel: 't24', muster: 'font-display text-24 font-semibold' },
  { name: '--text-20', wert: '1.25rem', zeile: '1.55', schluessel: 't20', muster: 'font-text text-20' },
  { name: '--text-18', wert: '1.125rem', zeile: '1.6', schluessel: 't18', muster: 'font-text text-18' },
  { name: '--text-16', wert: '1rem', zeile: '1.5', schluessel: 't16', muster: 'font-text text-16 font-bold' },
];

/** Laufweite der Überschriften. */
export const LAUFWEITE = { name: '--tracking-titel', wert: '-0.025em', klasse: 'tracking-titel' } as const;
/** Einmalcodes (TOTP, Wiederherstellungscodes): Ziffern deutlich getrennt. */
export const LAUFWEITE_CODE = { name: '--tracking-code', wert: '0.3em', klasse: 'tracking-code' } as const;
export const LAUFWEITEN = [LAUFWEITE, LAUFWEITE_CODE] as const;

export type SchriftToken = {
  name: string;
  /** Schriftstapel wie in globals.css */
  wert: string;
  /** Klasse, die die Schriftfamilie setzt */
  klasse: string;
  /** Schlüssel unter `styleguide.typografie.schriftVerwendung` und `schriftMuster` */
  schluessel: 'text' | 'display' | 'feder' | 'kufi' | 'arabisch' | 'quran' | 'arabischUi';
};

export const SCHRIFTEN: readonly SchriftToken[] = [
  { name: '--font-text', wert: "var(--schrift-text), 'Source Sans 3', system-ui, sans-serif", klasse: 'font-text', schluessel: 'text' },
  { name: '--font-display', wert: 'var(--schrift-titel), system-ui, sans-serif', klasse: 'font-display', schluessel: 'display' },
  { name: '--font-feder', wert: 'var(--schrift-feder), Georgia, serif', klasse: 'font-feder', schluessel: 'feder' },
  { name: '--font-kufi', wert: 'var(--schrift-kufi), var(--schrift-arabisch), serif', klasse: 'font-kufi', schluessel: 'kufi' },
  { name: '--font-arabic', wert: 'var(--schrift-arabisch), serif', klasse: 'font-arabic', schluessel: 'arabisch' },
  { name: '--font-quran', wert: 'schriftQuran, var(--schrift-arabisch), serif', klasse: 'font-quran', schluessel: 'quran' },
  // Lern-App (ADR 0044): nur im Wurzel-Layout der Lern-App geladen; hier erscheint der Rückfall
  {
    name: '--font-arabisch-ui',
    wert: 'var(--schrift-arabisch-ui, system-ui), var(--schrift-text), system-ui, sans-serif',
    klasse: 'font-arabisch-ui',
    schluessel: 'arabischUi',
  },
];

/** Basis aller Abstände: ein Schritt des Rasters. */
export const ABSTAND_BASIS = { name: '--spacing', wert: '0.25rem' } as const;

/** Schritte, mit denen die Seite Abstände zeigt; die Klasse `w-N` nutzt dieselbe Basis. */
export const ABSTAENDE: readonly { schritt: number; klasse: string }[] = [
  { schritt: 1, klasse: 'w-1' },
  { schritt: 2, klasse: 'w-2' },
  { schritt: 3, klasse: 'w-3' },
  { schritt: 4, klasse: 'w-4' },
  { schritt: 6, klasse: 'w-6' },
  { schritt: 8, klasse: 'w-8' },
  { schritt: 12, klasse: 'w-12' },
  { schritt: 16, klasse: 'w-16' },
  { schritt: 24, klasse: 'w-24' },
];

export type RadiusToken = { name: string; wert: string; klasse: string; schluessel: string };

export const RADIEN: readonly RadiusToken[] = [
  { name: '--radius-sm', wert: '4px', klasse: 'rounded-sm', schluessel: 'sm' },
  { name: '--radius-md', wert: '8px', klasse: 'rounded-md', schluessel: 'md' },
  { name: '--radius-lg', wert: '14px', klasse: 'rounded-lg', schluessel: 'lg' },
  { name: '--radius-pill', wert: '999px', klasse: 'rounded-pill', schluessel: 'pill' },
];

export type SchattenToken = { name: string; wert: string; klasse: string; schluessel: string };

export const SCHATTEN: readonly SchattenToken[] = [
  { name: '--shadow-s1', wert: '0 1px 2px rgba(14, 57, 41, 0.06)', klasse: 'shadow-s1', schluessel: 's1' },
  { name: '--shadow-s2', wert: 'calc(var(--sonne-r, 0) * -8px) 6px 20px rgba(14, 57, 41, 0.1)', klasse: 'shadow-s2', schluessel: 's2' },
  { name: '--shadow-s3', wert: 'calc(var(--sonne-r, 0) * -28px) 24px 64px rgba(14, 57, 41, 0.22)', klasse: 'shadow-s3', schluessel: 's3' },
];

/**
 * Beispielpaare aus dem Design (Styleguide.dc.html, Abschnitt Accessibility). `verhaeltnis` und `stufe` sind die Angaben
 * des Designs; der Test rechnet sie aus den Token-Werten nach.
 */
export const KONTRASTBEISPIELE: readonly {
  schluessel: string;
  vordergrund: string;
  hintergrund: string;
  verhaeltnis: string;
  stufe: 'AA' | 'AAA';
  klasse: string;
}[] = [
  {
    schluessel: 'weissAufGruen700',
    vordergrund: '--color-weiss',
    hintergrund: '--color-gruen-700',
    verhaeltnis: '5,75:1',
    stufe: 'AA',
    klasse: 'bg-gruen-700 text-weiss',
  },
  {
    schluessel: 'gruen800AufToenung',
    vordergrund: '--color-gruen-800',
    hintergrund: '--color-gruen-50',
    verhaeltnis: '7,18:1',
    stufe: 'AAA',
    klasse: 'bg-gruen-50 text-gruen-800',
  },
];

/** Fluide Werte (Kern K-005): wachsen zwischen Telefon und Computer; Untergrenze und Obergrenze stehen im clamp(). */
export type FliessendToken = {
  /** CSS-Variable, z. B. `--text-display-1` oder `--spacing-abschnitt` */
  name: string;
  /** Wert wie in globals.css: clamp(Untergrenze, Mitte, Obergrenze) */
  wert: string;
  /** Untergrenze, wie sie im clamp() steht */
  min: string;
  /** Obergrenze, wie sie im clamp() steht */
  max: string;
  /** Schlüssel für Rolle und Muster unter `styleguide.<bereich>` */
  schluessel: string;
};

/** Anzeigestufen: Muster `text-display-1` und `text-display-2`; die Zeilenhöhe steht in `${name}--line-height`. */
export type AnzeigeToken = FliessendToken & {
  zeile: string;
  /** Klassen des Musters: Schriftfamilie, Größe, Gewicht */
  muster: string;
};

export const ANZEIGESTUFEN: readonly AnzeigeToken[] = [
  {
    name: '--text-buehne',
    wert: 'clamp(3.25rem, 1.021rem + 9.143vw, 9.25rem)',
    min: '3.25rem',
    max: '9.25rem',
    zeile: '0.92',
    schluessel: 'buehne',
    muster: 'font-display text-buehne font-semibold',
  },
  {
    name: '--text-ziffer',
    wert: 'clamp(3.5rem, 2.386rem + 4.571vw, 6.5rem)',
    min: '3.5rem',
    max: '6.5rem',
    zeile: '0.9',
    schluessel: 'ziffer',
    muster: 'font-display text-ziffer font-semibold tabular-nums',
  },
  {
    name: '--text-display-1',
    wert: 'clamp(2.5rem, 1.571rem + 3.81vw, 5rem)',
    min: '2.5rem',
    max: '5rem',
    zeile: '1.12',
    schluessel: 'display1',
    muster: 'font-display text-display-1 font-semibold',
  },
  {
    name: '--text-display-2',
    wert: 'clamp(2rem, 1.536rem + 1.905vw, 3.25rem)',
    min: '2rem',
    max: '3.25rem',
    zeile: '1.15',
    schluessel: 'display2',
    muster: 'font-display text-display-2 font-semibold',
  },
  {
    name: '--text-arabisch-1',
    wert: 'clamp(1.875rem, 1.643rem + 0.952vw, 2.5rem)',
    min: '1.875rem',
    max: '2.5rem',
    zeile: '2.3',
    schluessel: 'arabisch1',
    muster: 'font-quran text-arabisch-1',
  },
  {
    name: '--text-arabisch-2',
    wert: 'clamp(1.5rem, 1.361rem + 0.571vw, 1.875rem)',
    min: '1.5rem',
    max: '1.875rem',
    zeile: '2.2',
    schluessel: 'arabisch2',
    muster: 'font-quran text-arabisch-2',
  },
  {
    name: '--text-arabisch-3',
    wert: 'clamp(1.25rem, 1.157rem + 0.381vw, 1.5rem)',
    min: '1.25rem',
    max: '1.5rem',
    zeile: '2.1',
    schluessel: 'arabisch3',
    muster: 'font-arabic text-arabisch-3',
  },
];

/** Abschnittsabstände: Klasse `py-abschnitt` und `py-abschnitt-klein`. */
export const ABSCHNITTSABSTAENDE: readonly (FliessendToken & { klasse: string })[] = [
  {
    name: '--spacing-abschnitt',
    wert: 'clamp(3rem, 2.071rem + 3.81vw, 5.5rem)',
    min: '3rem',
    max: '5.5rem',
    klasse: 'py-abschnitt',
    schluessel: 'gross',
  },
  {
    name: '--spacing-abschnitt-klein',
    wert: 'clamp(2.5rem, 1.757rem + 3.048vw, 4.5rem)',
    min: '2.5rem',
    max: '4.5rem',
    klasse: 'py-abschnitt-klein',
    schluessel: 'klein',
  },
];

/** Ein Token mit Wert, Tailwind-Klasse und Schlüssel für die Texte. */
export type WertToken = { name: string; wert: string; klasse: string; schluessel: string };

/** Zeilenhöhen: Überschriften in Karten und Abschnitten, Einleitungen in 20 px (Kern K-005, K-006). */
export const ZEILENHOEHEN: readonly WertToken[] = [
  { name: '--leading-ueberschrift', wert: '1.2', klasse: 'leading-ueberschrift', schluessel: 'ueberschrift' },
  { name: '--leading-einleitung', wert: '1.55', klasse: 'leading-einleitung', schluessel: 'einleitung' },
];

/** Breiten: Seiteninhalt, Fließtext und Einleitung. */
export const BREITEN: readonly WertToken[] = [
  { name: '--container-inhalt', wert: '84rem', klasse: 'max-w-inhalt', schluessel: 'inhalt' },
  { name: '--container-text', wert: '52ch', klasse: 'max-w-text', schluessel: 'text' },
  { name: '--container-einleitung', wert: '47.5rem', klasse: 'max-w-einleitung', schluessel: 'einleitung' },
  { name: '--container-seitenkopf', wert: '55rem', klasse: 'max-w-seitenkopf', schluessel: 'seitenkopf' },
  { name: '--container-dialog', wert: '42.5rem', klasse: 'max-w-dialog', schluessel: 'dialog' },
  { name: '--container-assistent', wert: '26rem', klasse: 'max-w-assistent', schluessel: 'assistent' },
  { name: '--container-lesen', wert: '46rem', klasse: 'max-w-lesen', schluessel: 'lesen' },
];

/** Haltepunkte; die Klasse nennt die Variante, z. B. `verwaltung:`. */
export const HALTEPUNKTE: readonly WertToken[] = [
  { name: '--breakpoint-md', wert: '48rem', klasse: 'md:', schluessel: 'md' },
  { name: '--breakpoint-verwaltung', wert: '56.25rem', klasse: 'verwaltung:', schluessel: 'verwaltung' },
  { name: '--breakpoint-menu', wert: '77.5rem', klasse: 'menu:', schluessel: 'menu' },
];

/** Kurven (Kern K-005, K-007): `ease-standard`, `ease-eintritt`, `ease-feder`, `ease-austritt`. */
export const KURVEN: readonly WertToken[] = [
  { name: '--ease-standard', wert: 'cubic-bezier(0.2, 0, 0, 1)', klasse: 'ease-standard', schluessel: 'standard' },
  {
    name: '--ease-eintritt',
    wert: 'linear(0, 0.018 2%, 0.09 5%, 0.475 16%, 0.566 19%, 0.645 22%, 0.713 25%, 0.785 29%, 0.829 32%, 0.874 36%, 0.908 40%, 0.939 45%, 0.978 57%, 0.994 72%, 1)',
    klasse: 'ease-eintritt',
    schluessel: 'eintritt',
  },
  {
    name: '--ease-feder',
    wert: 'linear(0, 0.02 2%, 0.043 3%, 0.106 5%, 0.232 8%, 0.466 13%, 0.598 16%, 0.714 19%, 0.78 21%, 0.837 23%, 0.907 26%, 0.958 29%, 0.995 32%, 1.028 37%, 1.038 43%, 1.003 70%, 1)',
    klasse: 'ease-feder',
    schluessel: 'feder',
  },
  { name: '--ease-austritt', wert: 'cubic-bezier(0.3, 0, 0.8, 0.15)', klasse: 'ease-austritt', schluessel: 'austritt' },
];

/** Dauern (Kern K-007): stehen in `:root`, nicht in `@theme`; die Klasse ist `duration-(…)`. */
export const DAUERN: readonly WertToken[] = [
  { name: '--dauer-rueckmeldung', wert: '150ms', klasse: 'duration-(--dauer-rueckmeldung)', schluessel: 'rueckmeldung' },
  { name: '--dauer-wechsel', wert: '320ms', klasse: 'duration-(--dauer-wechsel)', schluessel: 'wechsel' },
  { name: '--dauer-geste', wert: '480ms', klasse: 'duration-(--dauer-geste)', schluessel: 'geste' },
  { name: '--dauer-auftritt', wert: '640ms', klasse: 'duration-(--dauer-auftritt)', schluessel: 'auftritt' },
  { name: '--dauer-moment', wert: '1200ms', klasse: 'duration-(--dauer-moment)', schluessel: 'moment' },
];

/** Ebenen (Kern K-005): stehen in `:root`; die Klasse ist `z-(…)`, aufsteigend nach Rang. */
export const EBENEN: readonly WertToken[] = [
  { name: '--ebene-kopf', wert: '40', klasse: 'z-(--ebene-kopf)', schluessel: 'kopf' },
  { name: '--ebene-player', wert: '45', klasse: 'z-(--ebene-player)', schluessel: 'player' },
  { name: '--ebene-overlay', wert: '50', klasse: 'z-(--ebene-overlay)', schluessel: 'overlay' },
  { name: '--ebene-dialog', wert: '60', klasse: 'z-(--ebene-dialog)', schluessel: 'dialog' },
  { name: '--ebene-toast', wert: '70', klasse: 'z-(--ebene-toast)', schluessel: 'toast' },
  { name: '--ebene-sprung', wert: '100', klasse: 'z-(--ebene-sprung)', schluessel: 'sprung' },
];

/** Abschnitte der Seite in Reihenfolge; Schlüssel für Sprungnavigation und Überschriften. */
export const ABSCHNITTE = [
  'himmel',
  'ornament',
  'farben',
  'typografie',
  'abstaende',
  'raster',
  'radien',
  'schatten',
  'knoepfe',
  'felder',
  'pillen',
  'karten',
  'meldungen',
  'bewegung',
  'ebenen',
  'barrierefreiheit',
] as const;

/** Die sechs Himmel (`data-licht`), in der Reihenfolge des Tages. */
export const LICHTZEITEN = ['imsak', 'gunes', 'ogle', 'ikindi', 'aksam', 'yatsi'] as const;

/** Rem-Wert wie `0.25rem` in Pixel bei 16 px Basisschrift. */
export function remZuPx(rem: string): number {
  return Number.parseFloat(rem) * 16;
}
