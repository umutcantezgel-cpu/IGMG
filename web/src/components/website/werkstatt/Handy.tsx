'use client';

import '@/app/gestaltung/werkstatt.css';
import { Download } from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import { klassen } from '@/lib/klassen';
import { type Geraet, GERAETE, gruende, hintergrund, hintergrundSvg, istHell, MASSE } from '@/lib/ornament/hintergrund';
import { type Glasur, GLASUREN } from '@/lib/ornament/werkstatt';
import { Farbstern } from './Farbstern';
import { Gruppe } from './Gruppe';
import { alsPng, aufgeloest, behalte, type Wand } from './teile';

export type HandyTexte = {
  geraet: string;
  geraete: Record<Geraet, string>;
  grund: string;
  speichern: string;
  hinweis: string;
  fehler: string;
  /** „Vorschau: {geraet}“ */
  vorschau: string;
  dateiname: string;
};

/** Was für ein Gerät schaut gerade zu? Dann passt das Bild genau auf dessen Bildschirm. */
function diesesGeraet(): { geraet: Geraet; b: number; h: number } | null {
  const [b, h] = [Math.round(screen.width * devicePixelRatio), Math.round(screen.height * devicePixelRatio)];
  const finger = matchMedia('(pointer: coarse)').matches;
  if (!b || !h || Math.max(b, h) > 4096) return null;
  if (!finger) return b > h ? { geraet: 'rechner', b, h } : null;
  return { geraet: Math.min(screen.width, screen.height) < 600 ? 'telefon' : 'tablet', b: Math.min(b, h), h: Math.max(b, h) };
}

/**
 * Die eigene Wand als Hintergrundbild: ein gezeichnetes Gerät zeigt sie sofort, gespeichert wird in den Bildpunkten des
 * Geräts. Diese Datei lädt erst, wenn man in die Nähe rollt.
 */
export function Handy({ wand, texte, glasuren }: { wand: Wand; texte: HandyTexte; glasuren: Record<Glasur, string> }) {
  const id = useId();
  const [dieses] = useState(diesesGeraet);
  const [geraet, setGeraet] = useState<Geraet>(dieses?.geraet === 'tablet' ? 'tablet' : 'telefon');
  /** Gewählter Grund; ohne Wahl der häufigste der Wand */
  const [wahl, setWahl] = useState<number | null>(null);
  const [fehler, setFehler] = useState(false);
  const moeglich = useMemo(() => gruende(wand.raster, wand.farben), [wand]);
  const grund = wahl !== null && moeglich.includes(wahl) ? wahl : (moeglich[0] ?? 3);
  const mass = dieses?.geraet === geraet ? { ...MASSE[geraet], b: dieses.b, h: dieses.h } : MASSE[geraet];
  const bild = useMemo(
    () => hintergrund(wand.raster, wand.innen, wand.farben, grund, mass),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `mass` hängt nur am Gerät
    [wand, grund, geraet],
  );
  const [jetzt] = useState(() => new Date());
  const sprache = document.documentElement.lang || 'de';

  async function speichern() {
    setFehler(false);
    try {
      await behalte(await alsPng(hintergrundSvg(bild, mass, aufgeloest()), mass.b, mass.h, `${texte.dateiname}-${geraet}.png`));
    } catch {
      setFehler(true);
    }
  }

  return (
    <>
      <div className="handy-bild">
        <div
          role="img"
          aria-label={texte.vorschau.replace('{geraet}', texte.geraete[geraet])}
          data-geraet={geraet}
          data-taglicht
          className="geraet"
          style={{ aspectRatio: `${mass.b} / ${mass.h}` }}
        >
          <svg
            viewBox={`0 0 ${bild.breite} ${bild.hoehe}`}
            preserveAspectRatio="xMidYMax slice"
            className="absolute inset-0 size-full"
            style={{ background: `var(--color-${GLASUREN[bild.grund]})` }}
          >
            {bild.teile.map((t) => (
              <path key={`${t.lage}-${t.farbe}`} d={t.d} style={{ fill: `var(--color-${GLASUREN[t.farbe]})` }} />
            ))}
          </svg>
          <p className={klassen('geraet-uhr', istHell(bild.grund) ? 'text-tinte' : 'text-papier')}>
            <span>{jetzt.toLocaleDateString(sprache, { weekday: 'long', day: 'numeric', month: 'long' })}</span>
            <span className="zeit">{jetzt.toLocaleTimeString(sprache, { hour: '2-digit', minute: '2-digit', hour12: false })}</span>
          </p>
        </div>
      </div>
      <div className="handy-wahl flex flex-col gap-6 md:gap-8">
        <Gruppe titel={texte.geraet} linie="border-weiss/40">
          <div className="flex flex-wrap items-end gap-2">
            {GERAETE.map((g) => (
              <label
                key={g}
                className="flex min-h-28 min-w-26 cursor-pointer flex-col items-center justify-end gap-3 rounded-md px-3 pt-3 pb-3 text-18 leading-tight font-bold transition-colors duration-(--dauer-rueckmeldung) hover:bg-weiss/10 has-checked:bg-gold has-checked:text-tinte has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-weiss"
              >
                <input type="radio" name={`${id}-geraet`} checked={geraet === g} onChange={() => setGeraet(g)} className="sr-only" />
                <Umriss geraet={g} />
                {texte.geraete[g]}
              </label>
            ))}
          </div>
        </Gruppe>
        <Gruppe titel={texte.grund} linie="border-weiss/40">
          <div className="flex flex-wrap gap-x-5 gap-y-3">
            {moeglich.map((f) => {
              const g = GLASUREN[f] ?? 'papier';
              return (
                <label key={f} className="group flex cursor-pointer flex-col items-center gap-1 text-center text-16 leading-tight">
                  <input type="radio" name={`${id}-grund`} checked={grund === f} onChange={() => setWahl(f)} className="peer sr-only" />
                  <Farbstern glasur={g} grund="group-has-checked:bg-papier" />
                  <span className="group-has-checked:font-bold">{glasuren[g]}</span>
                </label>
              );
            })}
          </div>
        </Gruppe>
        <div className="flex flex-col items-start gap-4">
          <button
            type="button"
            onClick={() => void speichern()}
            className="inline-flex min-h-16 druck cursor-pointer items-center justify-center gap-3 rounded-pill bg-gold px-8 text-20 font-bold text-tinte transition-colors duration-(--dauer-rueckmeldung) hover:bg-papier focus-visible:outline-weiss"
          >
            <Download aria-hidden className="size-6" />
            {texte.speichern}
          </button>
          <p className="max-w-text text-18 text-pretty text-gruen-100">{texte.hinweis}</p>
          <p role="status" className={klassen('text-18 font-bold', !fehler && 'sr-only')}>
            {fehler ? texte.fehler : ''}
          </p>
        </div>
      </div>
    </>
  );
}

/** Kleines Zeichen des Geräts */
function Umriss({ geraet }: { geraet: Geraet }) {
  const d = {
    telefon: 'M14 4h16a4 4 0 0 1 4 4v32a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4zM19 9h6',
    tablet: 'M8 6h28a4 4 0 0 1 4 4v30a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V10a4 4 0 0 1 4-4zM21 39h2',
    rechner: 'M7 12h42a3 3 0 0 1 3 3v24H4V15a3 3 0 0 1 3-3zM0 44h56',
  }[geraet];
  return (
    <svg
      viewBox={geraet === 'rechner' ? '-1 0 58 48' : '0 0 44 48'}
      aria-hidden="true"
      fill="none"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-12 stroke-current"
    >
      <path d={d} />
    </svg>
  );
}
