import '@/app/gestaltung/wissen.css';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { CSSProperties } from 'react';
import { Gitter } from '@/components/website/ornament/Gitter';
import { mitStrich } from '@/components/website/umbruch';
import { Link } from '@/i18n/link';
import { klassen } from '@/lib/klassen';
import { EntwurfMarke } from './EntwurfMarke';
import { ThemaFliese } from './ThemaFliese';
import type { Anzeige, ThemaAnzeige } from './typen';

/** Plätze an der Wand, von der Mitte aus gezählt; bewohnt sind höchstens die beiden nächsten auf jeder Seite */
const PLAETZE = [-4, -3, -2, 2, 3, 4] as const;

const platz = (k: number, slug?: string) => ({ '--k': k, ...(slug ? { '--nische': `nische-${slug}` } : {}) }) as CSSProperties;

/** Eine Nische an ihrem Platz: Leibung, Ding und der Schatten, der auf den Nachbarn liegt */
function Nische({ slug, k, wandert }: { slug: string; k: number; wandert?: boolean }) {
  return (
    <span
      aria-hidden
      data-morph={wandert ? slug : undefined}
      data-k={Math.abs(k)}
      data-rand={k < 0 ? 'links' : k > 0 ? 'rechts' : undefined}
      className="nischenplatz"
      style={platz(k, slug)}
    >
      <span className="nischenplatz-laibung bogenform">
        <ThemaFliese slug={slug} />
      </span>
    </span>
  );
}

/** Weg zum Nachbarn: seine Nische an der Wand und das Schild auf dem Brett darunter gehören zum selben Verweis */
function Nachbar({ thema, k, text }: { thema: ThemaAnzeige; k: -1 | 1; text: string }) {
  const Pfeil = k < 0 ? ArrowLeft : ArrowRight;
  return (
    <Link
      href={{ pathname: '/islamisches-wissen/[thema]', params: { thema: thema.schluessel } }}
      rel={k < 0 ? 'prev' : 'next'}
      data-morph-karte="nische"
      data-k={k}
      className="nischenweg"
      style={platz(k)}
    >
      <Nische slug={thema.schluessel} k={k} wandert />
      {/* Von hier kommt beim Wechsel das Muster der Wand: Sie läuft einen Platz weiter (wissen.css) */}
      <span aria-hidden data-morph="muster" className="nischenwand-muster nischenwand-anlauf" style={platz(k)} />
      <span className="nischenweg-schild">
        <span className="nischenweg-richtung">
          <Pfeil aria-hidden className="size-5 shrink-0" />
          {text}
        </span>{' '}
        <span lang={thema.label.lang} className={klassen('nischenweg-name', thema.label.text.length > 24 && 'nischenweg-lang')}>
          {thema.label.text}
        </span>{' '}
        {thema.marke ? <EntwurfMarke text={thema.marke} className="text-16" /> : null}
      </span>
    </Link>
  );
}

/**
 * Kopf einer Themenseite (ADR 0055, Welle 16): die Wand mit den Nischen der Themen, und man steht vor einer. Sie ist groß und
 * erleuchtet, links und rechts stehen das vorige und das nächste Thema im Halbdunkel und sind die Wege dorthin; dahinter läuft die
 * Wand weiter. Beim Wechsel tragen die Nischen beider Seiten denselben Übergangsnamen, darum wandert die Wand (`wissen.css`).
 * Am ersten und letzten Thema bleibt der nächste Bogen leer. `kurz`: halbe Höhe für Themen ohne Text (Welle 21). Server-Komponente ohne Client-Code (K-12).
 */
export function Nischenwand({
  themen,
  aktuell,
  kennung,
  untertitel,
  kurz,
  texte,
}: {
  /** Themen mit Text und das eigene, in der Reihenfolge der Übersicht: Jeder Nachbar führt zu einem Text */
  themen: ThemaAnzeige[];
  aktuell: ThemaAnzeige;
  kennung: string;
  untertitel?: Anzeige | null;
  kurz?: boolean;
  texte: { vorher: string; naechster: string; weitere: string };
}) {
  const hier = themen.findIndex((th) => th.schluessel === aktuell.schluessel);
  const thema = (k: number) => (hier < 0 ? undefined : themen[hier + k]);
  const [vorher, naechster] = [thema(-1), thema(1)];
  return (
    <section aria-labelledby="thema-titel" data-kurz={kurz ? '' : undefined} className="nischenwand">
      <div aria-hidden className="nischenwand-muster">
        <Gitter art="acht" groesse={132} winkel={67.5} strich={1.6} className="size-full" />
      </div>
      <span aria-hidden className="nischenwand-licht" />
      <span aria-hidden className="nischenwand-brett" />
      {([...PLAETZE, ...(vorher ? [] : [-1]), ...(naechster ? [] : [1])] as number[]).map((k) => {
        const th = Math.abs(k) === 2 ? thema(k) : undefined;
        return th ? (
          <Nische key={k} slug={th.schluessel} k={k} />
        ) : (
          <span key={k} aria-hidden data-k={Math.abs(k)} className="nischenplatz nischenplatz-leer bogenform" style={platz(k)} />
        );
      })}
      <Nische slug={aktuell.schluessel} k={0} />
      <div className="nischenwand-text">
        <p className="nischenwand-kennung">
          {kennung === aktuell.label.text ? null : kennung}
          {aktuell.marke ? <EntwurfMarke text={aktuell.marke} /> : null}
        </p>
        <h1
          id="thema-titel"
          lang={aktuell.label.lang}
          className={klassen('nischenwand-titel', aktuell.label.text.length > 24 && 'nischenwand-lang')}
        >
          {mitStrich(aktuell.label.text)}
        </h1>
        {untertitel?.text ? (
          <p lang={untertitel.lang} className="nischenwand-kurz">
            {untertitel.text}
          </p>
        ) : null}
      </div>
      {vorher || naechster ? (
        <nav aria-label={texte.weitere} className="nischenwand-wege">
          {vorher ? <Nachbar thema={vorher} k={-1} text={texte.vorher} /> : null}
          {naechster ? <Nachbar thema={naechster} k={1} text={texte.naechster} /> : null}
        </nav>
      ) : null}
    </section>
  );
}
