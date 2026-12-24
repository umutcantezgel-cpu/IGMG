'use client';

import '@/app/gestaltung/freitagspause.css';
import { Info, Minus, Plus, Printer } from 'lucide-react';
import { type CSSProperties, type ReactNode, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import {
  type Freitag,
  gueltigePause,
  lageVon,
  MINDESTENS,
  type Pause,
  SCHRITT,
  vorschlag,
  type Zeitraum,
  zeitraeume,
} from '@/lib/gebetszeiten/freitagspause';
import { tagNach } from '@/lib/gebetszeiten/jahr';
import type { FreitagspauseTexte } from './freitagspause-texte';

const SPEICHER = 'igmg-freitagspause';
const uhr = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const setze = (vorlage: string, werte: Record<string, string | number>) =>
  vorlage.replace(/\{(\w+)\}/g, (g, k: string) => String(werte[k] ?? g));
const lies = () => {
  try {
    return window.localStorage.getItem(SPEICHER);
  } catch {
    return null;
  }
};
const nie = () => () => undefined;

/**
 * Die 52 Freitage des Jahres (Welle 24) im Rahmen des Jahresbilds: je Freitag ein Zeichen beim Beginn der Mittagszeit, darüber das
 * Band der eigenen Pause mit zwei Griffen. Stern heißt „liegt in der Pause“, Ring „liegt daneben“; Form und Farbe sagen dasselbe.
 * Solange die Gemeinde keine Freitagszeit pflegt (M-073), ist nur vom Beginn der Mittagszeit die Rede.
 */
export default function Freitagspause({
  freitage,
  von,
  tage,
  sprache,
  stand,
  texte,
  monate,
  unten,
}: {
  freitage: Freitag[];
  /** erster Tag des Bilds „JJJJ-MM-TT“ und Zahl der Tage */
  von: string;
  tage: number;
  sprache: string;
  stand: string | null;
  texte: FreitagspauseTexte;
  monate: ReactNode;
  /** Platz unter den Marken für die Zeiträume in Worten */
  unten: HTMLElement | null;
}) {
  // Das Bild reicht von 11:30 bis 15:00 Uhr, bei anderen Zeiten in halben Stunden weiter
  const [min, max] = useMemo(() => {
    const m = freitage.map((f) => f.minute);
    return [Math.min(690, Math.floor((Math.min(...m) - 15) / 30) * 30), Math.max(900, Math.ceil((Math.max(...m) + 15) / 30) * 30)];
  }, [freitage]);
  const gemerkt = useSyncExternalStore(nie, lies, () => null);
  const [eigene, setEigene] = useState<Pause | null>(null);
  const pause = useMemo(() => {
    if (eigene) return eigene;
    let roh: unknown = null;
    try {
      roh = gemerkt ? JSON.parse(gemerkt) : null;
    } catch {
      // Unlesbar: Vorgabe
    }
    return gueltigePause(roh, min, max);
  }, [eigene, gemerkt, min, max]);

  const setzePause = (neu: Partial<Pause>) => {
    const p = { ...pause, ...neu };
    setEigene(p);
    try {
      window.localStorage.setItem(SPEICHER, JSON.stringify(p));
    } catch {
      // Ohne Speicher gilt die Pause nur für diesen Besuch
    }
  };

  const drin = freitage.filter((f) => lageVon(f.minute, pause) === 'passt').length;
  const satz = setze(texte.satz, { n: drin, alle: freitage.length });
  const raeume = zeitraeume(freitage, pause);
  // Vorgelesen wird erst, wenn die Hand den Griff loslässt
  const [gesagt, setGesagt] = useState('');
  const bild = useRef<HTMLDivElement>(null);
  const sagen = useRef('');
  useEffect(() => {
    sagen.current = satz;
  }, [satz]);
  useEffect(() => {
    const el = bild.current;
    const los = () => setGesagt(sagen.current);
    el?.addEventListener('change', los);
    return () => el?.removeEventListener('change', los);
  }, []);

  const hoch = (m: number) => `${((m - min) / (max - min)) * 100}%`;
  const tagName = (tag: number, jahr = false) =>
    new Intl.DateTimeFormat(sprache, { day: 'numeric', month: 'long', year: jahr ? 'numeric' : undefined, timeZone: 'UTC' }).format(
      new Date(`${tagNach(von, tag)}T00:00:00Z`),
    );
  const raumName = (r: Zeitraum, jahr = false) =>
    r.von === r.bis ? tagName(r.von, jahr) : setze(texte.bis, { von: tagName(r.von, jahr), bis: tagName(r.bis, jahr) });
  const uhrzeiten = (r: Zeitraum) => (r.frueh === r.spaet ? uhr(r.frueh) : setze(texte.bis, { von: uhr(r.frueh), bis: uhr(r.spaet) }));
  const spanne = setze(texte.bis, { von: uhr(pause.von), bis: uhr(pause.bis) });
  const halbe = Array.from({ length: (max - min) / 30 - 1 }, (_, i) => min + 30 * (i + 1));

  return (
    <>
      <div className="mb-6 grid items-end gap-x-12 gap-y-4 md:mb-8 md:gap-y-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <p className="flex flex-col gap-1">
          <span className="font-display text-24 leading-tight font-bold text-balance tabular-nums md:text-36">{satz}</span>
          {stand ? (
            <span className="flex items-center gap-1.5 text-16 text-gruen-100">
              <Info aria-hidden className="size-4 shrink-0" />
              {stand}
            </span>
          ) : null}
        </p>
        <div className="grid grid-cols-2 gap-x-6">
          <div className="flex flex-col border-t-2 border-gruen-100/50 pt-2">
            <p className="text-16 text-gruen-100">{texte.pause}</p>
            <p className="flex min-h-12 items-center font-display text-20 leading-tight font-bold tabular-nums md:text-24">{spanne}</p>
          </div>
          <div className="flex flex-col border-t-2 border-gruen-100/50 pt-2">
            <p id="freitag-weg" className="text-16 text-gruen-100">
              {texte.weg}
            </p>
            <div role="group" aria-labelledby="freitag-weg" className="flex min-h-12 items-center justify-between gap-1">
              <button
                type="button"
                aria-label={texte.weniger}
                disabled={pause.weg <= 0}
                onClick={() => setzePause({ weg: pause.weg - SCHRITT })}
                className="freitag-stufe"
              >
                <Minus aria-hidden className="size-5" />
              </button>
              <span role="status" className="font-display text-20 font-bold whitespace-nowrap tabular-nums md:text-24">
                {setze(texte.minuten, { n: pause.weg })}
              </span>
              <button
                type="button"
                aria-label={texte.mehr}
                disabled={pause.weg >= 60}
                onClick={() => setzePause({ weg: pause.weg + SCHRITT })}
                className="freitag-stufe"
              >
                <Plus aria-hidden className="size-5" />
              </button>
            </div>
          </div>
        </div>
      </div>
      <p role="status" className="sr-only">
        {gesagt}
      </p>
      <div className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-2 text-16 text-gruen-100">
        <div aria-hidden className="relative tabular-nums">
          {halbe
            .filter((m) => m % 60 === 0)
            .map((m) => (
              <span key={m} className="absolute right-0 -translate-y-1/2" style={{ top: hoch(m) }}>
                {m / 60}
              </span>
            ))}
        </div>
        <div ref={bild} className="freitag-bild h-[clamp(20rem,38vw,32rem)]">
          {halbe.map((m) => (
            <span key={m} aria-hidden data-stunde={m % 60 ? undefined : ''} className="freitag-linie" style={{ top: hoch(m) }} />
          ))}
          <div
            aria-hidden
            className="freitag-band"
            style={{ top: hoch(pause.von), height: `${((pause.bis - pause.von) / (max - min)) * 100}%` }}
          >
            {/* Der Weg hin und zurück geht von der Pause ab */}
            <span style={{ height: `${Math.min(50, (pause.weg / (pause.bis - pause.von)) * 100)}%` }} />
            <span style={{ height: `${Math.min(50, (pause.weg / (pause.bis - pause.von)) * 100)}%` }} />
          </div>
          {freitage.map((f) => (
            <span
              key={f.tag}
              aria-hidden
              data-passt={lageVon(f.minute, pause) === 'passt' ? '' : undefined}
              className="freitag-zeichen"
              style={{ left: `${((f.tag + 0.5) / tage) * 100}%`, top: hoch(f.minute) }}
            />
          ))}
          {(['von', 'bis'] as const).map((kante) => (
            <span key={kante} data-kante={kante} className="freitag-griff" style={{ '--ort': hoch(pause[kante]) } as CSSProperties}>
              <input
                type="range"
                min={min}
                max={max}
                step={SCHRITT}
                value={pause[kante]}
                aria-label={texte.kanten[kante]}
                aria-valuetext={uhr(pause[kante])}
                aria-orientation="vertical"
                onChange={(e) => {
                  const m = Number(e.target.value);
                  setzePause(kante === 'von' ? { von: Math.min(m, pause.bis - MINDESTENS) } : { bis: Math.max(m, pause.von + MINDESTENS) });
                }}
              />
              <span aria-hidden>{uhr(pause[kante])}</span>
            </span>
          ))}
        </div>
        <div aria-hidden className="relative col-start-2 mt-2 h-6">
          {monate}
        </div>
      </div>
      {unten ? createPortal(<Zeitraeume {...{ raeume, pause, texte, raumName, uhrzeiten }} />, unten) : null}
      {createPortal(
        <section lang={sprache.slice(0, 2)} className="gespraechsblatt">
          <h1>{texte.blatt.titel}</h1>
          <p className="gespraechsblatt-name">{texte.blatt.name}</p>
          <p>{texte.blatt.anlass}</p>
          <p>
            {texte.pause}: <b>{spanne}</b>. {pause.weg ? `${texte.weg}: ${setze(texte.minuten, { n: pause.weg })}.` : null} {satz}
          </p>
          <table>
            <thead>
              <tr>
                {[texte.blatt.zeitraum, texte.blatt.beginn, texte.blatt.wunsch].map((s) => (
                  <th key={s} scope="col">
                    {s}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {raeume.map((r) => {
                const v = r.lage === 'passt' ? null : vorschlag(r, pause);
                return (
                  <tr key={r.von}>
                    <th scope="row">{raumName(r, true)}</th>
                    <td>{uhrzeiten(r)}</td>
                    <td>
                      {r.lage === 'passt'
                        ? texte.blatt.bleibt
                        : v
                          ? setze(texte.bis, { von: uhr(v.von), bis: uhr(v.bis) })
                          : texte.blatt.laenger}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p>{texte.blatt.bitte}</p>
          <p className="gespraechsblatt-stand">
            {texte.hinweis} {stand ? `${texte.blatt.zeiten}: ${stand}.` : null}
          </p>
        </section>,
        document.body,
      )}
    </>
  );
}

/** Was das Bild zeigt, in Worten: je Zeitraum eine Zeile, und wie weit die Pause wandern müsste */
function Zeitraeume({
  raeume,
  pause,
  texte,
  raumName,
  uhrzeiten,
}: {
  raeume: Zeitraum[];
  pause: Pause;
  texte: FreitagspauseTexte;
  raumName: (r: Zeitraum) => string;
  uhrzeiten: (r: Zeitraum) => string;
}) {
  const drucke = () => {
    const seite = document.documentElement;
    seite.dataset.gespraech = '';
    window.addEventListener('afterprint', () => delete seite.dataset.gespraech, { once: true });
    window.print();
  };
  return (
    <div className="flex flex-col gap-6 pt-6 md:pt-8 md:pl-9">
      <ul className="freitag-raeume">
        {raeume.map((r) => {
          const v = r.lage === 'passt' ? null : vorschlag(r, pause);
          return (
            <li key={r.von}>
              <span aria-hidden data-passt={r.lage === 'passt' ? '' : undefined} className="freitag-zeichen" />
              <span className="min-w-0">
                <b className="font-bold">{raumName(r)}</b>
                <span className="block text-gruen-100">
                  {setze(texte[r.lage], { zeit: uhrzeiten(r) })}
                  {v ? ` ${setze(texte.vorschlag, { zeit: uhr(v.von) })}` : null}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-x-12 gap-y-4">
        <p className="max-w-text text-16 text-gruen-100">{texte.hinweis}</p>
        <button
          type="button"
          onClick={drucke}
          className="inline-flex min-h-12 shrink-0 druck cursor-pointer items-center justify-center gap-2.5 rounded-pill bg-gold px-6 text-18 font-bold text-tinte outline-weiss hover:bg-weiss"
        >
          <Printer aria-hidden className="size-5 shrink-0" />
          {texte.drucken}
        </button>
      </div>
    </div>
  );
}
