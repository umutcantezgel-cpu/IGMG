'use client';

import { type PointerEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { klassen } from '@/lib/klassen';

export type TakvimBlatt = {
  datum: string;
  monat: string;
  wochentag: string;
  hijri: string;
  zaehlung: string;
  besonders: string | null;
  vorlaeufig: string | null;
  zeiten: string[];
};
type Gebete = { licht: string; name: string }[];

/** Ab diesem Weg (px) reißt das Blatt beim Ziehen ab */
const REISST = 90;

function Blatt({ blatt: b, gebete }: { blatt: TakvimBlatt; gebete: Gebete }) {
  const rot = b.besonders !== null || new Date(`${b.datum}T00:00:00Z`).getUTCDay() === 5;
  return (
    <div data-taglicht className="takvim-papier flex h-full flex-col bg-weiss px-5 pt-4 pb-5 text-tinte sm:px-7">
      <p className="flex items-baseline justify-between font-display text-24 leading-tight font-bold sm:text-30">
        <span>{b.monat}</span>
        <span className="text-tinte-2">{b.datum.slice(0, 4)}</span>
      </p>
      <time dateTime={b.datum} className={klassen('flex flex-1 flex-col items-center justify-center', rot && 'text-koralle')}>
        <span className="font-display text-[11rem] leading-[0.85] font-bold tracking-titel tabular-nums sm:text-[14rem]">
          {Number(b.datum.slice(8))}
        </span>
        <span className="pt-3 font-display text-30 leading-tight font-bold sm:text-36">{b.wochentag}</span>
      </time>
      {/* Nur wo der Tag einen Anlass hat; die Höhe des Blocks steht fest, er springt beim Blättern nicht */}
      {b.besonders ? (
        <p className="flex min-h-14 items-center justify-center gap-2.5 pb-3 text-center text-18 leading-tight font-bold">
          <span aria-hidden className="size-5 shrink-0 bg-gold sternform" />
          <span>
            {b.besonders}
            {b.vorlaeufig ? <span className="sr-only"> · {b.vorlaeufig}</span> : null}
          </span>
        </p>
      ) : null}
      <p className="flex flex-wrap justify-between gap-x-4 border-y-2 border-tinte py-2 text-18 font-bold">
        <span>{b.hijri}</span>
        <span lang="tr">{b.zaehlung}</span>
      </p>
      <dl className="grid grid-cols-3 gap-1 pt-3">
        {gebete.map(({ licht, name }, i) => (
          <div key={licht} data-licht={licht} className="bg-licht-1 px-3 py-1.5 text-licht-text">
            <dt className="text-16 leading-tight">{name}</dt>
            <dd className="zeit text-20 leading-tight">{b.zeiten[i]}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/**
 * Block mit losen Blättern: „Abreißen“ (Knopf) oder das Blatt wegziehen. Darunter liegt schon der nächste Tag. Ohne
 * Bewegung wechselt das Blatt sofort; der neue Tag wird vorgelesen.
 */
export function Abreissblock({
  blaetter,
  gebete,
  texte,
  stand,
  children,
}: {
  blaetter: TakvimBlatt[];
  gebete: Gebete;
  texte: { abreissen: string; zuruecklegen: string; heute: string };
  stand: string | null;
  children: ReactNode;
}) {
  const [heute, setHeute] = useState(0);
  const [nr, setNr] = useState(0);
  const [zug, setZug] = useState<readonly [number, number] | null>(null);
  const [faellt, setFaellt] = useState(false);
  const start = useRef<readonly [number, number] | null>(null);
  useEffect(() => {
    const datum = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(new Date());
    const stelle = blaetter.findIndex((b) => b.datum === datum);
    if (stelle < 1) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Die Seite ist statisch: Der Browser kennt das wirkliche Datum
    setHeute(stelle);
    setNr(stelle);
  }, [blaetter]);

  const blatt = blaetter[nr];
  const naechstes = blaetter[nr + 1];
  if (!blatt) return null;
  const weiter = () => {
    setFaellt(false);
    setZug(null);
    setNr((n) => Math.min(n + 1, blaetter.length - 1));
  };
  const abreissen = () => {
    if (!naechstes || faellt) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) weiter();
    else setFaellt(true);
  };
  const ziehen = (e: PointerEvent) => {
    if (start.current) setZug([e.clientX - start.current[0], e.clientY - start.current[1]]);
  };
  const loslassen = () => {
    if (!start.current) return;
    start.current = null;
    if (zug && Math.hypot(...zug) > REISST) abreissen();
    else setZug(null);
  };
  const [x, y] = zug ?? [0, 0];
  const seite = x < 0 ? -1 : 1;
  return (
    <div className="mx-auto grid max-w-(--container-inhalt) items-center gap-x-14 gap-y-5 px-4 py-abschnitt md:px-8 lg:grid-cols-[minmax(0,1fr)_27rem]">
      {/* Am Telefon erst Titel und Block, der Knopf liegt unter dem Daumen, die Erklärung folgt */}
      <div className="contents lg:flex lg:flex-col lg:items-start lg:gap-5">
        {children}
        <div className="flex flex-wrap items-center gap-3 pt-5 max-lg:order-2 max-lg:mx-auto max-lg:w-full max-lg:max-w-108 lg:pt-3 max-lg:[&>button]:grow max-lg:[&>button]:justify-center">
          <button
            type="button"
            onClick={abreissen}
            disabled={!naechstes}
            className="inline-flex min-h-14 druck cursor-pointer items-center rounded-pill bg-weiss px-7 text-20 font-bold text-tinte outline-weiss transition-colors duration-(--dauer-rueckmeldung) hover:bg-gold disabled:cursor-not-allowed disabled:opacity-60"
          >
            {texte.abreissen}
          </button>
          {nr > 0 ? (
            <button
              type="button"
              onClick={() => setNr(nr - 1)}
              className="inline-flex min-h-14 druck cursor-pointer items-center rounded-pill border-2 border-weiss px-6 text-18 font-bold outline-weiss transition-colors duration-(--dauer-rueckmeldung) hover:bg-weiss hover:text-tinte"
            >
              {texte.zuruecklegen}
            </button>
          ) : null}
          {nr > heute ? (
            <button
              type="button"
              onClick={() => setNr(heute)}
              className="inline-flex min-h-14 cursor-pointer items-center px-3 text-18 font-bold underline decoration-gold decoration-2 underline-offset-6 outline-weiss hover:decoration-weiss"
            >
              {texte.heute}
            </button>
          ) : null}
        </div>
        {stand ? <p className="text-16 max-lg:order-3">{stand}</p> : null}
      </div>
      <div className="relative mx-auto w-full max-w-108 max-lg:order-1">
        <div aria-hidden className="flex h-12 items-center justify-between bg-gruen-950 px-10 sm:px-16">
          <span className="size-6 bg-koralle sternform" />
          <span className="size-6 bg-koralle sternform" />
        </div>
        <div data-taglicht className="takvim-papier relative h-136 sm:h-168">
          {/* Die Kanten der Blätter darunter */}
          <div aria-hidden className="absolute inset-x-2 top-0 -bottom-4 bg-weiss/50" />
          <div aria-hidden className="absolute inset-x-1 top-0 -bottom-2 bg-weiss/75" />
          <div aria-hidden className="absolute inset-0">
            <Blatt blatt={naechstes ?? blatt} gebete={gebete} />
          </div>
          <div aria-live="polite" aria-atomic className="absolute inset-0">
            <div
              key={nr}
              data-takvim-blatt={blatt.datum}
              onPointerDown={(e) => {
                if (!naechstes || faellt || !e.isPrimary || e.button !== 0) return;
                start.current = [e.clientX, e.clientY];
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={ziehen}
              onPointerUp={loslassen}
              onPointerCancel={() => {
                start.current = null;
                setZug(null);
              }}
              onTransitionEnd={(e) => {
                if (faellt && e.target === e.currentTarget && e.propertyName === 'transform') weiter();
              }}
              className={klassen(
                'h-full origin-top touch-pan-y select-none',
                naechstes && 'cursor-grab active:cursor-grabbing',
                zug && !faellt
                  ? 'shadow-s3'
                  : 'transition-[transform,opacity] duration-(--dauer-geste) ease-(--ease-standard) motion-reduce:transition-none',
              )}
              style={
                faellt
                  ? { transform: `translate(${x + seite * 60}px, 70%) rotate(${seite * 16}deg)`, opacity: 0 }
                  : zug
                    ? { transform: `translate(${x}px, ${Math.max(y, 0)}px) rotate(${x / 24}deg)` }
                    : undefined
              }
            >
              <Blatt blatt={blatt} gebete={gebete} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
