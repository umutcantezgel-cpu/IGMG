'use client';

import '@/app/gestaltung/tesbih.css';
import { History, RotateCcw, Undo2, Volume2, VolumeX } from 'lucide-react';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { klassen } from '@/lib/klassen';
import { stern } from '@/lib/ornament/stern';
import { BILD, MITTE, stelle, teile, ZIELE, type Ziel } from './kette';
import { BUEHNE, Perle, Stein } from './Perle';
import { type Farbe, FARBEN, setze, useStand } from './stand';

export type TesbihTexte = {
  weiter: string;
  tippen: string;
  /** „{zahl} von {ziel}, Runde {runde}“ */
  ansage: string;
  von: string;
  runde: string;
  ziel: string;
  farbe: string;
  farben: Record<Farbe, string>;
  zurueck: string;
  neu: string;
  /** Steht nach „Von vorn“ an dessen Platz */
  zurueckholen: string;
  /** Ansage nach „Von vorn“ */
  geleert: string;
  ton: string;
};

/** Mitte des Sterns mit der Zahl */
const STERN_Y = 236;
const RING = stern(8, 158, 121);

/** So lange lässt sich „Von vorn“ mindestens zurücknehmen; danach, bis die erste neue Perle gezogen ist */
const FRIST = 10_000;
/** Ein versehentlicher Doppeltipp soll „Von vorn“ nicht gleich wieder aufheben */
const DOPPELT = 500;

/** Kurzer Holzklang, im Browser erzeugt */
function klick(ctx: AudioContext, hell: boolean) {
  const [o, g] = [ctx.createOscillator(), ctx.createGain()];
  const t = ctx.currentTime;
  o.type = 'triangle';
  o.frequency.setValueAtTime(hell ? 1500 : 980, t);
  o.frequency.exponentialRampToValueAtTime(hell ? 700 : 320, t + 0.05);
  g.gain.setValueAtTime(0.35, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + (hell ? 0.22 : 0.07));
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + 0.25);
}

/**
 * Tesbih zum Antippen (ADR 0055): Die ganze Schlinge ist ein Knopf, jeder Druck zieht eine Perle durch die Lücke nach links.
 * Die Zahl steht in einem Achtstern, dessen goldener Umriss sich mit der Runde schließt. Farbe, Rundenlänge und Stand merkt
 * sich das Gerät; es geht nichts ins Netz. „Von vorn“ steht abseits und lässt sich an derselben Stelle zurücknehmen.
 */
