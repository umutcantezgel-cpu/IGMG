'use client';

import '@/app/gestaltung/werkstatt.css';
import { ArrowDown, Download, Eraser, Link2, Shuffle, Undo2 } from 'lucide-react';
import { type KeyboardEvent, lazy, type PointerEvent, type ReactNode, Suspense, useEffect, useId, useMemo, useRef, useState } from 'react';
import { klassen } from '@/lib/klassen';
import {
  alsSvg,
  alsText,
  ANZAHL,
  type Art,
  ausText,
  FORM,
  type Glasur,
  GLASUREN,
  musterAus,
  netzAcht,
  RASTER,
  type Raster,
  WAND,
  ZACKEN,
} from '@/lib/ornament/werkstatt';
import { stern } from '@/lib/ornament/stern';
import { useInSicht } from '@/lib/zeit/useInSicht';
import type { AusmalTexte } from './Ausmalbuch';
import { Farbstern } from './Farbstern';
import { Gruppe } from './Gruppe';
import type { HandyTexte } from './Handy';
import { alsPng, aufgeloest, behalte, KNOPF, type Wand } from './teile';

const Handy = lazy(() => import('./Handy').then((m) => ({ default: m.Handy })));
const Ausmalbuch = lazy(() => import('./Ausmalbuch').then((m) => ({ default: m.Ausmalbuch })));

export type WerkstattTexte = {
  wand: string;
  bedienung: string;
  raster: string;
  /** „{zahl} Zacken“ */
  zacken: string;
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
  fertig: string;
  bild: string;
  aufsHandy: string;
  zumAusmalbuch: string;
  link: string;
  linkKopiert: string;
  linkFehler: string;
  ladeFehler: string;
  dateiname: string;
  handy: HandyTexte;
  ausmalbuch: AusmalTexte;
};

type Weise = 'spiegeln' | 'einzeln' | 'tauschen';
const WEISEN: readonly Weise[] = ['spiegeln', 'einzeln', 'tauschen'];
/** Eine Wand, wie sie gemalt wurde. Andere Raster leiten ihre Farben daraus ab, darum bringt der Rückweg dieselbe Wand. */
type Bemalung = { raster: Raster; farben: number[] };
type Rechner = typeof import('@/lib/ornament/raster');

const RASTERSTERN = Object.fromEntries(RASTER.map((r) => [r, stern(ZACKEN[r], 21, r === 'acht' ? 15 : 13)])) as Record<Raster, string>;

/** Startbild auf Server und Browser gleich; danach gehört die Wand den Händen. */
export const ANFANG = 'Fatih';
/** Etwas spitzer als sonst auf der Website: So lesen sich die Zwischenfelder als Sterne, nicht als Kreuze. */
const ZACKENFORM = 0.68;

/**
 * Fliesenwerkstatt: eine Wand aus Sternen zum Selberlegen. Tippen glasiert eine Fläche, „Gespiegelt“ gleich alle
 * Spiegelbilder, ein Wort wird zu einer eigenen Wand. Darunter wandert dieselbe Wand aufs Handy und ins Ausmalbuch. Nichts
 * verlässt das Gerät: Bilder und Blätter entstehen im Browser, der geteilte Link trägt die Wand hinter dem `#`.
 */
