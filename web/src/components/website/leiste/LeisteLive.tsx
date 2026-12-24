'use client';
'use no memo';

import '@/app/gestaltung/torweg.css';
import { ArrowRight, ChevronDown, Info, MapPin } from 'lucide-react';
import { type CSSProperties, useState } from 'react';
import Link from 'next/link';
import { Achtstern } from '@/components/website/Icons';
import { GEBET_ZEICHEN } from '@/components/website/gebetszeiten/zeichen';
import { berlinerDatum, naechstesGebet, restzeit, uhrzeitBerlin } from '@/lib/gebetszeiten/naechstes';
import { GEBETE, type Gebet, type GebetszeitTag } from '@/lib/gebetszeiten/typen';
import { klassen } from '@/lib/klassen';
import { minutenAus } from '@/lib/gebetszeiten/bogen';
import { useGebetstage } from '@/lib/gebetszeiten/useGebetstage';
import { useLicht } from './useLicht';

export type LeisteTexte = {
  label: string;
  ort: string;
  namen: Record<Gebet, string>;
  naechstes: string;
  /** In der Minute, in der eine Gebetszeit beginnt: „Jetzt: {gebet} · {zeit}“ */
  beginnt: string;
  verbleibt: string;
  /** Restzeit, wenn das nächste Gebet erst morgen ist („morgen · verbleibt: …“) */
  verbleibtMorgen: string;
  hinweis: string | null;
  alle: string;
  anzeigen: string;
  ausblenden: string;
  listeHeute: string;
  uhrSuffix: boolean;
  dauer: { std: string; min: string };
  locale: string;
  /** Kurzes Datum je Kalendertag, auf dem Server berechnet (`datumszeilen`, H-L01: kein Datumsformat beim Laden) */
  datumszeilen?: Record<string, string>;
};

/**
 * Nur eine der Fassungen (Startbühne: Telefon unter dem Namen, breit am unteren Rand, `zeiten` hinter dem Tor: allein die sechs
 * kleinen Zeiten); sonst stehen `breit` und `telefon` im selben Kasten
 */
export type LeistenTeil = 'breit' | 'telefon' | 'zeiten';

/** B-10 Gebetszeit-Wechsel: Hervorhebung wandert per Überblendung (Dauer `--dauer-wechsel`, Kurve `ease-standard`). */
const WECHSEL = 'transition-colors duration-(--dauer-wechsel) ease-standard';
/** Dauer des Einblendens für den neuen Namensbereich (`blendet-ein` liest `--dauer`). */
const DAUER_WECHSEL = { '--dauer': 'var(--dauer-wechsel)' } as CSSProperties;

/**
 * PrayerTimesBar (design/PrayerTimesBar.dc.html): Tageszeiten, nächstes Gebet und Restzeit rechnet der
 * Browser aus den zwischengespeicherten Zeiten (K-08). Restzeit ohne Live-Region (K-11: keine Daueransage).
 * Vor dem Einhängen zeigt die Leiste den Referenztag des Servers ohne Hervorhebung (keine Uhrzeit beim Prerender).
 * Bewegung nur bei einem Wechsel zwischen zwei Gebeten (B-10); beim ersten Laden steht alles sofort da.
 */