export function Tesbih({
  texte,
  titel,
  einleitung,
  schmuck,
}: {
  texte: TesbihTexte;
  titel: ReactNode;
  einleitung: ReactNode;
  schmuck: ReactNode;
}) {
  const stand = useStand();
  const { gezaehlt, ziel, farbe, ton } = stand;
  const { zahl, runde } = stelle(gezaehlt, ziel);
  const klang = useRef<AudioContext>(null);
  const geleertUm = useRef(0);
  const [weg, setWeg] = useState<{ gezaehlt: number; abgelaufen: boolean } | null>(null);
  const b = BUEHNE[farbe];
  const voll = zahl === ziel;
  const holbar = weg !== null && (!weg.abgelaufen || !gezaehlt);

  useEffect(() => {
    if (!weg || weg.abgelaufen) return;
    const uhr = setTimeout(() => setWeg({ ...weg, abgelaufen: true }), FRIST);
    return () => clearTimeout(uhr);
  }, [weg]);

  /** „Von vorn“ und „Zurückholen“ sind ein Knopf: So bleibt der Fokus, wo er war. Neu gezählte Perlen kommen dazu. */
  const vonVorn = () => {
    const jetzt = performance.now();
    if (holbar) {
      if (jetzt - geleertUm.current < DOPPELT) return;
      setWeg(null);
      setze({ gezaehlt: weg.gezaehlt + gezaehlt });
    } else if (gezaehlt) {
      geleertUm.current = jetzt;
      setWeg({ gezaehlt, abgelaufen: false });
      setze({ gezaehlt: 0 });
    }
  };
  const weiter = () => {
    if (weg?.abgelaufen) setWeg(null);
    const neu = setze({ gezaehlt: gezaehlt + 1 });
    const schluss = stelle(neu.gezaehlt, ziel).zahl === ziel;
    navigator.vibrate?.(schluss ? [18, 60, 40] : 8);
    if (!ton) return;
    klang.current ??= new AudioContext();
    klick(klang.current, schluss);
  };
  const kachel =
    'inline-flex min-h-12 druck cursor-pointer items-center gap-2 rounded-pill px-4 text-18 font-bold outline-current max-sm:[&>svg]:hidden md:px-5';
  const rahmen = 'border-2 border-current aria-disabled:cursor-default aria-disabled:opacity-50';
  const gefuellt = b.dunkel ? 'bg-weiss text-tinte' : 'bg-tinte text-weiss';

  return (
    <section
      data-taglicht=""
      className={klassen('relative isolate overflow-clip transition-colors duration-(--dauer-auftritt)', b.flaeche)}
    >
      {schmuck}
      <div className="mx-auto grid max-w-(--container-inhalt) gap-x-16 px-4 md:px-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,6fr)] lg:grid-rows-[1fr_1.4fr_auto]">
        {titel}
        <div className="relative mx-auto w-full max-w-130 touch-manipulation select-none lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <svg viewBox={`0 ${BILD.oben} ${BILD.b} ${BILD.h}`} aria-hidden="true" className={klassen('tesbih block w-full', b.stein)}>
            <defs>
              <Stein id="tesbih-stein" />
            </defs>
            <path
              d={`M${MITTE.x - MITTE.r} -220V${MITTE.y}A${MITTE.r} ${MITTE.r} 0 0 0 ${MITTE.x + MITTE.r} ${MITTE.y}V-220`}
              fill="none"
              strokeWidth="5"
              className={b.faden}
            />
            <g transform={`translate(${MITTE.x} ${STERN_Y}) scale(.87)`} fill="none" strokeLinejoin="round">
              <path d={RING} strokeWidth="5" className="stroke-current opacity-25" />
              <path
                d={RING}
                pathLength={ziel}
                strokeWidth="9"
                strokeDasharray={`${zahl} ${ziel}`}
                className={klassen('tesbih-ring', b.dunkel ? 'stroke-gold' : 'stroke-tinte', !zahl && 'opacity-0')}
              />
            </g>
            <text
              key={gezaehlt}
              x={MITTE.x}
              y={STERN_Y - 14}
              dy="0.35em"
              textAnchor="middle"
              className={klassen('tesbih-zahl fill-current font-display font-bold tabular-nums', voll && 'tesbih-voll')}
              fontSize="112"
            >
              {zahl}
            </text>
            <g textAnchor="middle" className="tesbih-zeilen fill-current font-bold">
              <text x={MITTE.x} y={STERN_Y + 66} fontSize="25" className="font-display">
                {texte.von.replace('{ziel}', String(ziel))}
              </text>
              <text x={MITTE.x} y={STERN_Y + 178} fontSize="22">
                {texte.runde.replace('{runde}', String(runde))}
              </text>
            </g>
            {teile(gezaehlt, ziel).map((t) => (
              <g key={t.schluessel} className="tesbih-teil" style={{ transform: t.transform }}>
                {t.art === 'perle' ? (
                  <Perle farbe={farbe} stein="tesbih-stein" gegen={t.gegen} />
                ) : t.art === 'pul' ? (
                  <>
                    <rect x="-9" y="-37" width="18" height="74" rx="9" className={b.schatten} />
                    <rect x="-9" y="-37" width="12" height="70" rx="6" className={b.stern} />
                  </>
                ) : (
                  <>
                    <path
                      d="M-30 0C-12 1 0 12 2 42"
                      fill="none"
                      strokeWidth="4"
                      className={klassen('tesbih-teil', b.faden)}
                      style={{ transform: t.faden }}
                    />
                    <g className="tesbih-lot" style={{ transform: t.lot }}>
                      <path d="M-8 78H8L16 138Q0 147-16 138Z" className={b.quaste} />
                      <path d="M-4 84L-8 138M0 84V140M4 84L8 138" strokeWidth="1.5" className={klassen('opacity-60', b.rille)} />
                      <path d="M-15-26H15L12-5C27 16 24 54 10 72H-10C-24 54-27 16-12-5Z" className={b.schatten} />
                      <path d="M-13-24H10L8-5C21 16 18 50 6 68H-9C-22 50-24 16-11-5Z" fill="url(#tesbih-stein)" />
                      <rect x="-13" y="68" width="26" height="11" rx="5.5" className={b.schatten} />
                      <rect x="-12" y="67.5" width="22" height="8.5" rx="4" className={b.stern} />
                      <path d="M-12 14C-15 26-14 38-10 50" fill="none" strokeWidth="5" strokeLinecap="round" className="stroke-weiss" />
                    </g>
                  </>
                )}
              </g>
            ))}
          </svg>
          <button
            type="button"
            onClick={weiter}
            aria-label={texte.weiter}
            className="absolute inset-0 z-10 cursor-pointer rounded-lg outline-current focus-visible:outline-4 focus-visible:-outline-offset-8"
          />
          <p aria-live="polite" className="sr-only">
            {gezaehlt
              ? texte.ansage.replace('{zahl}', String(zahl)).replace('{ziel}', String(ziel)).replace('{runde}', String(runde))
              : weg
                ? texte.geleert
                : ''}
          </p>
          <p
            aria-hidden
            className={klassen(
              'pointer-events-none absolute inset-x-0 bottom-[12%] text-center text-20 font-bold transition-opacity duration-(--dauer-wechsel) gross:static gross:mt-4',
              gezaehlt > 0 && 'opacity-0',
            )}
          >
            {texte.tippen}
          </p>
        </div>
        <div className="mx-auto flex w-full max-w-130 flex-wrap gap-2 md:gap-3 lg:col-start-2 lg:row-start-3 lg:pb-12">
          <button
            type="button"
            aria-disabled={!gezaehlt}
            onClick={() => gezaehlt && setze({ gezaehlt: gezaehlt - 1 })}
            className={klassen(kachel, rahmen)}
          >
            <Undo2 aria-hidden className="size-5" />
            {texte.zurueck}
          </button>
          <button
            type="button"
            aria-pressed={ton}
            onClick={() => setze({ ton: !ton })}
            className={klassen(kachel, 'border-2 border-current', ton && gefuellt)}
          >
            {ton ? <Volume2 aria-hidden className="size-5" /> : <VolumeX aria-hidden className="size-5" />}
            {texte.ton}
          </button>
          <button
            type="button"
            aria-disabled={!gezaehlt && !holbar}
            onClick={vonVorn}
            className={klassen(kachel, rahmen, 'ml-auto', holbar && gefuellt)}
          >
            {holbar ? <History aria-hidden className="size-5" /> : <RotateCcw aria-hidden className="size-5" />}
            {holbar ? texte.zurueckholen : texte.neu}
          </button>
        </div>
        <div className="flex flex-col gap-10 pt-10 pb-12 lg:col-start-1 lg:row-span-2 lg:row-start-2 lg:pt-8">
          {einleitung}
          <Einstellungen texte={texte} ziel={ziel} farbe={farbe} />
        </div>
      </div>
    </section>
  );
}

