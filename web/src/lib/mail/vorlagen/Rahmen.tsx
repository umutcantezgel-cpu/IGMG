/* eslint-disable @next/next/no-head-element -- E-Mail-HTML, keine Next.js-Seite */
import type { CSSProperties, ReactNode } from 'react';
import { MAILFARBE as F, MAILMASS as M } from './farben';
import { Ziegelband } from './ziegelband';

/**
 * Gemeinsamer Mailrahmen in der Bauweise der Website (ADR 0055): Tiefgrün mit großem Betreff, darunter ein Ziegelband
 * in den Glasuren der Website, dann ruhiger Text in 18 px auf Weiß.
 * E-Mail-Programme kennen keine CSS-Variablen und keine Webfonts: Tabellen-Layout (role=presentation), Inline-Stile,
 * Hex-Werte nur aus farben.ts (Tokens aus web/src/app/globals.css), keine Bilder, kein SVG.
 * Schmale Bildschirme regelt eine Medienregel im <head>; Programme ohne sie zeigen die Desktop-Abstände.
 */

/** Stil mit Outlook-Eigenschaften, die die React-Typen nicht kennen (React schreibt `msoHide` als `mso-hide`). */
export type MailStil = CSSProperties & { msoHide?: string; msoLineHeightRule?: string; msoPaddingAlt?: string };

/** Schrift für Fließtext und Titel: Die Titelschrift der Website ist serifenlos, E-Mail-Programme haben sie nicht. */
export const SCHRIFT_TEXT = 'Arial, Helvetica, sans-serif';
export const SCHRIFT_TITEL = "'Trebuchet MS', Arial, Helvetica, sans-serif";

/** Hintergrund für Zellen: `bgcolor` als Rückfall für Outlook neben `background`. React-Typen kennen es nur für Tabellen, daher als Spread. */
export function hintergrund(farbe: string): { bgcolor: string } {
  return { bgcolor: farbe };
}

const MOBIL_CSS = `
@media (max-width: ${M.schmal}) {
  .igmg-kopf, .igmg-fuss { padding-left: ${M.abstand6} !important; padding-right: ${M.abstand6} !important; }
  .igmg-innen { padding: ${M.abstand6} !important; }
  .igmg-band td[height] { height: ${M.ziegelSchmal} !important; }
}`;

/** Outlook (Word-Darstellung) bekommt eine feste Breite von 600 px; andere Programme sehen nur Kommentare. */
const MSO_AUF =
  '<!--[if mso]><table role="presentation" width="600" align="center" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->';
const MSO_ZU = '<!--[if mso]></td></tr></table><![endif]-->';

/** Unsichtbarer Vorschautext: Fülltext nach dem Vorschautext, damit Programme keinen Textrest aus dem Körper zeigen. */
const VORSCHAU_FUELL = '\u034F\u200C\u00A0'.repeat(40);

const KOERPER: MailStil = {
  margin: 0,
  padding: 0,
  background: F.papier,
  color: F.tinte,
  fontFamily: SCHRIFT_TEXT,
  fontSize: M.text,
  lineHeight: '1.6',
  WebkitTextSizeAdjust: '100%',
};

/** Vorschautext nach dem üblichen Muster; `data-skip-in-text` hält ihn aus der Textfassung heraus. */
const VORSCHAU: MailStil = {
  display: 'none',
  maxHeight: M.aus,
  maxWidth: M.aus,
  opacity: 0,
  overflow: 'hidden',
  fontSize: M.haar,
  lineHeight: M.haar,
  color: F.papier,
  msoHide: 'all',
};

const KOPF: MailStil = {
  background: F.tiefgruen,
  color: F.weiss,
  padding: `${M.abstand8} ${M.abstand8} ${M.abstand8}`,
  fontFamily: SCHRIFT_TITEL,
  fontSize: M.text,
  fontWeight: 700,
  lineHeight: '1.3',
};

/** Betreff groß im Kopf; in der Textfassung entfällt er, dort steht er schon in der Betreffzeile. */
const TITEL: MailStil = {
  margin: `${M.abstand5} 0 0`,
  color: F.weiss,
  fontFamily: SCHRIFT_TITEL,
  fontSize: M.betreff,
  fontWeight: 700,
  lineHeight: '1.1',
};

const INNEN: MailStil = {
  padding: M.abstand8,
  background: F.weiss,
  color: F.tinte,
  fontFamily: SCHRIFT_TEXT,
  fontSize: M.text,
  lineHeight: '1.6',
};

const FUSS: MailStil = {
  padding: `${M.abstand5} ${M.abstand8}`,
  background: F.sand,
  color: F.tinte2,
  fontFamily: SCHRIFT_TEXT,
  fontSize: M.text,
  lineHeight: '1.5',
};

/**
 * Das Blatt der Mail: Kopf mit Betreff, Ziegelband, Inhalt, Fuß. `MailRahmen` setzt es in die E-Mail, die Vorschau des Newsletters
 * in der Verwaltung zeigt dasselbe Blatt (dort ohne eigene Überschrift, `titelTag`).
 */
export function MailBlatt({
  titel,
  kinder,
  fuss,
  titelTag: Titel = 'h1',
}: {
  titel: ReactNode;
  kinder: ReactNode;
  fuss: ReactNode;
  titelTag?: 'h1' | 'p';
}) {
  return (
    <table
      role="presentation"
      width="100%"
      cellPadding={0}
      cellSpacing={0}
      border={0}
      style={{ maxWidth: M.breite, background: F.weiss }}
      {...hintergrund(F.weiss)}
    >
      <tbody>
        <tr>
          <td className="igmg-kopf" style={KOPF} {...hintergrund(F.tiefgruen)}>
            IGMG Wetzlar
            <Titel data-skip-in-text="true" style={TITEL}>
              {titel}
            </Titel>
          </td>
        </tr>
        <tr>
          <td style={{ padding: 0 }}>
            <Ziegelband />
          </td>
        </tr>
        <tr>
          <td className="igmg-innen" style={INNEN} {...hintergrund(F.weiss)}>
            {kinder}
          </td>
        </tr>
        <tr>
          <td className="igmg-fuss" style={FUSS} {...hintergrund(F.sand)}>
            {fuss}
          </td>
        </tr>
      </tbody>
    </table>
  );
}

export function MailRahmen({
  sprache,
  titel,
  vorschau,
  kinder,
  fuss,
}: {
  sprache: string;
  titel: string;
  vorschau: string;
  kinder: ReactNode;
  fuss: ReactNode;
}) {
  return (
    <html lang={sprache}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="color-scheme" content="light" />
        <meta name="supported-color-schemes" content="light" />
        <title>{titel}</title>
        <style data-skip-in-text="true">{MOBIL_CSS}</style>
      </head>
      <body style={KOERPER} {...hintergrund(F.papier)}>
        <div data-skip-in-text="true" style={VORSCHAU}>
          {vorschau}
          {VORSCHAU_FUELL}
        </div>
        <table
          role="presentation"
          width="100%"
          cellPadding={0}
          cellSpacing={0}
          border={0}
          style={{ background: F.papier }}
          {...hintergrund(F.papier)}
        >
          <tbody>
            <tr>
              <td align="center" style={{ padding: `${M.abstand6} ${M.abstand3}` }} {...hintergrund(F.papier)}>
                <div dangerouslySetInnerHTML={{ __html: MSO_AUF }} />
                <MailBlatt titel={titel} kinder={kinder} fuss={fuss} />
                <div dangerouslySetInnerHTML={{ __html: MSO_ZU }} />
              </td>
            </tr>
          </tbody>
        </table>
      </body>
    </html>
  );
}
