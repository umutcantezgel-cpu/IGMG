/**
 * Farben für E-Mails (Inline-Stile, E-Mail-Programme kennen keine CSS-Variablen). Werte = Tokens aus
 * src/app/globals.css (--color-gruen-950, -700, tinte, tinte-2, sand, papier, linie und die Glasuren der Fliesen). Nur hier
 * als Hex erlaubt.
 */
export const MAILFARBE = {
  tiefgruen: '#0e3929',
  gruen: '#047857',
  tinte: '#10231c',
  tinte2: '#3d5048',
  sand: '#ecf6f5',
  papier: '#f7fbfb',
  linie: '#c4d5d4',
  weiss: '#ffffff',
  kobalt: '#19479a',
  gold: '#d7ae58',
  tuerkis: '#08707f',
  koralle: '#b23a1c',
} as const;

/**
 * Maße für E-Mails, aus demselben Grund wie die Farben nur hier als px erlaubt. Jeder Wert ist ein Token der Website
 * (tests/unit/token-spiegel.test.ts prüft das gegen src/app/globals.css): Schriftstufen text-18/24/36, Radius
 * --radius-pill, Abstände als Vielfache von --spacing (4 px). Dazu sieben feste Maße des Mailrahmens, die es auf der
 * Website nicht gibt: Outlook-Breite, Grenze für schmale Bildschirme, Ziegel (breit, schmal), Akzentlinie, Haarlinie, unsichtbarer Vorschautext.
 */
export const MAILMASS = {
  text: '18px', // --text-18
  zwischentitel: '24px', // --text-24
  betreff: '36px', // --text-36
  radiusKnopf: '999px', // --radius-pill
  abstand1: '4px', // 1 × --spacing
  abstand3: '12px', // 3 × --spacing
  abstand4: '16px', // 4 × --spacing
  abstand5: '20px', // 5 × --spacing (auch Zeilenhöhe im Knopf)
  abstand6: '24px', // 6 × --spacing
  abstand8: '32px', // 8 × --spacing
  knopfSenkrecht: '14px', // 3,5 × --spacing (py-3.5)
  knopfHoehe: '48px', // 12 × --spacing (min-h-12, Mindestgröße für Ziele)
  breite: '600px', // Mailrahmen: Outlook-Breite
  schmal: '480px', // Mailrahmen: schmale Bildschirme
  ziegel: '12px', // Mailrahmen: Höhe eines Ziegels im Band
  ziegelSchmal: '8px', // Mailrahmen: Höhe eines Ziegels auf schmalen Bildschirmen
  akzent: '2px', // Mailrahmen: Linie neben Zitaten
  haar: '1px', // Mailrahmen: Haarlinie und unsichtbarer Vorschautext
  aus: '0px', // Mailrahmen: ausgeblendeter Vorschautext
} as const;