/** Länge der Runde und Farbe. Wer die Länge wechselt, verliert nichts: Dieselbe Zahl wird nur anders eingeteilt. */
function Einstellungen({ texte, ziel, farbe }: { texte: TesbihTexte; ziel: Ziel; farbe: Farbe }) {
  return (
    <>
      <div role="group" aria-label={texte.ziel} className="flex flex-col gap-3">
        <p className="text-18 font-bold">{texte.ziel}</p>
        <div className="flex gap-6">
          {ZIELE.map((z) => (
            <button
              key={z}
              type="button"
              aria-pressed={ziel === z}
              onClick={() => setze({ ziel: z })}
              className={klassen(
                'min-h-14 druck cursor-pointer border-b-6 px-1 font-display text-48 leading-none font-bold outline-current transition-opacity duration-(--dauer-rueckmeldung)',
                ziel === z ? 'border-current' : 'border-transparent opacity-60 hover:opacity-100',
              )}
            >
              {z}
            </button>
          ))}
        </div>
      </div>
      <div role="group" aria-label={texte.farbe} className="flex flex-col gap-3">
        <p className="text-18 font-bold">
          {texte.farbe}: <span className="font-normal">{texte.farben[farbe]}</span>
        </p>
        <div className="flex gap-3">
          {FARBEN.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={farbe === f}
              aria-label={texte.farben[f]}
              onClick={() => setze({ farbe: f })}
              className={klassen(
                'size-16 druck cursor-pointer rounded-full border-4 p-1 outline-current',
                farbe === f ? 'border-current' : 'border-transparent',
              )}
            >
              <svg viewBox="-34 -34 68 68" aria-hidden="true" className={klassen('size-full overflow-visible', BUEHNE[f].stein)}>
                <defs>
                  <Stein id={`tesbih-stein-${f}`} />
                </defs>
                <Perle farbe={f} stein={`tesbih-stein-${f}`} />
              </svg>
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
