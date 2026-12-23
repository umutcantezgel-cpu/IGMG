'use client';

import { Download, Share2, Shuffle } from 'lucide-react';
import { type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { klassen } from '@/lib/klassen';
import { lesbar } from '@/lib/ornament/lichtschrift';
import { musterAus } from '@/lib/ornament/werkstatt';
import { type Format, FORMATE, HIMMEL, type Himmelszeit, KARTE_BREITE, Kartenbild } from './Kartenbild';
import { Lichtschrift } from './Lichtschrift';
import { Schale } from './Schale';
import { Schalenbild, type Tisch, TISCHE } from './Schalenbild';

export type Gruss = { id: string; text: string; sprache: string };

const VORLAGEN = ['licht', 'schale'] as const;
type Vorlage = (typeof VORLAGEN)[number];

export type KartenTexte = {
  vorlage: string;
  vorlagen: Record<Vorlage, string>;
  tisch: string;
  tische: Record<Tisch, string>;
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
 * Grußkarte in zwei Vorlagen – Lichtschrift am Nachthimmel oder Schriftschale mit dem Gruß am Rand: Gruß wählen oder
 * schreiben, Farben dazu, als Bild teilen. Alles entsteht im Browser, nichts verlässt das Gerät, bis man selbst teilt.
 */
export function Grusskarte({ gruesse, texte, sprache }: { gruesse: readonly Gruss[]; texte: KartenTexte; sprache: string }) {
  const id = useId();
  const [wahl, setWahl] = useState(gruesse[0]?.id ?? '');
  const [eigen, setEigen] = useState('');
  const [von, setVon] = useState('');
  const [vorlage, setVorlage] = useState<Vorlage>('licht');
  const [tisch, setTisch] = useState<Tisch>('zypresse');
  const [himmel, setHimmel] = useState<Himmelszeit>('yatsi');
  const [format, setFormat] = useState<Format>('beitrag');
  const [wand, setWand] = useState(() => musterAus('Lale'));
  const [meldung, setMeldung] = useState('');
  const bild = useRef<SVGSVGElement>(null);

  // Links aus Kalender und Ramadan-Seite wählen den Gruß vor (`#kandil`), das Band auf dieser Seite die Schale (`#schale`)
  useEffect(() => {
    const lies = () => {
      const kennung = window.location.hash.slice(1);
      if (gruesse.some((g) => g.id === kennung)) setWahl(kennung);
      if (kennung === 'schale') setVorlage('schale');
    };
    lies();
    window.addEventListener('hashchange', lies);
    return () => window.removeEventListener('hashchange', lies);
  }, [gruesse]);

  const gruss = gruesse.find((g) => g.id === wahl);
  const roh = gruss ? gruss.text : eigen;
  // „i“ wird nur im Türkischen zu „İ“; eigene Grüße verraten die Sprache an ihren Buchstaben
  const text = lesbar(roh, gruss?.sprache ?? (/[ığşçİ]/.test(roh) ? 'tr' : sprache)) || lesbar(gruesse[0]?.text ?? '');

  const anzeige = roh.trim() || text;
  const bildtext = texte.bild.replace('{text}', anzeige);

  async function alsBild(): Promise<File | null> {
    const svg = bild.current;
    if (!svg) return null;
    const stil = getComputedStyle(svg);
    const wert = (name: string) => stil.getPropertyValue(name).trim();
    for (const a of svg.getAnimations({ subtree: true })) a.finish();
    // Buchstaben kommen einzeln auf die Leinwand: Ein SVG als Bild kennt die Schriften der Seite nicht
    const kopie = svg.cloneNode(true) as SVGSVGElement;
    for (const t of kopie.querySelectorAll('text')) t.remove();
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
    const feld = svg.getScreenCTM()?.inverse();
    if (!stift || !feld) return null;
    stift.drawImage(lade, 0, 0);
    stift.textAlign = 'center';
    for (const t of svg.querySelectorAll('text')) {
      const lage = t.getScreenCTM();
      const s = getComputedStyle(t);
      if (!lage) continue;
      stift.setTransform(feld.multiply(lage));
      stift.font = `${s.fontWeight} ${t.getAttribute('font-size')}px ${s.fontFamily}`;
      stift.fillStyle = s.fill;
      stift.fillText(t.textContent ?? '', Number(t.getAttribute('x')), Number(t.getAttribute('y')));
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
    <div className="gap-x-16 gap-y-5 max-lg:flex max-lg:flex-col md:gap-y-10 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-start">
      <div className="max-md:sticky max-md:top-0 max-md:z-1 max-md:-mx-4 max-md:bg-papier max-md:px-4 max-md:py-2 lg:sticky lg:top-24">
        <div
          data-licht={himmel}
          data-druckbild="karte"
          className={klassen(
            'mx-auto w-full overflow-clip rounded-lg bg-licht-1',
            format === 'status' ? 'max-w-[min(100%,45svh)] max-md:max-w-[17svh]' : 'max-w-[min(100%,62svh)] max-md:max-w-[27svh]',
          )}
        >
          {vorlage === 'licht' ? (
            <Kartenbild
              ref={bild}
              text={text}
              von={von.trim()}
              farben={wand}
              format={format}
              schrift="var(--font-display)"
              bildtext={bildtext}
            />
          ) : (
            <Schalenbild ref={bild} text={text} gruss={anzeige} von={von.trim()} tisch={tisch} format={format} bildtext={bildtext} />
          )}
        </div>
      </div>

      <div className="flex flex-col gap-6 md:gap-9 print:hidden">
        <Gruppe titel={texte.vorlage}>
          <div className="grid grid-cols-2 gap-2">
            {VORLAGEN.map((v) => (
              <label
                key={v}
                className="group relative flex cursor-pointer flex-col overflow-clip rounded-lg border-2 border-tinte text-18 font-bold transition-colors duration-(--dauer-rueckmeldung) has-checked:bg-gruen-950 has-checked:text-weiss has-focus-visible:outline-3 has-focus-visible:outline-offset-2"
              >
                <input type="radio" name={`${id}-vorlage`} checked={vorlage === v} onChange={() => setVorlage(v)} className="sr-only" />
                <svg
                  aria-hidden="true"
                  data-licht={himmel}
                  viewBox="-500 -300 1000 600"
                  className="block w-full"
                  style={{ background: v === 'licht' ? 'var(--licht-himmel)' : `var(--color-${tisch})` }}
                >
                  {v === 'licht' ? (
                    <Lichtschrift text={text} kasten={{ x: -430, y: -230, breite: 860, hoehe: 440 }} rand={80} an={false} />
                  ) : (
                    <g transform="translate(0 40)">
                      <Schale id="gk-klein" text={text} r={420} />
                    </g>
                  )}
                </svg>
                <span className="px-4 py-3 leading-tight">{texte.vorlagen[v]}</span>
              </label>
            ))}
          </div>
        </Gruppe>

        <Gruppe titel={texte.gruss}>
          <div className="flex flex-col">
            {[...gruesse, { id: '', text: texte.eigener, sprache: '' }].map((g) => (
              <label
                key={g.id}
                className="flex min-h-12 cursor-pointer items-center gap-4 border-b border-linie py-1 text-18 leading-tight font-bold last:border-0 has-focus-visible:outline-3 md:min-h-14 md:py-1.5 md:text-20"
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

        {vorlage === 'licht' ? (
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
        ) : (
          <Gruppe titel={texte.tisch}>
            <div className="flex flex-wrap gap-2">
              {TISCHE.map((f) => (
                <label key={f} className={WAHL}>
                  <input type="radio" name={`${id}-tisch`} checked={tisch === f} onChange={() => setTisch(f)} className="sr-only" />
                  <span
                    aria-hidden
                    className="mr-2.5 size-6 rounded-pill border-2 border-weiss"
                    style={{ background: `var(--color-${f})` }}
                  />
                  {texte.tische[f]}
                </label>
              ))}
            </div>
          </Gruppe>
        )}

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

        <div className="grid grid-cols-2 gap-2 border-t-2 border-tinte pt-5 max-md:*:px-3 max-md:*:leading-tight max-md:*:first:col-span-2 md:flex md:flex-wrap">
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
          {vorlage === 'licht' ? (
            <button type="button" onClick={() => setWand(musterAus(String(Math.random())))} className={KNOPF}>
              <Shuffle aria-hidden className="size-5" />
              {texte.fliesen}
            </button>
          ) : null}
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
