import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import type { Locale } from '@/i18n/routing';
import { datumKurz, uhrzeit } from '@/lib/i18n/format';
import { heuteBerlin } from '@/lib/zeit/heute';
import { ladeBesondereTage } from '@/server/queries/kalender';
import { ladeNachrichten } from '@/server/queries/nachrichten';
import { ladeVeranstaltungen } from '@/server/queries/veranstaltungen';
import { datumVon, LOCALE, tagTitel } from '../kalender/MonatsKalender';
import { dingFuerNachricht, istTrauer } from '../nachrichten/bildwahl';
import { dingFormen } from '../ornament/Dinge';
import { Schatten, Stern } from '../ornament/dinge/form';
import { textMitSprache } from '../Text';

export type Heute = {
  /** Was dort gerade steht, z. B. der Titel des nächsten Termins */
  zeile: string;
  lang?: string;
  /** Wann */
  wann: string;
  /** Gegenstand hinter der Tür statt des gewohnten (200 × 200, steht auf der Unterkante) */
  bild?: ReactNode;
};

/** Standkalender mit dem Tag des nächsten Termins */
function Kalenderblatt({ beginn, sprache }: { beginn: Date; sprache: Locale }) {
  const teil = (o: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(LOCALE[sprache], { timeZone: 'Europe/Berlin', ...o }).format(beginn);
  return (
    <>
      <path d="M34 188 60 60H140L166 188Z" className="fill-gold-tief" />
      <path d="M22 188H178V200H22Z" className="fill-gold-tief" />
      <path d="M30 26H170V184H30Z" className="fill-weiss" />
      <path d="M30 26H170V64H30Z" className="fill-koralle" />
      <path d="M30 184H170V190H30Z" className="fill-minze" />
      <path d="M58 14v22M142 14v22" strokeWidth="7" strokeLinecap="round" className="stroke-gold-tief" />
      <g textAnchor="middle" className="font-display font-bold">
        <text x="100" y="56" fontSize="23" className="fill-weiss">
          {teil({ weekday: 'short' }).replace('.', '')}
        </text>
        <text x="100" y="142" fontSize="82" className="fill-gruen-950">
          {teil({ day: 'numeric' })}
        </text>
        <text x="100" y="172" fontSize="23" className="fill-gruen-800">
          {teil({ month: 'short' }).replace('.', '')}
        </text>
      </g>
      <Schatten d="M160 64H170V184H160ZM22 194H178V200H22Z" />
    </>
  );
}

/** Die neueste Meldung als Blatt an der Sternnadel, darauf ihre Zeichnung */
function Meldungsblatt({ name }: { name: NonNullable<ReturnType<typeof dingFuerNachricht>> }) {
  const { formen, grund } = dingFormen(name);
  return (
    <g transform="rotate(-2 100 24)">
      <path d="M26 14H174V196H26Z" className="fill-weiss" />
      <path d="M38 32H162V136H38Z" style={{ fill: `var(--color-${grund.slice(3)})` }} />
      <g transform="translate(52 40) scale(0.48)">{formen}</g>
      <path d="M38 154H140M38 168H156M38 182H112" strokeWidth="6" strokeLinecap="round" className="stroke-minze" />
      <Schatten d="M166 14H174V196H166Z" />
      <Stern x={100} y={18} r={13} f="fill-koralle" />
      <Stern x={100} y={18} r={5} f="fill-gold" />
    </g>
  );
}

const termin = async (sprache: Locale): Promise<Heute | null> => {
  const v = (await ladeVeranstaltungen()).find((x) => !x.vergangen);
  if (!v) return null;
  const { text, lang } = textMitSprache(v.titel, sprache, { platzhalter: true });
  const beginn = new Date(v.beginn);
  const wann = v.ganztaegig ? datumKurz(beginn, sprache) : `${datumKurz(beginn, sprache)}, ${uhrzeit(beginn, sprache)}`;
  return text ? { zeile: text, lang, wann, bild: <Kalenderblatt beginn={beginn} sprache={sprache} /> } : null;
};

/** Ein Trauerfall wirbt nicht für die nächste Seite: Dann bleibt es beim Schaukasten */
const meldung = async (sprache: Locale): Promise<Heute | null> => {
  const [n] = await ladeNachrichten();
  if (!n || istTrauer(n.titel.de)) return null;
  const { text, lang } = textMitSprache(n.titel, sprache, { platzhalter: true });
  const ding = dingFuerNachricht({ titel: n.titel.de, kategorie: n.kategorie });
  return text
    ? { zeile: text, lang, wann: datumKurz(new Date(n.veroeffentlichtAm), sprache), bild: ding ? <Meldungsblatt name={ding} /> : undefined }
    : null;
};

const besondererTag = async (sprache: Locale): Promise<Heute | null> => {
  const [heute, t] = await Promise.all([heuteBerlin(), getTranslations('kalender')]);
  const tag = (await ladeBesondereTage(heute.datum, `${heute.jahr + 1}-12-31`)).find((x) => x.datum >= heute.datum);
  if (!tag) return null;
  const wann = datumKurz(datumVon(tag.datum), sprache);
  return { zeile: tagTitel(tag, sprache, (k) => t(k as 'titel')), wann: tag.vorlaeufig ? `${wann} (${t('vorlaeufig')})` : wann };
};

const QUELLEN: Partial<Record<string, (sprache: Locale) => Promise<Heute | null>>> = {
  veranstaltungen: termin,
  nachrichten: meldung,
  'unser-jahr': besondererTag,
};

/**
 * Was hinter der Tür von „Weiter mit“ heute steht (ADR 0055, Welle 28), aus den Abfragen der Zielseite. Ziele ohne Tagesdaten behalten
 * Gegenstand und Beschreibung.
 */
export const heuteHinter = (ziel: string, sprache: Locale): Promise<Heute | null> => QUELLEN[ziel]?.(sprache) ?? Promise.resolve(null);
