'use client';

import { Download, Printer, Share2, Shuffle } from 'lucide-react';
import { LadeStern } from '@/components/website/ornament/LadeStern';
import { memo, type ReactNode, useDeferredValue, useId, useMemo, useState } from 'react';
import { SpeicherBalken } from '@/components/verwaltung/SpeicherBalken';
import {
  alsSuche,
  type Angaben,
  FORMATE,
  type Format,
  GLASUREN,
  type Glasur,
  SPRACHEN,
  TEXTFELDER,
  type Textfeld,
  VORLAGEN,
} from '@/lib/aushang/angaben';
import { stern } from '@/lib/ornament/geometrie';
import { cn } from '@/lib/utils';
import { Blatt } from './Blatt';

export type WerkstattTexte = {
  format: string;
  formate: Record<Format, string>;
  vorlage: string;
  vorlagen: Record<(typeof VORLAGEN)[number], string>;
  glasur: string;
  glasuren: Record<Glasur, string>;
  sprache: string;
  sprachen: Record<(typeof SPRACHEN)[number], string>;
  fliesen: string;
  texte: string;
  feld: Record<Textfeld | 'datum', string>;
  tagzeileHinweis: string;
  qr: string;
  drucken: string;
  speichern: string;
  teilen: string;
  laeuft: string;
  fehler: string;
  vorschau: string;
  beispielTitel: string;
};

const STERN = stern(8, 17, 17 * 0.7654);
const SCHRIFT = { titel: 'var(--font-display)', text: 'var(--font-text)' };
const FELD = 'min-h-12 w-full rounded-md border-2 border-rand bg-weiss px-4 text-18';
/** Eine Wahl: oben das kleine Blatt, darunter der Name; das gewählte Blatt trägt einen Rahmen und einen Balken in Koralle */
const WAHL =
  'group/wahl relative flex min-h-12 min-w-0 cursor-pointer flex-col justify-end gap-2 border-b-6 border-transparent pb-2 text-center text-16 leading-tight font-bold hyphens-auto transition-colors duration-(--dauer-rueckmeldung) hover:border-rand has-checked:border-koralle has-focus-visible:outline-3 has-focus-visible:outline-offset-2 md:text-18';
const KNOPF =
  'inline-flex min-h-14 druck cursor-pointer items-center justify-center gap-3 rounded-pill px-6 text-18 font-bold transition duration-(--dauer-rueckmeldung) disabled:opacity-60 max-md:grow max-md:gap-2 max-md:px-3 max-md:text-16';

/** Kleines Blatt in echt: zeigt den Aufbau mit dem eigenen Text und der gewählten Farbe. Dekorativ, der Name steht darunter. */
const Kleinblatt = memo(function Kleinblatt({ a, adresse }: { a: Angaben; adresse: string }) {
  const { breite } = FORMATE[a.format];
  return (
    <span aria-hidden className="@container pointer-events-none block w-full overflow-clip shadow-s2">
      <Blatt
        a={a}
        m={(px) => `${((px / breite) * 100).toFixed(3)}cqw`}
        schrift={SCHRIFT}
        symbol="/symbole/symbol-512.png"
        adresse={adresse}
      />
    </span>
  );
});

/**
 * Aushang-Werkstatt (ADR 0055): links das Blatt in echt, rechts Format, Aufbau, Farbe und Text. Der Aushang wird im Browser
 * gedruckt, Bilder zeichnet die Route `/api/verwaltung/aushang` aus denselben Angaben. Gespeichert wird nichts. Den Aufbau wählt man an
 * kleinen Blättern, die den eigenen Text schon zeigen.
 */
