'use client';

import { Info } from 'lucide-react';
import { lazy, type ReactNode, Suspense, useId, useLayoutEffect, useMemo, useRef, useState, useTransition } from 'react';
import { Achtstern } from '@/components/website/Icons';
import { freitageAus } from '@/lib/gebetszeiten/freitagspause';
import { jahresminuten, type Jahreskurven, tagNach } from '@/lib/gebetszeiten/jahr';
import { GEBETE, type Gebet } from '@/lib/gebetszeiten/typen';
import { klassen } from '@/lib/klassen';
import type { FreitagspauseTexte } from './freitagspause-texte';

/** Kommt erst mit dem Tipp auf „Freitage“ */
const Freitagspause = lazy(() => import('./Freitagspause'));

const uhr = (m: number) => `${String(Math.floor((m % 1440) / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

/**
 * Regler über dem Jahresbild: ein natives Schiebefeld liegt unsichtbar über der ganzen Fläche, also gehen Maus, Finger
 * und Pfeiltasten. Die sechs Zeiten des Tages stehen groß darüber und zugleich als Sterne auf der Linie.
 */
export function Jahresregler({
  kurven,
  heute,
  sprache,
  namen,
  marken,
  stand,
  texte,
  freitag,
  stunden,
  monate,
  children,
}: {
  kurven: Jahreskurven;
  heute: number;
  sprache: string;
  namen: Record<Gebet, string>;
  marken: { tag: number; name: string }[];
  /** „berechnet (vorläufig)“ oder null */
  stand: string | null;
  texte: { regler: string; marken: string; dauer: string };
  /** „Freitage“ als fünfte Marke (Welle 24); `fest`: gepflegter Beginn des Freitagsgebets in Minuten oder null */
  freitag: { marke: string; fest: number | null; texte: FreitagspauseTexte };
  stunden: ReactNode;
  monate: ReactNode;
  children: ReactNode;
}) {
  const id = useId();
  const [tag, setTag] = useState(heute);
  const [zeigtFreitage, setZeigtFreitage] = useState(false);
  const [laedt, starte] = useTransition();
  const reihe = useRef<HTMLDivElement>(null);
  const oben = useRef<number | null>(null);
  const [unten, setUnten] = useState<HTMLDivElement | null>(null);
  /** Das Bild über den Marken tauscht seinen Inhalt; die gerade getippte Marke bleibt dabei unter dem Finger. */
  const zeige = (freitage: boolean, neu = tag) => {
    oben.current = reihe.current?.getBoundingClientRect().top ?? null;
    // Als Übergang: Bis der Teil geladen ist, steht das alte Bild
    starte(() => {
      setTag(neu);
      setZeigtFreitage(freitage);
    });
  };
  useLayoutEffect(() => {
    const vorher = oben.current;
    oben.current = null;
    if (vorher !== null && reihe.current) window.scrollBy({ top: reihe.current.getBoundingClientRect().top - vorher, behavior: 'instant' });
  }, [zeigtFreitage]);
  const minuten = useMemo(() => jahresminuten(kurven), [kurven]);
  const freitage = useMemo(() => freitageAus(kurven.von, minuten.ogle, freitag.fest), [kurven.von, minuten.ogle, freitag.fest]);
  const datum = new Intl.DateTimeFormat(sprache, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${tagNach(kurven.von, tag)}T00:00:00Z`),
  );
  const zeiten = GEBETE.map((g) => ({ g, m: minuten[g][tag] ?? 0 }));
  const licht = (minuten.aksam[tag] ?? 0) - (minuten.gunes[tag] ?? 0);
  const dauer = texte.dauer.replace('{std}', String(Math.floor(licht / 60))).replace('{min}', String(licht % 60));
  const links = `${((tag + 0.5) / kurven.tage) * 100}%`;
  return (
    <div className="flex flex-col">
      {zeigtFreitage ? (
        <Suspense fallback={null}>
          <Freitagspause
            freitage={freitage}
            von={kurven.von}
            tage={kurven.tage}
            sprache={sprache}
            stand={stand}
            texte={freitag.texte}
            monate={monate}
            unten={unten}
          />
        </Suspense>
      ) : (
        <>
          <div className="mb-6 grid items-end gap-x-12 gap-y-4 md:mb-8 md:gap-y-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
            <p className="flex flex-col gap-1">
              <span className="font-display text-36 leading-tight font-bold text-balance md:text-48">{datum}</span>
              <span className="text-18 text-gruen-100">{dauer}</span>
              {stand ? (
                <span className="flex items-center gap-1.5 text-16 text-gruen-100">
                  <Info aria-hidden className="size-4 shrink-0" />
                  {stand}
                </span>
              ) : null}
            </p>
            <dl className="grid grid-cols-3 gap-x-4 gap-y-3 sm:grid-cols-6 md:gap-y-4 gross:grid-cols-2">
              {zeiten.map(({ g, m }) => (
                <div key={g} className="flex flex-col border-t-2 border-gruen-100/50 pt-2">
                  <dt className="flex items-center gap-1.5 text-16 text-gruen-100">
                    <span data-licht={g} className={klassen('size-3.5 shrink-0 sternform', FARBE[g])} aria-hidden />
                    {namen[g]}
                  </dt>
                  <dd className="zeit text-30">{uhr(m)}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-2 text-16 text-gruen-100">
            <div aria-hidden className="relative tabular-nums">
              {stunden}
            </div>
            <div className="relative h-[clamp(20rem,38vw,32rem)] rounded-sm focus-within:outline-3 focus-within:outline-offset-4 focus-within:outline-gold">
              <div className="absolute inset-0 overflow-clip rounded-sm">{children}</div>
              <div aria-hidden className="pointer-events-none absolute inset-y-0 w-0" style={{ left: links }}>
                <span className="absolute inset-y-0 -left-0.75 w-1.5 bg-gruen-950/60" />
                <span className="absolute inset-y-0 -left-px w-0.5 bg-weiss" />
                {zeiten.map(({ g, m }) => (
                  <Achtstern
                    key={g}
                    className="absolute size-5 -translate-1/2 text-weiss drop-shadow-sm md:size-6"
                    style={{ top: `${(Math.min(m, 1440) / 1440) * 100}%` }}
                  />
                ))}
              </div>
              <input
                id={id}
                type="range"
                min={0}
                max={kurven.tage - 1}
                value={tag}
                onChange={(e) => setTag(Number(e.target.value))}
                aria-label={texte.regler}
                aria-valuetext={`${datum}: ${zeiten.map(({ g, m }) => `${namen[g]} ${uhr(m)}`).join(', ')}`}
                className="absolute inset-0 m-0 size-full cursor-ew-resize touch-pan-y opacity-0"
              />
            </div>
            <div aria-hidden className="relative col-start-2 mt-2 h-6">
              {monate}
            </div>
          </div>
        </>
      )}
      <div
        ref={reihe}
        role="group"
        aria-label={texte.marken}
        className="-mx-4 mt-3 flex snap-x scroll-px-4 scrollbar-none gap-2 overflow-x-auto px-4 py-1 md:mx-0 md:flex-wrap md:overflow-visible md:px-0 md:py-0 md:pl-9"
      >
        {marken.map((m) => (
          <button
            key={m.name}
            type="button"
            aria-pressed={!zeigtFreitage && tag === m.tag}
            onClick={() => (zeigtFreitage ? zeige(false, m.tag) : setTag(m.tag))}
            className={markeStil(!zeigtFreitage && tag === m.tag)}
          >
            {m.name}
          </button>
        ))}
        <button
          type="button"
          aria-pressed={zeigtFreitage}
          aria-busy={laedt || undefined}
          onClick={() => zeige(!zeigtFreitage)}
          className={markeStil(zeigtFreitage)}
        >
          {freitag.marke}
        </button>
      </div>
      {/* Was zu den Freitagen gehört, steht unter den Marken: Der Finger bleibt, wo er ist */}
      <div ref={setUnten} />
    </div>
  );
}

const markeStil = (gewaehlt: boolean) =>
  klassen(
    'inline-flex min-h-12 shrink-0 druck cursor-pointer snap-start items-center rounded-pill border-2 px-5 text-18 font-bold outline-weiss transition-colors duration-(--dauer-rueckmeldung)',
    gewaehlt ? 'border-gold bg-gold text-tinte' : 'border-gruen-100/60 text-weiss hover:border-weiss hover:bg-weiss hover:text-gruen-950',
  );

/** Farbpunkt der Legende: dieselbe Glasur wie die Fläche im Bild */
const FARBE: Record<Gebet, string> = {
  imsak: 'bg-[#014553]',
  gunes: 'bg-licht-1',
  ogle: 'bg-licht-1',
  ikindi: 'bg-licht-2',
  aksam: 'bg-licht-2',
  yatsi: 'bg-licht-1',
};
