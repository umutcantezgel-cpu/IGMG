'use client';

import { Download, Share2, Shuffle } from 'lucide-react';
import { type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { klassen } from '@/lib/klassen';
import { lesbar } from '@/lib/ornament/lichtschrift';
import { musterAus } from '@/lib/ornament/werkstatt';
import { type Format, FORMATE, HIMMEL, type Himmelszeit, KARTE_BREITE, Kartenbild } from './Kartenbild';

export type Gruss = { id: string; text: string; sprache: string };

export type KartenTexte = {
  gruss: string;
  eigener: string;
  eigenerHinweis: string;
  von: string;
  vonHinweis: string;
  himmel: string;
  zeiten: Record<Himmelszeit, string>;
  format: string;
  formate: Record<Format, string>;
  fliesen: string;
  teilen: string;
  speichern: string;
  dateiname: string;
  /** „Grußkarte: {text}“ */
  bild: string;
  fehler: string;
};

const FELD = 'min-h-14 w-full rounded-md border-2 border-rand bg-weiss px-4 text-20 font-bold';
const WAHL =
  'inline-flex min-h-12 cursor-pointer items-center rounded-pill border-2 border-tinte px-5 text-18 font-bold transition-colors duration-(--dauer-rueckmeldung) hover:bg-sand has-checked:bg-gruen-950 has-checked:text-weiss has-focus-visible:outline-3 has-focus-visible:outline-offset-2';

/**
 * Grußkarte mit Lichtschrift: Gruß wählen oder schreiben, Himmel und Fliesen dazu, als Bild teilen. Alles entsteht im
 * Browser, nichts verlässt das Gerät, bis man selbst teilt.
 */
export function Grusskarte({ gruesse, texte, sprache }: { gruesse: readonly Gruss[]; texte: KartenTexte; sprache: string }) {
  const id = useId();
  const [wahl, setWahl] = useState(gruesse[0]?.id ?? '');
  const [eigen, setEigen] = useState('');
  const [von, setVon] = useState('');
  const [himmel, setHimmel] = useState<Himmelszeit>('yatsi');
  const [format, setFormat] = useState<Format>('beitrag');
  const [wand, setWand] = useState(() => musterAus('Lale'));
  const [meldung, setMeldung] = useState('');
  const bild = useRef<SVGSVGElement>(null);

  // Links aus Kalender und Ramadan-Seite wählen den Gruß vor (`#kandil`)
  useEffect(() => {
    const kennung = window.location.hash.slice(1);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Die Adresse kennt erst der Browser, das HTML ist statisch
    if (gruesse.some((g) => g.id === kennung)) setWahl(kennung);
  }, [gruesse]);

  const gruss = gruesse.find((g) => g.id === wahl);
  const roh = gruss ? gruss.text : eigen;
  // „i“ wird nur im Türkischen zu „İ“; eigene Grüße verraten die Sprache an ihren Buchstaben
  const text = lesbar(roh, gruss?.sprache ?? (/[ığşçİ]/.test(roh) ? 'tr' : sprache)) || lesbar(gruesse[0]?.text ?? '');

  async function alsBild(): Promise<File | null> {
    const svg = bild.current;
    if (!svg) return null;
    const stil = getComputedStyle(svg);
    const wert = (name: string) => stil.getPropertyValue(name).trim();
    // Der Name wird auf die Leinwand geschrieben: Ein SVG als Bild kennt die Schriften der Seite nicht
    const kopie = svg.cloneNode(true) as SVGSVGElement;
    const zeile = kopie.querySelector('text');
    const name = zeile?.textContent ?? '';
    const [y, groesse] = [Number(zeile?.getAttribute('y')), Number(zeile?.getAttribute('font-size'))];
    zeile?.remove();
    kopie.setAttribute('width', String(KARTE_BREITE));
    kopie.setAttribute('height', String(FORMATE[format]));
    const quelle = new XMLSerializer().serializeToString(kopie).replace(/var\((--[\w-]+)\)/g, (_, v: string) => wert(v));
    const lade = new Image();
    lade.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(quelle)}`;
    await lade.decode();
    const leinwand = document.createElement('canvas');
    leinwand.width = KARTE_BREITE;
    leinwand.height = FORMATE[format];
    const stift = leinwand.getContext('2d');
    if (!stift) return null;
    stift.drawImage(lade, 0, 0);
    if (name) {
      stift.font = `700 ${groesse}px ${wert('--font-display') || 'sans-serif'}`;
      stift.fillStyle = wert('--licht-text');
      stift.textAlign = 'center';
      stift.fillText(name, KARTE_BREITE / 2, y);
    }
    const blob = await new Promise<Blob | null>((fertig) => leinwand.toBlob(fertig, 'image/png'));
    return blob && new File([blob], `${texte.dateiname}.png`, { type: 'image/png' });
  }

  function lade(datei: File) {
    const adresse = URL.createObjectURL(datei);
    const a = document.createElement('a');
    a.href = adresse;
    a.download = datei.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(adresse), 10_000);
  }

  async function gib(teilen: boolean) {
    setMeldung('');
    try {
      const datei = await alsBild();
      if (!datei) throw new Error('kein Bild');
      if (teilen && navigator.canShare?.({ files: [datei] })) await navigator.share({ files: [datei] });
      else lade(datei);
    } catch (e) {
      // Abbruch im Teilen-Fenster ist kein Fehler
      if (!(e instanceof DOMException && e.name === 'AbortError')) setMeldung(texte.fehler);
    }
  }

  return (
    <div className="grid items-start gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div className="lg:sticky lg:top-24">
        <div
          data-licht={himmel}
          className={klassen(
            'mx-auto w-full overflow-clip rounded-lg bg-licht-1',
            format === 'status' ? 'max-w-[min(100%,45svh)]' : 'max-w-[min(100%,62svh)]',
          )}
        >
          <Kartenbild
            ref={bild}
            text={text}
            von={von.trim()}
            farben={wand}
            format={format}
            schrift="var(--font-display)"
            bildtext={texte.bild.replace('{text}', gruss ? gruss.text : roh || text)}
          />
        </div>
      </div>

      <div className="flex flex-col gap-9">
        <Gruppe titel={texte.gruss}>
          <div className="flex flex-col">
            {[...gruesse, { id: '', text: texte.eigener, sprache: '' }].map((g) => (
              <label
                key={g.id}
                className="flex min-h-14 cursor-pointer items-center gap-4 border-b border-linie py-1.5 text-20 leading-tight font-bold last:border-0 has-focus-visible:outline-3"
              >
                <input
                  type="radio"
                  name={`${id}-gruss`}
                  checked={wahl === g.id}
                  onChange={() => setWahl(g.id)}
                  className="size-6 shrink-0 accent-gruen-700"
                />
                <span lang={g.sprache || undefined}>{g.text}</span>
              </label>
            ))}
          </div>
          {wahl === '' ? (
            <div className="mt-2">
              <input
                type="text"
                value={eigen}
                maxLength={48}
                autoComplete="off"
                aria-label={texte.eigener}
                aria-describedby={`${id}-eigen`}
                onChange={(e) => setEigen(e.target.value)}
                className={FELD}
              />
              <p id={`${id}-eigen`} className="mt-2 text-16 text-tinte-2">
                {texte.eigenerHinweis}
              </p>
            </div>
          ) : null}
        </Gruppe>

        <div className="border-t-2 border-tinte">
          <label htmlFor={`${id}-von`} className="mb-3 block pt-3 font-display text-24 leading-tight font-bold">
            {texte.von}
          </label>
          <input
            id={`${id}-von`}
            type="text"
            value={von}
            maxLength={32}
            autoComplete="off"
            aria-describedby={`${id}-von-hinweis`}
            onChange={(e) => setVon(e.target.value)}
            className={FELD}
          />
          <p id={`${id}-von-hinweis`} className="mt-2 text-16 text-tinte-2">
            {texte.vonHinweis}
          </p>
        </div>

        <Gruppe titel={texte.himmel}>
          <div className="flex flex-wrap gap-2">
            {HIMMEL.map((h) => (
              <label key={h} className={WAHL}>
                <input type="radio" name={`${id}-himmel`} checked={himmel === h} onChange={() => setHimmel(h)} className="sr-only" />
                {texte.zeiten[h]}
              </label>
            ))}
          </div>
        </Gruppe>

        <Gruppe titel={texte.format}>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(FORMATE) as Format[]).map((f) => (
              <label key={f} className={WAHL}>
                <input type="radio" name={`${id}-format`} checked={format === f} onChange={() => setFormat(f)} className="sr-only" />
                {texte.formate[f]}
              </label>
            ))}
          </div>
        </Gruppe>

        <div className="flex flex-wrap gap-2 border-t-2 border-tinte pt-5">
          <button
            type="button"
            onClick={() => void gib(true)}
            className="inline-flex min-h-14 druck cursor-pointer items-center justify-center gap-2.5 rounded-pill bg-gruen-950 px-7 text-20 font-bold text-weiss transition-colors duration-(--dauer-rueckmeldung) hover:bg-gruen-800"
          >
            <Share2 aria-hidden className="size-5" />
            {texte.teilen}
          </button>
          <button type="button" onClick={() => void gib(false)} className={KNOPF}>
            <Download aria-hidden className="size-5" />
            {texte.speichern}
          </button>
          <button type="button" onClick={() => setWand(musterAus(String(Math.random())))} className={KNOPF}>
            <Shuffle aria-hidden className="size-5" />
            {texte.fliesen}
          </button>
          <p role="status" className="basis-full text-18 font-bold text-fehler empty:hidden">
            {meldung}
          </p>
        </div>
      </div>
    </div>
  );
}

const KNOPF =
  'inline-flex min-h-14 druck cursor-pointer items-center justify-center gap-2.5 rounded-pill border-2 border-tinte px-6 text-18 font-bold text-tinte transition-colors duration-(--dauer-rueckmeldung) hover:bg-tinte hover:text-weiss';

function Gruppe({ titel, children }: { titel: string; children: ReactNode }) {
  return (
    <fieldset className="border-t-2 border-tinte">
      <legend className="float-left mb-3 w-full pt-3 font-display text-24 leading-tight font-bold">{titel}</legend>
      <div className="clear-both">{children}</div>
    </fieldset>
  );
}
