'use client';

import { Download, Eraser, Link2, Printer, Shuffle, Undo2 } from 'lucide-react';
import { type KeyboardEvent, type PointerEvent, type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { klassen } from '@/lib/klassen';
import {
  alsSvg,
  alsText,
  type Art,
  ausText,
  FLAECHEN,
  flaeche,
  form,
  FORM,
  type Glasur,
  GLASUREN,
  musterAus,
  nummer,
  REIHEN,
  ring,
  spiegelungen,
  WAND,
} from '@/lib/ornament/werkstatt';
import { stern } from '@/lib/ornament/stern';

export type WerkstattTexte = {
  wand: string;
  bedienung: string;
  farbe: string;
  glasuren: Record<Glasur, string>;
  arten: Record<Art, string>;
  /** „{art}, Reihe {reihe}, Platz {platz}: {farbe}“ */
  ort: string;
  weise: string;
  weisen: Record<Weise, string>;
  weisenText: Record<Weise, string>;
  form: string;
  spitz: string;
  weit: string;
  wort: string;
  wortHinweis: string;
  neu: string;
  zurueck: string;
  leeren: string;
  bild: string;
  ausmalen: string;
  link: string;
  linkKopiert: string;
  linkFehler: string;
  dateiname: string;
  ausmalTitel: string;
};

type Weise = 'spiegeln' | 'einzeln' | 'tauschen';
const WEISEN: readonly Weise[] = ['spiegeln', 'einzeln', 'tauschen'];

const ALLE = Array.from({ length: FLAECHEN }, (_, nr) => nr);
/** Zeichenfolge: erst die Felder, darüber Sterne und Kerne */
const FOLGE = [...ALLE].sort((a, b) => Number(flaeche(b).art === 'feld') - Number(flaeche(a).art === 'feld') || a - b);
const FARBSTERN = stern(8, 20, 20 * FORM.start);

/** Startbild auf Server und Browser gleich; danach gehört die Wand den Händen. */
export const ANFANG = 'Fatih';

const KNOPF =
  'inline-flex min-h-14 druck cursor-pointer items-center justify-center gap-2.5 rounded-pill border-2 border-tinte px-6 text-18 font-bold text-tinte transition-colors duration-(--dauer-rueckmeldung) hover:bg-tinte hover:text-weiss disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-tinte';

/**
 * Fliesenwerkstatt: eine Wand aus Achtsternen zum Selberlegen. Tippen glasiert eine Fläche, „Gespiegelt“ gleich alle
 * acht, ein Wort wird zu einer eigenen Wand. Nichts verlässt das Gerät: Bild und Ausmalbild entstehen im Browser, der
 * geteilte Link trägt die Wand hinter dem `#`.
 */
export function Werkstatt({ texte }: { texte: WerkstattTexte }) {
  const id = useId();
  const [farben, setFarben] = useState<number[]>(() => musterAus(ANFANG));
  const [innen, setInnen] = useState(FORM.start);
  const [glasur, setGlasur] = useState(3);
  const [weise, setWeise] = useState<Weise>('spiegeln');
  const [wort, setWort] = useState('');
  const [verlauf, setVerlauf] = useState<number[][]>([]);
  /** Das ganze Muster ist neu: Die Farben laufen als Welle von der Mitte nach außen. */
  const [welle, setWelle] = useState(false);
  /** Zeiger der Tastatur: halbe Reihen (gerade = Felder, ungerade = Sterne) und Platz */
  const [zeiger, setZeiger] = useState<{ z: number; s: number } | null>(null);
  const [ansage, setAnsage] = useState('');
  const [meldung, setMeldung] = useState('');
  const zuletzt = useRef<number | null>(null);

  // Geteilte Wand aus der Adresse übernehmen (`#m=…`); erst im Browser, das statische HTML zeigt das Startbild
  useEffect(() => {
    const lies = () => {
      const stand = ausText(new URLSearchParams(window.location.hash.slice(1)).get('m') ?? '');
      if (!stand) return;
      setWelle(true);
      setFarben(stand.farben);
      setInnen(stand.innen);
    };
    lies();
    window.addEventListener('hashchange', lies);
    return () => window.removeEventListener('hashchange', lies);
  }, []);

  function merke() {
    setVerlauf((v) => [...v.slice(-39), farben]);
  }

  function male(nr: number, neuerStrich = true) {
    const alt = farben[nr] ?? 0;
    const ziele =
      weise === 'einzeln'
        ? [nr]
        : weise === 'spiegeln'
          ? spiegelungen(nr)
          : ALLE.filter((k) => farben[k] === alt && flaeche(k).art === flaeche(nr).art);
    if (ziele.every((k) => farben[k] === glasur)) return;
    if (neuerStrich) merke();
    setWelle(false);
    setFarben((f) => f.map((w, k) => (ziele.includes(k) ? glasur : w)));
  }

  function neuesMuster(kennung: string) {
    merke();
    setWelle(true);
    setFarben(musterAus(kennung));
  }

  function zurueck() {
    const letzter = verlauf[verlauf.length - 1];
    if (!letzter) return;
    setWelle(false);
    setFarben(letzter);
    setVerlauf((v) => v.slice(0, -1));
  }

  const getroffen = (e: PointerEvent<SVGSVGElement>) => {
    const nr = (e.target as Element).getAttribute('data-f');
    return nr === null ? null : Number(nr);
  };

  function druecke(e: PointerEvent<SVGSVGElement>) {
    if (e.button !== 0) return;
    const nr = getroffen(e);
    if (nr === null) return;
    setZeiger(null);
    zuletzt.current = nr;
    male(nr);
  }

  /** Mit gedrückter Maus malt man weiter; auf dem Telefon bleibt Wischen Scrollen. */
  function ziehe(e: PointerEvent<SVGSVGElement>) {
    if (e.pointerType !== 'mouse' || (e.buttons & 1) === 0 || weise === 'tauschen') return;
    const nr = getroffen(e);
    if (nr === null || nr === zuletzt.current) return;
    zuletzt.current = nr;
    male(nr, false);
  }

  const unterZeiger = (p: { z: number; s: number }, kern = false) =>
    p.z % 2 === 0
      ? nummer({ art: 'feld', zeile: p.z / 2, spalte: p.s })
      : nummer({ art: kern ? 'kern' : 'stern', zeile: (p.z - 1) / 2, spalte: p.s });

  function sage(nr: number, farbe: number) {
    const f = flaeche(nr);
    setAnsage(
      texte.ort
        .replace('{art}', texte.arten[f.art])
        .replace('{reihe}', String(f.zeile + 1))
        .replace('{platz}', String(f.spalte + 1))
        .replace('{farbe}', texte.glasuren[GLASUREN[farbe] ?? 'papier']),
    );
  }

  function taste(e: KeyboardEvent<HTMLDivElement>) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const p = zeiger ?? { z: REIHEN, s: (REIHEN - 1) / 2 };
    if (/^[1-8]$/.test(e.key)) {
      setGlasur(Number(e.key) - 1);
      setAnsage(texte.glasuren[GLASUREN[Number(e.key) - 1] ?? 'papier']);
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const nr = unterZeiger(p, e.shiftKey);
      setZeiger(p);
      male(nr);
      sage(nr, glasur);
      return;
    }
    const schritt = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
    if (!schritt) return;
    e.preventDefault();
    const z = zeiger ? Math.min(2 * REIHEN, Math.max(0, p.z + (schritt[0] ?? 0))) : p.z;
    const breite = z % 2 === 0 ? REIHEN : REIHEN - 1;
    const s = zeiger ? Math.min(breite, Math.max(0, p.s + (schritt[1] ?? 0))) : p.s;
    setZeiger({ z, s });
    const nr = unterZeiger({ z, s });
    sage(nr, farben[nr] ?? 0);
  }

  /** Glasuren als feste Farbwerte: Ein Bild außerhalb der Seite kennt unsere Variablen nicht. */
  function aufgeloest() {
    const stil = getComputedStyle(document.documentElement);
    return (g: Glasur | 'tinte') => stil.getPropertyValue(`--color-${g}`).trim();
  }

  function speichern() {
    const farbe = aufgeloest();
    const svg = alsSvg(farben, innen, farbe, farbe('tinte'));
    const bild = new Image();
    bild.onload = () => {
      const flaecheBild = document.createElement('canvas');
      flaecheBild.width = 1600;
      flaecheBild.height = 1600;
      flaecheBild.getContext('2d')?.drawImage(bild, 0, 0, 1600, 1600);
      flaecheBild.toBlob((blob) => {
        if (!blob) return;
        const adresse = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = adresse;
        a.download = `${texte.dateiname}.png`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(adresse), 10_000);
      }, 'image/png');
    };
    bild.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  /** Ausmalbild: nur die Umrisse, auf einem eigenen Blatt in einem unsichtbaren Rahmen. */
  function ausmalen() {
    const rahmen = document.createElement('iframe');
    rahmen.setAttribute('aria-hidden', 'true');
    rahmen.tabIndex = -1;
    rahmen.style.cssText = 'position:fixed;inset:auto 0 0 auto;width:0;height:0;border:0';
    document.body.append(rahmen);
    const blatt = rahmen.contentDocument;
    const fenster = rahmen.contentWindow;
    if (!blatt || !fenster) return;
    blatt.title = texte.ausmalTitel;
    const stil = blatt.createElement('style');
    stil.textContent = '@page{margin:14mm}body{margin:0;font:14pt sans-serif;text-align:center}svg{width:100%;height:auto;display:block}';
    blatt.head.append(stil);
    blatt.body.innerHTML = alsSvg(farben, innen, null, '#000');
    const zeile = blatt.createElement('p');
    zeile.textContent = texte.ausmalTitel;
    blatt.body.append(zeile);
    fenster.addEventListener('afterprint', () => rahmen.remove());
    fenster.focus();
    fenster.print();
  }

  async function teilen() {
    const adresse = new URL(window.location.href);
    adresse.hash = `m=${alsText(farben, innen)}`;
    try {
      await navigator.clipboard.writeText(adresse.href);
      setMeldung(texte.linkKopiert);
    } catch {
      window.history.replaceState(null, '', adresse);
      setMeldung(texte.linkFehler);
    }
  }

  const zeigerNr = zeiger ? unterZeiger(zeiger) : null;
  const zeigerForm = zeigerNr === null ? null : form(zeigerNr, innen);

  return (
    <div className="gap-x-14 gap-y-5 max-lg:flex max-lg:flex-col md:gap-y-10 lg:grid lg:grid-cols-[minmax(0,1fr)_26rem] lg:items-start">
      <div className="flex flex-col gap-4 max-md:sticky max-md:top-0 max-md:z-1 max-md:-mx-4 max-md:bg-papier max-md:px-4 max-md:py-2 lg:sticky lg:top-24">
        <div
          role="application"
          tabIndex={0}
          aria-label={texte.wand}
          aria-describedby={`${id}-hilfe`}
          onKeyDown={taste}
          onBlur={() => setZeiger(null)}
          className="mx-auto w-full max-w-[min(100%,82svh)] rounded-lg bg-gruen-950 p-1.5 max-md:max-w-[min(100%,42svh)] md:p-3"
        >
          <svg
            viewBox={`0 0 ${WAND} ${WAND}`}
            aria-hidden="true"
            onPointerDown={druecke}
            onPointerOver={ziehe}
            className="block aspect-square w-full cursor-pointer touch-manipulation overflow-clip rounded-sm select-none"
          >
            {FOLGE.map((nr) => {
              const { d, x, y } = form(nr, innen);
              return (
                <path
                  key={nr}
                  data-f={nr}
                  d={d}
                  transform={`translate(${x} ${y})`}
                  className="stroke-gruen-950 transition-[fill] duration-(--dauer-wechsel) hover:brightness-110 motion-reduce:transition-none"
                  strokeWidth={2.5}
                  strokeLinejoin="round"
                  style={{ fill: `var(--color-${GLASUREN[farben[nr] ?? 0]})`, transitionDelay: welle ? `${ring(nr) * 70}ms` : '0ms' }}
                />
              );
            })}
            {zeigerForm ? (
              <g transform={`translate(${zeigerForm.x} ${zeigerForm.y})`} fill="none" strokeLinejoin="round" pointerEvents="none">
                <path d={zeigerForm.d} className="stroke-tinte" strokeWidth={10} />
                <path d={zeigerForm.d} className="stroke-weiss" strokeWidth={5} />
              </g>
            ) : null}
          </svg>
        </div>
        <p id={`${id}-hilfe`} className="mx-auto max-w-text text-16 text-tinte-2 max-md:sr-only pointer-coarse:sr-only">
          {texte.bedienung}
        </p>
        <p role="status" className="sr-only">
          {ansage}
        </p>
      </div>

      <div className="flex flex-col gap-5 md:gap-8">
        <Gruppe titel={texte.farbe}>
          <div className="grid grid-cols-4 gap-x-2 gap-y-2 md:gap-y-4">
            {GLASUREN.map((g, i) => (
              <label key={g} className="group flex cursor-pointer flex-col items-center gap-1 text-center text-16 leading-tight">
                <input type="radio" name={`${id}-glasur`} checked={glasur === i} onChange={() => setGlasur(i)} className="peer sr-only" />
                <svg
                  viewBox="-24 -24 48 48"
                  aria-hidden="true"
                  className="size-14 rounded-pill p-1 outline-offset-2 transition-transform duration-(--dauer-geste) ease-eintritt group-has-checked:bg-tinte peer-focus-visible:outline-3 motion-safe:group-hover:rotate-45 md:size-16"
                >
                  <path
                    d={FARBSTERN}
                    className={g === 'papier' || g === 'gold' || g === 'tuerkis-hell' ? 'stroke-tinte' : 'stroke-papier'}
                    strokeWidth={1.5}
                    style={{ fill: `var(--color-${g})` }}
                  />
                </svg>
                <span className="group-has-checked:font-bold">{texte.glasuren[g]}</span>
              </label>
            ))}
          </div>
        </Gruppe>

        <Gruppe titel={texte.weise}>
          <div className="flex flex-col">
            {WEISEN.map((w) => (
              <label
                key={w}
                className="grid min-h-14 cursor-pointer grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 border-b border-linie py-2 last:border-0 has-focus-visible:outline-3"
              >
                <input
                  type="radio"
                  name={`${id}-weise`}
                  checked={weise === w}
                  onChange={() => setWeise(w)}
                  className="row-span-2 size-6 accent-gruen-700"
                />
                <span className="text-20 leading-tight font-bold">{texte.weisen[w]}</span>
                <span className="col-start-2 text-16 text-tinte-2">{texte.weisenText[w]}</span>
              </label>
            ))}
          </div>
        </Gruppe>

        <Gruppe titel={texte.form} fuer={`${id}-form`}>
          <input
            id={`${id}-form`}
            type="range"
            min={FORM.von * 100}
            max={FORM.bis * 100}
            step={1}
            value={Math.round(innen * 100)}
            onChange={(e) => setInnen(Number(e.target.value) / 100)}
            className="h-12 w-full cursor-pointer accent-gruen-700"
          />
          <div aria-hidden className="flex justify-between text-16 text-tinte-2">
            <span>{texte.spitz}</span>
            <span>{texte.weit}</span>
          </div>
        </Gruppe>

        <Gruppe titel={texte.wort} fuer={`${id}-wort`}>
          <input
            id={`${id}-wort`}
            type="text"
            value={wort}
            maxLength={40}
            autoComplete="off"
            aria-describedby={`${id}-wort-hinweis`}
            onChange={(e) => {
              setWort(e.target.value);
              if (e.target.value.trim()) neuesMuster(e.target.value.trim().toLocaleLowerCase('tr'));
            }}
            className="min-h-14 w-full rounded-md border-2 border-rand bg-weiss px-4 text-20 font-bold"
          />
          <p id={`${id}-wort-hinweis`} className="mt-2 text-16 text-tinte-2">
            {texte.wortHinweis}
          </p>
        </Gruppe>

        <div className="grid grid-cols-2 gap-2 border-t-2 border-tinte pt-5 max-md:*:px-3 max-md:*:text-16 max-md:*:leading-tight max-md:*:first:col-span-2 md:flex md:flex-wrap">
          <button
            type="button"
            onClick={() => neuesMuster(String(Math.random()))}
            className="inline-flex min-h-14 druck cursor-pointer items-center justify-center gap-2.5 rounded-pill bg-gruen-950 px-7 text-18 font-bold text-weiss transition-colors duration-(--dauer-rueckmeldung) hover:bg-gruen-800"
          >
            <Shuffle aria-hidden className="size-5" />
            {texte.neu}
          </button>
          <button type="button" onClick={zurueck} disabled={verlauf.length === 0} className={KNOPF}>
            <Undo2 aria-hidden className="size-5" />
            {texte.zurueck}
          </button>
          <button
            type="button"
            onClick={() => {
              merke();
              setWelle(true);
              setFarben(ALLE.map(() => 0));
            }}
            className={KNOPF}
          >
            <Eraser aria-hidden className="size-5" />
            {texte.leeren}
          </button>
          <button type="button" onClick={speichern} className={KNOPF}>
            <Download aria-hidden className="size-5" />
            {texte.bild}
          </button>
          <button type="button" onClick={ausmalen} className={KNOPF}>
            <Printer aria-hidden className="size-5" />
            {texte.ausmalen}
          </button>
          <button type="button" onClick={() => void teilen()} className={klassen(KNOPF, 'max-md:col-span-2')}>
            <Link2 aria-hidden className="size-5" />
            {texte.link}
          </button>
          <p role="status" className={klassen('basis-full text-18 font-bold text-gruen-800', !meldung && 'sr-only')}>
            {meldung}
          </p>
        </div>
      </div>
    </div>
  );
}

function Gruppe({ titel, fuer, children }: { titel: string; fuer?: string; children: ReactNode }) {
  const klasse = 'mb-3 block pt-3 text-24 leading-tight font-bold';
  return fuer ? (
    <div className="border-t-2 border-tinte">
      <label htmlFor={fuer} className={klassen(klasse, 'font-display')}>
        {titel}
      </label>
      {children}
    </div>
  ) : (
    <fieldset className="border-t-2 border-tinte">
      <legend className={klassen(klasse, 'float-left w-full font-display')}>{titel}</legend>
      <div className="clear-both">{children}</div>
    </fieldset>
  );
}
