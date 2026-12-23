import '@/app/gestaltung/aushang.css';
import type { JSONContent } from '@tiptap/core';
import type { CSSProperties, ReactNode } from 'react';
import { Gitter } from '@/components/website/ornament/Gitter';
import { textMitSprache } from '@/components/website/Text';
import { mitStrich } from '@/components/website/umbruch';
import { Link } from '@/i18n/link';
import { datumLang } from '@/lib/i18n/format';
import type { Sprache } from '@/lib/i18n/inhalt';
import { klartext } from '@/lib/inhalt/tiptap';
import type { NachrichtDaten } from '@/server/queries/nachrichten';
import { NachrichtBild } from './NachrichtBild';

/** Bis zu so vielen Wörtern ist ein Beitrag eine kurze Meldung */
const KURZ = 80;

/**
 * Kurze Meldung: wenige Wörter, nur schlichte Absätze. Arabischer Text (möglicher Koranvers) hängt nie am Brett – er bliebe sonst in
 * der Federschrift statt in der Koranschrift.
 */
export function istKurzmeldung(kurz: string, doc: JSONContent | null): boolean {
  if ((doc?.content ?? []).some((k) => k.type !== 'paragraph')) return false;
  const text = `${kurz} ${doc ? klartext(doc) : ''}`.trim();
  return text.split(/\s+/).length <= KURZ && !/\p{Script=Arabic}/u.test(text);
}

/**
 * Aushang (ADR 0055): das Format für kurze Meldungen. Links steht der Gegenstand groß in seiner Nische, rechts hängt das Blatt am Brett
 * mit Titel, Datum und dem ganzen Text; daneben die Blätter davor und danach. Beim Blättern wandern Bild und Titel des
 * Nachbarn auf den großen Platz (Seitenwechsel über `data-morph-karte`).
 */
export function Aushang({
  rueckweg,
  bild,
  kennung,
  titel,
  titelLang,
  titelStil,
  datum,
  fuss,
  nachbarn,
  children,
}: {
  rueckweg: ReactNode;
  /** Füllt die Fläche (`size-full`) */
  bild: ReactNode;
  kennung: ReactNode;
  titel: string;
  titelLang?: string;
  titelStil?: CSSProperties;
  datum: ReactNode;
  /** Absender und Teilen */
  fuss: ReactNode;
  nachbarn?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="aushang">
      <div className="aushang-bild">{bild}</div>
      <div className="aushang-brett">
        <Gitter art="acht" groesse={132} winkel={67.5} strich={1.6} className="aushang-gitter" />
        <div className="aushang-rueckweg">{rueckweg}</div>
        <article data-taglicht className="aushang-blatt">
          <span aria-hidden className="aushang-nadel sternform" />
          {kennung}
          <h1
            lang={titelLang}
            style={titelStil}
            className="text-36 leading-tight font-bold text-balance wrap-break-word hyphens-auto md:text-48 md:leading-[1.08]"
          >
            {mitStrich(titel)}
          </h1>
          <p className="text-20 leading-snug">{datum}</p>
          <div className="aushang-text">{children}</div>
          <div className="aushang-fuss">{fuss}</div>
        </article>
        {nachbarn}
      </div>
    </section>
  );
}

/** Die Blätter davor und danach (nach Datum); eines fehlt am Anfang und am Ende der Reihe */
export function Nachbarblaetter({
  name,
  neuer,
  aelter,
  texte,
  sprache,
}: {
  name: string;
  neuer?: NachrichtDaten;
  aelter?: NachrichtDaten;
  texte: { neuer: string; aelter: string; foto: string };
  sprache: Sprache;
}) {
  const blaetter = [
    { n: neuer, wort: texte.neuer },
    { n: aelter, wort: texte.aelter },
  ];
  if (!neuer && !aelter) return null;
  return (
    <nav aria-label={name} className="aushang-nachbarn">
      <ul>
        {blaetter.map(({ n, wort }) => {
          if (!n) return null;
          const titel = textMitSprache(n.titel, sprache);
          return (
            <li key={wort} data-morph-karte={`n-${n.slug}`} data-taglicht className="aushang-nachbar group">
              <span aria-hidden className="aushang-nadel sternform" />
              <span className="aushang-nachbar-bild">
                <NachrichtBild morph="bild" beschriftung={texte.foto} n={n} className="size-full" />
              </span>
              <span className="flex min-w-0 flex-col gap-1">
                <span className="text-16 font-bold text-gruen-800">{wort}</span>
                <Link
                  href={{ pathname: '/nachrichten/[slug]', params: { slug: n.slug } }}
                  lang={titel.lang}
                  data-morph="titel"
                  className="font-display text-20 leading-tight font-bold wrap-break-word hyphens-auto text-tinte no-underline after:absolute after:inset-0 hover:text-gruen-800"
                >
                  {titel.text}
                </Link>
                <time dateTime={n.veroeffentlichtAm} className="text-16 text-tinte-2">
                  {datumLang(new Date(n.veroeffentlichtAm), sprache)}
                </time>
              </span>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
