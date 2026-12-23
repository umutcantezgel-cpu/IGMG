'use client';

import { Download, LoaderCircle, Printer, Share2, Shuffle } from 'lucide-react';
import { type ReactNode, useId, useState } from 'react';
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

const SCHRIFT = { titel: 'var(--font-display)', text: 'var(--font-text)' };
const FELD = 'min-h-12 w-full rounded-md border-2 border-rand bg-weiss px-4 text-18';
const WAHL =
  'inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-pill border-2 border-rand bg-weiss px-5 font-bold transition-colors duration-(--dauer-rueckmeldung) hover:border-gruen-700 has-checked:border-gruen-950 has-checked:bg-gruen-950 has-checked:text-weiss has-focus-visible:outline-3 has-focus-visible:outline-offset-2';
const KNOPF =
  'inline-flex min-h-14 druck cursor-pointer items-center justify-center gap-3 rounded-pill px-6 text-18 font-bold transition duration-(--dauer-rueckmeldung) disabled:opacity-60';

/**
 * Aushang-Werkstatt (ADR 0055): links das Blatt in echt, rechts Format, Aufbau, Farbe und Text. Der Aushang wird im Browser
 * gedruckt, Bilder zeichnet die Route `/api/verwaltung/aushang` aus denselben Angaben. Gespeichert wird nichts.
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
  const blatt: Angaben = { ...a, titel: a.titel.trim() || t.beispielTitel, pfad: mitQr ? a.pfad : '' };
  const { breite, hoehe } = FORMATE[a.format];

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
    zeichen?: (w: W) => ReactNode,
  ) => (
    <fieldset className="border-t-2 border-tinte pt-4">
      <legend className="float-left mb-3 w-full font-display text-20 font-bold">{titel}</legend>
      <div className="clear-both flex flex-wrap gap-2">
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
        {wahl(t.format, 'format', Object.keys(FORMATE) as Format[], a.format, t.formate, (format) => setze({ format }))}
        {wahl(t.vorlage, 'vorlage', VORLAGEN, a.vorlage, t.vorlagen, (vorlage) => setze({ vorlage }))}
        {wahl(
          t.glasur,
          'glasur',
          Object.keys(GLASUREN) as Glasur[],
          a.glasur,
          t.glasuren,
          (glasur) => setze({ glasur }),
          (g) => (
            <span
              aria-hidden
              className="size-6 rounded-pill border-2 border-weiss"
              style={{ backgroundColor: `var(--color-${GLASUREN[g].grund})` }}
            />
          ),
        )}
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
        {wahl(t.sprache, 'sprache', SPRACHEN, a.sprache, t.sprachen, (sprache) => setze({ sprache, ...titelJeSprache[sprache] }))}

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

        <div className="flex flex-wrap gap-3 border-t-2 border-tinte pt-6">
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
            {laeuft ? (
              <LoaderCircle aria-hidden className="size-5 animate-spin motion-reduce:animate-none" />
            ) : (
              <Download aria-hidden className="size-5" />
            )}
            {t.speichern}
          </button>
          <p role="status" className="basis-full text-16">
            {laeuft ? t.laeuft : ''}
          </p>
          {fehler ? (
            <p role="alert" className="basis-full font-bold text-fehler">
              {t.fehler}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