export function Werkstatt({ texte, kopfHandy, kopfAusmalbuch, wegBuchstaben }: Teile) {
  const id = useId();
  const [raster, setRaster] = useState<Raster>('acht');
  const [rechner, setRechner] = useState<Rechner | null>(null);
  const [bemalung, setBemalung] = useState<Bemalung>(() => ({ raster: 'acht', farben: musterAus(ANFANG) }));
  const [innen, setInnen] = useState(ZACKENFORM);
  const [glasur, setGlasur] = useState(3);
  const [weise, setWeise] = useState<Weise>('spiegeln');
  const [wort, setWort] = useState('');
  const [verlauf, setVerlauf] = useState<Bemalung[]>([]);
  /** Das ganze Muster ist neu: Die Farben laufen als Welle von der Mitte nach außen. */
  const [welle, setWelle] = useState(false);
  /** Zeiger der Tastatur: Reihe und Platz darin */
  const [zeiger, setZeiger] = useState<{ r: number; p: number } | null>(null);
  const [ansage, setAnsage] = useState('');
  const [meldung, setMeldung] = useState('');
  const zuletzt = useRef<number | null>(null);
  const oben = useRef<HTMLElement>(null);
  const unten = useRef<HTMLDivElement>(null);
  const nah = useInSicht(unten, '1200px');

  const netz = useMemo(() => (raster !== 'acht' && rechner ? rechner.netzFuer(raster) : netzAcht()), [raster, rechner]);
  const farben = useMemo(
    () =>
      bemalung.raster === netz.raster || !rechner ? bemalung.farben : rechner.uebertrage(bemalung.farben, bemalung.raster, netz.raster),
    [bemalung, netz, rechner],
  );
  const teile = useMemo(() => netz.teile(innen), [netz, innen]);
  const wand: Wand = useMemo(() => ({ raster: netz.raster, innen, farben }), [netz, innen, farben]);

  // Geteilte Wand aus der Adresse übernehmen (`#m=…`); erst im Browser, das statische HTML zeigt das Startbild
  useEffect(() => {
    const lies = async () => {
      const stand = ausText(new URLSearchParams(window.location.hash.slice(1)).get('m') ?? '');
      if (!stand) return;
      if (stand.raster !== 'acht') setRechner(await import('@/lib/ornament/raster'));
      setWelle(true);
      setRaster(stand.raster);
      setBemalung({ raster: stand.raster, farben: stand.farben });
      setInnen(stand.innen);
      // Zu `#m=…` gibt es kein Element: Wer von weit unten auf einer anderen Seite kommt, stünde sonst neben der Wand
      oben.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
    };
    const ruf = () => void lies().catch(() => undefined);
    ruf();
    window.addEventListener('hashchange', ruf);
    return () => window.removeEventListener('hashchange', ruf);
  }, []);

  function merke() {
    setVerlauf((v) => [...v.slice(-39), bemalung]);
  }

  /** Anderes Raster, gleiche Farben; die Rechnung dafür lädt beim ersten Mal nach. */
  async function wechsle(ziel: Raster) {
    try {
      if (ziel !== 'acht' && !rechner) setRechner(await import('@/lib/ornament/raster'));
      setWelle(true);
      setZeiger(null);
      setRaster(ziel);
      setMeldung('');
    } catch {
      setMeldung(texte.ladeFehler);
    }
  }

  function male(nr: number, neuerStrich = true) {
    const alt = farben[nr] ?? 0;
    const art = netz.orte[nr]?.art;
    const ziele =
      weise === 'einzeln'
        ? [nr]
        : weise === 'spiegeln'
          ? (netz.gespiegelt[nr] ?? [nr])
          : netz.orte.flatMap((o, k) => (farben[k] === alt && o.art === art ? [k] : []));
    if (ziele.every((k) => farben[k] === glasur)) return;
    if (neuerStrich) merke();
    setWelle(false);
    setBemalung((b) => ({
      raster: netz.raster,
      farben: (b.raster === netz.raster ? b.farben : farben).map((f, k) => (ziele.includes(k) ? glasur : f)),
    }));
  }

  function neuesMuster(kennung: string) {
    merke();
    setWelle(true);
    setBemalung({ raster: 'acht', farben: musterAus(kennung) });
  }

  function zurueck() {
    const letzte = verlauf[verlauf.length - 1];
    if (!letzte) return;
    setWelle(false);
    setBemalung(letzte);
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

  function sage(p: { r: number; p: number }, nr: number, farbe: number) {
    setAnsage(
      texte.ort
        .replace('{art}', texte.arten[netz.orte[nr]?.art ?? 'feld'])
        .replace('{reihe}', String(p.r + 1))
        .replace('{platz}', String(p.p + 1))
        .replace('{farbe}', texte.glasuren[GLASUREN[farbe] ?? 'papier']),
    );
  }

  /** Links und rechts in der Reihe, auf und ab zum nächsten Platz der Nachbarreihe */
  function taste(e: KeyboardEvent<HTMLDivElement>) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const { reihen, orte } = netz;
    const mitte = Math.floor(reihen.length / 2);
    const start = { r: mitte, p: Math.floor((reihen[mitte]?.length ?? 1) / 2) };
    const jetzt = zeiger ?? start;
    const nr = reihen[jetzt.r]?.[jetzt.p] ?? 0;
    if (/^[1-8]$/.test(e.key)) {
      setGlasur(Number(e.key) - 1);
      setAnsage(texte.glasuren[GLASUREN[Number(e.key) - 1] ?? 'papier']);
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const ziel = e.shiftKey ? (netz.kernIn.get(nr) ?? nr) : nr;
      setZeiger(jetzt);
      male(ziel);
      sage(jetzt, ziel, glasur);
      return;
    }
    const schritt = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
    if (!schritt) return;
    e.preventDefault();
    let neu = jetzt;
    if (zeiger && schritt[1]) neu = { r: jetzt.r, p: Math.min((reihen[jetzt.r]?.length ?? 1) - 1, Math.max(0, jetzt.p + schritt[1])) };
    if (zeiger && schritt[0]) {
      const r = Math.min(reihen.length - 1, Math.max(0, jetzt.r + schritt[0]));
      const weit = (k: number) => Math.abs((orte[k]?.x ?? 0) - (orte[nr]?.x ?? 0));
      const reihe = reihen[r] ?? [];
      if (r !== jetzt.r) neu = { r, p: reihe.reduce((nah, k, p) => (weit(k) < weit(reihe[nah] ?? 0) - 0.5 ? p : nah), 0) };
    }
    setZeiger(neu);
    const neueNr = reihen[neu.r]?.[neu.p] ?? 0;
    sage(neu, neueNr, farben[neueNr] ?? 0);
  }

  async function speichern() {
    const farbe = aufgeloest();
    await behalte(await alsPng(alsSvg(netz, farben, innen, farbe, farbe('tinte')), 1600, 1600, `${texte.dateiname}.png`));
  }

  async function teilen() {
    const adresse = new URL(window.location.href);
    adresse.hash = `m=${alsText(farben, innen, netz.raster)}`;
    try {
      await navigator.clipboard.writeText(adresse.href);
      setMeldung(texte.linkKopiert);
    } catch {
      window.history.replaceState(null, '', adresse);
      setMeldung(texte.linkFehler);
    }
  }

  const zeigerTeil = zeiger ? teile[netz.reihen[zeiger.r]?.[zeiger.p] ?? 0] : null;

  return (
    <>
      <section
        ref={oben}
        aria-label={texte.wand}
        className="mx-auto max-w-(--container-inhalt) scroll-mt-4 px-4 pt-2 pb-abschnitt md:px-8 md:pt-14"
      >
        <div className="gap-x-14 gap-y-5 max-lg:flex max-lg:flex-col md:gap-y-10 lg:grid lg:grid-cols-[minmax(0,1fr)_26rem] lg:items-start">
          <div className="flex flex-col gap-3 max-md:sticky max-md:top-0 max-md:z-1 max-md:-mx-4 max-md:bg-papier max-md:px-4 max-md:py-2 md:gap-5 lg:sticky lg:top-24">
            <div
              role="application"
              tabIndex={0}
              aria-label={texte.wand}
              aria-describedby={`${id}-hilfe`}
              onKeyDown={taste}
              onBlur={() => setZeiger(null)}
              data-taglicht
              className="mx-auto w-full max-w-[min(100%,74svh)] rounded-lg bg-gruen-950 p-1.5 max-md:max-w-[min(100%,40svh)] md:p-3"
            >
              <svg
                viewBox={`0 0 ${WAND} ${WAND}`}
                aria-hidden="true"
                onPointerDown={druecke}
                onPointerOver={ziehe}
                className="block aspect-square w-full cursor-pointer touch-manipulation overflow-clip rounded-sm select-none"
              >
                {netz.folge.map((nr) => {
                  const t = teile[nr]!;
                  const ort = netz.orte[nr]!;
                  const fern = Math.max(Math.abs(ort.x - WAND / 2), Math.abs(ort.y - WAND / 2)) / 100;
                  return (
                    <path
                      key={nr}
                      data-f={nr}
                      d={t.d}
                      transform={`translate(${t.x} ${t.y})`}
                      className="stroke-gruen-950 transition-[fill] duration-(--dauer-wechsel) hover:brightness-110 motion-reduce:transition-none"
                      strokeWidth={2.5}
                      strokeLinejoin="round"
                      style={{
                        fill: `var(--color-${GLASUREN[farben[nr] ?? 0]})`,
                        transitionDelay: welle ? `${Math.round(fern * 70)}ms` : '0ms',
                      }}
                    />
                  );
                })}
                {zeigerTeil ? (
                  <g transform={`translate(${zeigerTeil.x} ${zeigerTeil.y})`} fill="none" strokeLinejoin="round" pointerEvents="none">
                    <path d={zeigerTeil.d} className="stroke-tinte" strokeWidth={10} />
                    <path d={zeigerTeil.d} className="stroke-weiss" strokeWidth={5} />
                  </g>
                ) : null}
              </svg>
            </div>
            <div className="flex justify-center gap-2 *:whitespace-nowrap max-md:gap-1.5 max-md:*:min-h-12 max-md:*:px-4 max-md:*:text-16">
              <button
                type="button"
                onClick={() => neuesMuster(String(Math.random()))}
                className="inline-flex min-h-14 druck cursor-pointer items-center justify-center gap-2.5 rounded-pill bg-gruen-950 px-7 text-18 font-bold text-weiss transition-colors duration-(--dauer-rueckmeldung) hover:bg-gruen-800"
              >
                <Shuffle aria-hidden className="size-5 max-sm:hidden" />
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
                  setBemalung({ raster: netz.raster, farben: Array.from({ length: ANZAHL[netz.raster] }, () => 0) });
                }}
                className={KNOPF}
              >
                <Eraser aria-hidden className="size-5 max-sm:hidden" />
                {texte.leeren}
              </button>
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
                    <input
                      type="radio"
                      name={`${id}-glasur`}
                      checked={glasur === i}
                      onChange={() => setGlasur(i)}
                      className="peer sr-only"
                    />
                    <Farbstern glasur={g} />
                    <span className="group-has-checked:font-bold">{texte.glasuren[g]}</span>
                  </label>
                ))}
              </div>
            </Gruppe>

            <Gruppe titel={texte.raster}>
              <div className="grid grid-cols-3 gap-2">
                {RASTER.map((r) => (
                  <label
                    key={r}
                    className="group flex min-h-14 cursor-pointer flex-col items-center gap-1 rounded-md py-2 text-center text-16 leading-tight transition-colors duration-(--dauer-rueckmeldung) hover:bg-gruen-50 has-checked:bg-zypresse has-checked:text-weiss has-focus-visible:outline-3 has-focus-visible:outline-offset-2"
                  >
                    <input type="radio" name={`${id}-raster`} checked={raster === r} onChange={() => void wechsle(r)} className="sr-only" />
                    <svg
                      viewBox="-24 -24 48 48"
                      aria-hidden="true"
                      className="size-14 stroke-current text-tinte transition-transform duration-(--dauer-geste) ease-feder group-has-checked:text-gold motion-safe:group-hover:rotate-[22.5deg]"
                    >
                      <path d={RASTERSTERN[r]} fill="none" strokeWidth={2.5} strokeLinejoin="round" />
                      <path d={RASTERSTERN[r]} transform="scale(0.45)" fill="currentColor" stroke="none" />
                    </svg>
                    <span className="group-has-checked:font-bold">{texte.zacken.replace('{zahl}', String(ZACKEN[r]))}</span>
                  </label>
                ))}
              </div>
              <label htmlFor={`${id}-form`} className="mt-4 block font-bold">
                {texte.form}
              </label>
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
                      className="row-span-2 size-6 [--haken:var(--text-color-kobalt)]"
                    />
                    <span className="text-20 leading-tight font-bold">{texte.weisen[w]}</span>
                    <span className="col-start-2 text-16 text-tinte-2">{texte.weisenText[w]}</span>
                  </label>
                ))}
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

            <Gruppe titel={texte.fertig}>
              <div className="flex flex-col">
                {(
                  [
                    ['#handy', texte.aufsHandy],
                    ['#ausmalbuch', texte.zumAusmalbuch],
                  ] as const
                ).map(([ziel, name]) => (
                  <a
                    key={ziel}
                    href={ziel}
                    className="group flex min-h-14 items-center justify-between gap-4 border-b border-linie py-2 text-20 font-bold hover:text-gruen-800"
                  >
                    {name}
                    <ArrowDown aria-hidden className="size-6 shrink-0 motion-safe:transition motion-safe:group-hover:translate-y-1" />
                  </a>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap gap-2 max-md:*:flex-1 max-md:*:px-3 max-md:*:text-16 max-md:*:leading-tight">
                <button type="button" onClick={() => void speichern().catch(() => undefined)} className={KNOPF}>
                  <Download aria-hidden className="size-5" />
                  {texte.bild}
                </button>
                <button type="button" onClick={() => void teilen()} className={KNOPF}>
                  <Link2 aria-hidden className="size-5" />
                  {texte.link}
                </button>
              </div>
              <p role="status" className={klassen('mt-3 text-18 font-bold text-gruen-800', !meldung && 'sr-only')}>
                {meldung}
              </p>
            </Gruppe>
          </div>
        </div>
      </section>

      {/* Schweres lädt erst, wenn man in die Nähe rollt; die Köpfe stehen schon im HTML */}
      <div ref={unten}>
        <section id="handy" aria-labelledby="werkstatt-handy" className="scroll-mt-4 overflow-clip bg-zypresse text-weiss">
          <div className="handy-buehne mx-auto max-w-(--container-inhalt) px-4 py-abschnitt md:px-8">
            <div className="handy-kopf">{kopfHandy}</div>
            {nah ? (
              <Suspense fallback={<div className="handy-bild" />}>
                <Handy wand={wand} texte={texte.handy} glasuren={texte.glasuren} />
              </Suspense>
            ) : (
              <div className="handy-bild" />
            )}
          </div>
        </section>
        <section id="ausmalbuch" aria-labelledby="werkstatt-ausmalbuch" className="goldbuehne scroll-mt-4 text-tinte">
          <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-8 px-4 py-abschnitt md:gap-12 md:px-8">
            {kopfAusmalbuch}
            {nah ? (
              <Suspense fallback={<div className="malbuch-platz" />}>
                <Ausmalbuch wand={wand} texte={texte.ausmalbuch} glasuren={texte.glasuren} wegBuchstaben={wegBuchstaben} />
              </Suspense>
            ) : (
              <div className="malbuch-platz" />
            )}
          </div>
        </section>
      </div>
    </>
  );
}

type Teile = { texte: WerkstattTexte; kopfHandy: ReactNode; kopfAusmalbuch: ReactNode; wegBuchstaben: ReactNode };