export function LeisteLive({
  tage: mitgebracht,
  referenz,
  alleHref,
  texte,
  teil,
}: {
  tage: GebetszeitTag[];
  referenz: string;
  alleHref: string;
  texte: LeisteTexte;
  teil?: LeistenTeil;
}) {
  const { jetzt, tage, bekannt } = useGebetstage(mitgebracht);
  const [aufgeklappt, setAufgeklappt] = useState(false);

  const datum = jetzt ? berlinerDatum(jetzt) : referenz;
  const index = Math.max(
    0,
    tage.findIndex((t) => t.datum === datum),
  );
  const heute = tage[index];
  const morgen = tage[index + 1] ?? null;
  const naechstes =
    jetzt && heute
      ? naechstesGebet({ datum: heute.datum, zeiten: heute }, morgen ? { datum: morgen.datum, zeiten: morgen } : null, jetzt, true)
      : null;
  const rest = naechstes ? restzeit(naechstes.restMs) : null;
  const restText = rest ? `${rest.stunden ? `${rest.stunden}${texte.dauer.std} ` : ''}${rest.minuten}${texte.dauer.min}` : '–';
  const zeit = (z: string) => (texte.uhrSuffix ? `${z} Uhr` : z);
  const datumText = jetzt ? (texte.datumszeilen?.[berlinerDatum(jetzt)] ?? '') : '';
  const uhrText = jetzt ? zeit(uhrzeitBerlin(jetzt)) : '';
  const naechstesName = naechstes ? texte.namen[naechstes.gebet] : '–';
  const naechstesZeit = naechstes ? zeit((naechstes.morgen ? morgen : heute)?.[naechstes.gebet] ?? '') : '';
  const restZeile = (naechstes?.morgen ? texte.verbleibtMorgen : texte.verbleibt).replace('{zeit}', restText);
  // Unsichtbare Platzhalter aller Formen (jedes Gebet, längste Uhrzeit, Restzeit heute/morgen): Der linke Block hat
  // vom Server an seine endgültige Breite – kein Verschieben der Karten nach dem Einhängen oder beim Gebetswechsel
  // Breite Fassung: jeder Name mit längster Uhrzeit (ohne Güneş, er zählt nicht als Gebet, siehe naechstesGebet)
  const platzWert = GEBETE.filter((g) => g !== 'gunes').map((g) => `${texte.namen[g]} · ${zeit('88:88')}`);
  /** Telefon: Name und Uhrzeit ohne „Uhr“; vor dem Rechnen (und ohne JavaScript) ein Strich statt einer Zeit ohne Namen */
  const kurz = naechstes ? `${naechstesName} · ${(naechstes.morgen ? morgen : heute)?.[naechstes.gebet] ?? '–'}` : '–';
  const platzKurz = GEBETE.filter((g) => g !== 'gunes').map((g) => `${texte.namen[g]} · 88:88`);
  const platzRest = [texte.verbleibt, texte.verbleibtMorgen].map((v) => v.replace('{zeit}', `88${texte.dauer.std} 88${texte.dauer.min}`));

  // B-10: Gewechselt wird erst, wenn ein bekanntes Gebet auf ein anderes folgt. Der Sprung von „noch keine Uhrzeit“
  // (Server) auf das erste Gebet nach dem Einhängen ist kein Wechsel und bleibt ohne Bewegung.
  const gebet = naechstes?.gebet ?? null;
  const [merke, setMerke] = useState<{ gebet: Gebet | null; gewechselt: boolean }>({ gebet: null, gewechselt: false });
  if (gebet !== merke.gebet) {
    setMerke({ gebet, gewechselt: merke.gewechselt || (merke.gebet !== null && gebet !== null) });
  }
  const gewechselt = merke.gewechselt;

  useLicht(heute, jetzt);
  // Der Augenblick (B-36): In der Minute, in der eine Gebetszeit beginnt, meldet die Leiste sie einmal
  const jetztUhr = jetzt ? uhrzeitBerlin(jetzt) : null;
  const beginnt = heute && jetztUhr ? GEBETE.find((g) => g !== 'gunes' && heute[g] === jetztUhr) : undefined;
  const beginntText =
    beginnt && heute ? texte.beginnt.replace('{gebet}', texte.namen[beginnt]).replace('{zeit}', zeit(heute[beginnt])) : '';

  // Eine sehr alte Fassung aus dem Vorrat kennt heute nicht mehr: Dann steht keine Zeit da statt einer falschen
  if (!heute || !bekannt) return null;

  // Lichtmarke: Anteil des Tages zwischen den gleich breiten Spalten (Mitte Spalte i = Zeit i)
  const minute = jetzt ? minutenAus(uhrzeitBerlin(jetzt)) : null;
  const marke = (() => {
    if (minute === null) return null;
    const z = GEBETE.map((g) => minutenAus(heute[g]));
    const i = z.findIndex((m, k) => minute >= m && minute < (z[k + 1] ?? Number.POSITIVE_INFINITY));
    if (i < 0) return 0;
    const bis = z[i + 1] ?? 24 * 60 + z[0];
    return Math.min(1, (i + 0.5 + (minute - z[i]) / Math.max(1, bis - z[i])) / GEBETE.length);
  })();

  /*
   * Eine Zeile statt eines Blocks (Redesign, ADR 0055): links das nächste Gebet mit Restzeit, daneben die sechs Zeiten auf
   * einer Linie, auf der die Lichtmarke durch den Tag wandert. Das nächste Gebet ist gefüllt (aria-current), nicht nur
   * farbig. Farben kommen aus dem Licht der Tageszeit; die Höhe ist in jedem Zustand gleich (kein Sprung, K-12).
   */
  const spalte = (g: Gebet, klein: boolean) => {
    const ist = naechstes?.gebet === g && !naechstes.morgen;
    const Icon = GEBET_ZEICHEN[g];
    const wechsel = gewechselt ? WECHSEL : undefined;
    return (
      <li
        key={g}
        aria-current={ist ? 'time' : undefined}
        className={klassen(
          'flex min-w-0 flex-col gap-y-0.5 rounded-md',
          klein
            ? 'items-start border border-licht-linie/40 px-3 py-2.5 gross:flex-row gross:flex-wrap gross:items-baseline gross:justify-between'
            : 'items-center px-1 py-1.5',
          ist && 'bg-licht-text text-licht-1',
          wechsel,
        )}
      >
        <span className={klassen('flex items-center gap-1.5 text-16 leading-tight', ist ? 'font-bold' : 'text-licht-text-2', wechsel)}>
          {klein ? <Icon aria-hidden className="size-4 shrink-0" /> : null}
          {texte.namen[g]}
        </span>
        <span className={klassen('font-display font-semibold tabular-nums', klein ? 'text-24 leading-tight' : 'text-20 leading-tight')}>
          {heute[g]}
        </span>
      </li>
    );
  };

  const sechs = (
    <ul aria-label={texte.listeHeute} className="grid grid-cols-3 gap-2 gross:grid-cols-1">
      {GEBETE.map((g) => spalte(g, true))}
    </ul>
  );
  if (teil === 'zeiten') return sechs;

  const hinweis = texte.hinweis ? (
    <span className="inline-flex items-center gap-1.5 text-16 text-licht-text-2">
      <Info aria-hidden className="size-4" />
      {texte.hinweis}
    </span>
  ) : null;

  // Breit (ab 768 px): nächstes Gebet, Tageslinie, Link
  const breit = (
    <div className="leiste-zeile mx-auto hidden max-w-(--container-inhalt) grid-cols-1 items-center gap-x-8 gap-y-2 px-6 py-3 md:grid lg:px-8 menu:raster-symbol-aktion">
      <div className="flex min-w-0 flex-wrap items-baseline gap-x-4 gap-y-0.5 menu:max-w-88 menu:flex-col">
        <span className="flex items-center gap-x-3 text-16 text-licht-text-2">
          {beginntText ? (
            <strong className="text-licht-text">{beginntText}</strong>
          ) : (
            <span className="leiste-still">{texte.naechstes}</span>
          )}
          {hinweis}
        </span>
        {/* Feste Breite: unsichtbare Platzhalter aller Formen; Name, Zeit und Restzeit blenden bei Wechsel ein (B-10) */}
        <span
          key={gebet ?? 'leer'}
          style={DAUER_WECHSEL}
          className={klassen('flex flex-wrap items-baseline gap-x-3 tabular-nums', !naechstes && 'invisible', gewechselt && 'blendet-ein')}
        >
          <span className="leiste-still grid font-display text-20 leading-tight font-semibold">
            {platzWert.map((p) => (
              <span key={p} aria-hidden className="invisible col-start-1 row-start-1">
                {p}
              </span>
            ))}
            <span className="col-start-1 row-start-1">
              {naechstesName}
              {naechstesZeit ? ` · ${naechstesZeit}` : ''}
            </span>
          </span>
          <span className="grid text-16 text-licht-text-2">
            {platzRest.map((p) => (
              <span key={p} aria-hidden className="invisible col-start-1 row-start-1">
                {p}
              </span>
            ))}
            <span className="col-start-1 row-start-1">{restZeile}</span>
          </span>
        </span>
      </div>
      <div className="leiste-tag relative min-w-0 pb-2.5">
        <ul aria-label={texte.listeHeute} className="grid grid-cols-6 gap-1">
          {GEBETE.map((g) => spalte(g, false))}
        </ul>
        <span aria-hidden className="absolute inset-x-0 bottom-0 h-px bg-licht-linie/60" />
        {marke === null ? null : (
          <span
            aria-hidden
            className="absolute bottom-0 size-3.5 -translate-x-1/2 translate-y-1/2 text-licht-glanz drop-shadow-sm"
            style={{ left: `${marke * 100}%` }}
          >
            <Achtstern className="size-full" />
          </span>
        )}
      </div>
      <Link
        href={alleHref}
        className="inline-flex min-h-12 shrink-0 druck items-center gap-2 rounded-pill border border-licht-text/40 px-5 font-bold text-licht-text no-underline transition duration-(--dauer-rueckmeldung) hover:border-licht-text hover:bg-licht-text hover:text-licht-1 max-menu:hidden"
      >
        <span className="leiste-still">{texte.alle}</span>
        <ArrowRight aria-hidden className="size-5" />
      </Link>
    </div>
  );

  /*
   * Telefon: links das nächste Gebet, rechts die Restzeit; an der Unterkante wandert die Lichtmarke durch den Tag. Antippen öffnet
   * alle sechs Zeiten, Ort, Datum und Herkunft der Zeiten. Auf Unterseiten teilt sich der Knopf die Zeile mit dem Weg
   * (`kopfzeile.css`): Dort steht nur Name und Uhrzeit, in fester Breite (Platzhalter), damit beim Laden nichts rückt.
   */
  const telefon = (
    <div className="leiste-telefon flex flex-col md:hidden">
      <button
        type="button"
        aria-expanded={aufgeklappt}
        aria-controls="leiste-alle"
        onClick={() => setAufgeklappt((a) => !a)}
        className="leiste-knopf flex min-h-13 w-full cursor-pointer items-center gap-3 px-4 text-left -outline-offset-4"
      >
        <span
          key={gebet ?? 'ohne'}
          style={DAUER_WECHSEL}
          className={klassen('flex min-w-0 flex-1 items-baseline justify-between gap-x-3 gross:flex-wrap', gewechselt && 'blendet-ein')}
        >
          <span className="sr-only">
            {texte.naechstes}
            {texte.hinweis ? ` · ${texte.hinweis}` : ''}:{' '}
          </span>
          <span className="leiste-naechstes grid font-display text-20 font-semibold whitespace-nowrap tabular-nums">
            {platzKurz.map((p) => (
              <span key={p} aria-hidden className="leiste-platz invisible col-start-1 row-start-1 h-0">
                {p}
              </span>
            ))}
            <span className="col-start-1 row-start-1">{beginntText || kurz}</span>
          </span>
          <span className={klassen('leiste-rest text-16 whitespace-nowrap text-licht-text-2 tabular-nums', beginntText && 'sr-only')}>
            <span className="sr-only">{restZeile}</span>
            <span aria-hidden>{restText}</span>
          </span>
        </span>
        <span className="sr-only">{aufgeklappt ? texte.ausblenden : texte.anzeigen}</span>
        <ChevronDown
          aria-hidden
          className={klassen(
            'size-6 shrink-0 motion-safe:transition-transform motion-safe:duration-(--dauer-wechsel) motion-safe:ease-feder',
            aufgeklappt && 'rotate-180',
          )}
        />
      </button>
      <span aria-hidden className="leiste-linie relative h-0.5 [overflow-x:clip] bg-licht-linie/30">
        {marke === null ? null : (
          <>
            <span className="absolute inset-y-0 left-0 bg-licht-glanz" style={{ width: `${marke * 100}%` }} />
            <Achtstern className="absolute top-1/2 z-10 size-3.5 -translate-1/2 text-licht-glanz" style={{ left: `${marke * 100}%` }} />
          </>
        )}
      </span>
      <div id="leiste-alle" hidden={!aufgeklappt} className="flex flex-col gap-3 px-4 pt-3 pb-4">
        <p className="flex items-center gap-1.5 text-16 text-licht-text-2">
          <MapPin aria-hidden className="size-4 shrink-0" />
          <span className="min-w-0 truncate">
            {texte.ort}
            {jetzt ? ` · ${datumText} · ${uhrText}` : ''}
          </span>
        </p>
        {hinweis}
        {sechs}
        <Link
          href={alleHref}
          className="flex min-h-12 druck items-center justify-center gap-2 rounded-pill bg-licht-knopf font-bold text-licht-knopf-text no-underline hover:text-licht-knopf-text"
        >
          <span>{texte.alle}</span>
          <ArrowRight aria-hidden className="size-5" />
        </Link>
      </div>
    </div>
  );

  return (
    <aside
      aria-label={texte.label}
      className={klassen(
        'relative text-licht-text',
        teil === 'telefon' ? 'leiste-auftakt md:hidden' : 'leiste-voll bg-licht-1',
        teil === 'breit' && 'max-md:hidden',
      )}
    >
      <p role="status" className="sr-only">
        {beginntText}
      </p>
      {teil === 'telefon' ? null : breit}
      {teil === 'breit' ? null : telefon}
    </aside>
  );
}