export function Werkstatt({
  start,
  titelJeSprache,
  adresse,
  texte: t,
}: {
  start: Angaben;
  /** Titel, Ort und Zeit des Termins je Sprache; beim Sprachwechsel übernommen, solange niemand etwas geändert hat */
  titelJeSprache: Partial<Record<Angaben['sprache'], Partial<Angaben>>>;
  adresse: string;
  texte: WerkstattTexte;
}) {
  const id = useId();
  const [a, setA] = useState(start);
  const [mitQr, setMitQr] = useState(true);
  const [laeuft, setLaeuft] = useState(false);
  const [fehler, setFehler] = useState(false);
  const setze = (neu: Partial<Angaben>) => setA((alt) => ({ ...alt, ...neu }));
  const blatt = useMemo<Angaben>(
    () => ({ ...a, titel: a.titel.trim() || t.beispielTitel, pfad: mitQr ? a.pfad : '' }),
    [a, mitQr, t.beispielTitel],
  );
  const { breite, hoehe } = FORMATE[a.format];
  // Die kleinen Blätter folgen beim Tippen mit etwas Abstand, damit das Feld flüssig bleibt
  const spaeter = useDeferredValue(blatt);
  const kleine = useMemo(
    () => Object.fromEntries(VORLAGEN.map((vorlage) => [vorlage, { ...spaeter, vorlage }])) as Record<(typeof VORLAGEN)[number], Angaben>,
    [spaeter],
  );

  async function gib(teilen: boolean) {
    setLaeuft(true);
    setFehler(false);
    try {
      const antwort = await fetch(`/api/verwaltung/aushang?${alsSuche(blatt)}`);
      if (!antwort.ok) throw new Error(String(antwort.status));
      const name = `${blatt.titel
        .toLocaleLowerCase('de')
        .replace(/[^\p{L}\p{N}]+/gu, '-')
        .replace(/^-|-$/g, '')}-${a.format}.png`;
      const datei = new File([await antwort.blob()], name, { type: 'image/png' });
      if (teilen && navigator.canShare?.({ files: [datei] })) await navigator.share({ files: [datei] });
      else {
        const url = URL.createObjectURL(datei);
        const link = document.createElement('a');
        link.href = url;
        link.download = name;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
      }
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) setFehler(true);
    }
    setLaeuft(false);
  }

  const wahl = <W extends string>(
    titel: string,
    feld: string,
    werte: readonly W[],
    aktuell: W,
    namen: Record<W, string>,
    waehle: (w: W) => void,
    { zeichen, raster = 'grid-cols-3' }: { zeichen?: (w: W) => ReactNode; raster?: string } = {},
  ) => (
    <fieldset className="border-t-2 border-tinte pt-4">
      <legend className="float-left mb-3 w-full font-display text-20 font-bold">{titel}</legend>
      <div className={cn('clear-both grid gap-x-4 gap-y-3', raster)}>
        {werte.map((w) => (
          <label key={w} className={WAHL}>
            <input type="radio" name={`${id}-${feld}`} checked={aktuell === w} onChange={() => waehle(w)} className="sr-only" />
            {zeichen?.(w)}
            {namen[w]}
          </label>
        ))}
      </div>
    </fieldset>
  );

  return (
    <div className="flex flex-col gap-8 print:block">
      <div className="grid items-start gap-x-12 gap-y-10 xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] print:block">
        <div className="xl:sticky xl:top-6">
          <div
            role="img"
            aria-label={t.vorschau.replace('{titel}', blatt.titel)}
            data-druckbild={a.format === 'aushang' ? 'aushang' : undefined}
            className="@container mx-auto w-full overflow-clip shadow-s2 print:shadow-none"
            style={{ maxWidth: `min(100%, ${((breite / hoehe) * 78).toFixed(1)}svh)` }}
          >
            <Blatt
              a={blatt}
              m={(px) => `${((px / breite) * 100).toFixed(3)}cqw`}
              schrift={SCHRIFT}
              symbol="/symbole/symbol-512.png"
              adresse={adresse}
            />
          </div>
        </div>

        <div className="flex flex-col gap-8 print:hidden">
          {wahl(t.format, 'format', Object.keys(FORMATE) as Format[], a.format, t.formate, (format) => setze({ format }), {
            raster: 'grid-cols-3 max-w-md items-end',
            zeichen: (f) => (
              <span
                aria-hidden
                className="mx-auto block w-14 bg-gruen-100 bg-linear-to-b from-tinte-3 from-0% to-tinte-3 bg-size-[60%_0.25rem] bg-position-[center_70%] bg-no-repeat shadow-s1 transition-colors group-has-checked/wahl:bg-gold group-has-checked/wahl:from-gruen-950 group-has-checked/wahl:to-gruen-950 md:w-16"
                style={{ aspectRatio: `${FORMATE[f].breite} / ${FORMATE[f].hoehe}` }}
              />
            ),
          })}
          {wahl(t.vorlage, 'vorlage', VORLAGEN, a.vorlage, t.vorlagen, (vorlage) => setze({ vorlage }), {
            zeichen: (v) => <Kleinblatt a={kleine[v]} adresse={adresse} />,
          })}
          {wahl(t.glasur, 'glasur', Object.keys(GLASUREN) as Glasur[], a.glasur, t.glasuren, (glasur) => setze({ glasur }), {
            raster: 'grid-cols-[repeat(auto-fill,minmax(6rem,1fr))]',
            zeichen: (g) => (
              <span
                aria-hidden
                data-taglicht
                className="relative block h-14 w-full overflow-clip"
                style={{ backgroundColor: `var(--color-${GLASUREN[g].grund})` }}
              >
                <svg viewBox="-20 -20 40 40" className="absolute inset-0 m-auto size-10">
                  <path d={STERN} fill={`var(--color-${GLASUREN[g].akzent})`} />
                </svg>
              </span>
            ),
          })}
          {a.vorlage === 'ziffer' ? null : (
            <button
              type="button"
              onClick={() => setze({ kennung: `${start.kennung}-${Math.floor(Math.random() * 1e6).toString(36)}`.slice(-120) })}
              className={cn(KNOPF, 'self-start border-2 border-tinte hover:bg-tinte hover:text-weiss')}
            >
              <Shuffle aria-hidden className="size-5" />
              {t.fliesen}
            </button>
          )}
          {wahl(t.sprache, 'sprache', SPRACHEN, a.sprache, t.sprachen, (sprache) => setze({ sprache, ...titelJeSprache[sprache] }), {
            raster: 'grid-cols-3 max-w-md',
          })}

          <fieldset className="border-t-2 border-tinte pt-4">
            <legend className="float-left mb-4 w-full font-display text-20 font-bold">{t.texte}</legend>
            <div className="clear-both grid gap-x-6 gap-y-5 sm:grid-cols-2">
              {(['titel', 'zweit', 'datum', 'tagzeile', 'zeit', 'ort', 'zusatz'] as const).map((f) => (
                <div key={f} className={cn('flex flex-col gap-1.5', ['titel', 'zweit', 'zusatz'].includes(f) && 'sm:col-span-2')}>
                  <label htmlFor={`${id}-${f}`} className="font-bold">
                    {t.feld[f]}
                  </label>
                  <input
                    id={`${id}-${f}`}
                    type={f === 'datum' ? 'date' : 'text'}
                    value={a[f]}
                    maxLength={f === 'datum' ? undefined : TEXTFELDER[f]}
                    aria-describedby={f === 'tagzeile' ? `${id}-tagzeile-hinweis` : undefined}
                    onChange={(e) => setze({ [f]: e.target.value })}
                    className={FELD}
                  />
                  {f === 'tagzeile' ? (
                    <p id={`${id}-tagzeile-hinweis`} className="text-16 text-tinte-2">
                      {t.tagzeileHinweis}
                    </p>
                  ) : null}
                </div>
              ))}
              {a.pfad ? (
                <label className="flex min-h-12 cursor-pointer items-center gap-3 font-bold sm:col-span-2">
                  <input type="checkbox" checked={mitQr} onChange={(e) => setMitQr(e.target.checked)} className="size-6 accent-gruen-700" />
                  {t.qr}
                </label>
              ) : null}
            </div>
          </fieldset>
        </div>
      </div>
      <div className="contents print:hidden">
        <SpeicherBalken>
          {a.format === 'aushang' ? (
            <button type="button" onClick={() => window.print()} className={cn(KNOPF, 'bg-gruen-950 text-weiss hover:bg-gruen-800')}>
              <Printer aria-hidden className="size-5" />
              {t.drucken}
            </button>
          ) : (
            <button
              type="button"
              disabled={laeuft}
              onClick={() => gib(true)}
              className={cn(KNOPF, 'bg-gruen-950 text-weiss hover:bg-gruen-800')}
            >
              <Share2 aria-hidden className="size-5" />
              {t.teilen}
            </button>
          )}
          <button
            type="button"
            disabled={laeuft}
            onClick={() => gib(false)}
            className={cn(KNOPF, 'border-2 border-tinte hover:bg-tinte hover:text-weiss')}
          >
            {laeuft ? <LadeStern className="size-5" /> : <Download aria-hidden className="size-5" />}
            {t.speichern}
          </button>
          <p role="status" className="basis-full text-16 empty:hidden">
            {laeuft ? t.laeuft : ''}
          </p>
          {fehler ? (
            <p role="alert" className="basis-full font-bold text-fehler">
              {t.fehler}
            </p>
          ) : null}
        </SpeicherBalken>
      </div>
    </div>
  );
}
