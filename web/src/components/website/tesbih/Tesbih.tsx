'use client';

import { RotateCcw, Undo2, Volume2, VolumeX } from 'lucide-react';
import { type ReactNode, useRef } from 'react';
import { klassen } from '@/lib/klassen';
import { stern } from '@/lib/ornament/stern';
import { BILD, MITTE, stelle, teile, ZIELE, type Ziel } from './kette';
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
  ton: string;
};

/** Perle und Bühne gehören zusammen wie Glasur und Grund: jede Farbe leuchtet auf ihrer Gegenfarbe. */
const BUEHNE: Record<Farbe, { flaeche: string; perle: string; schatten: string; stern: string; faden: string; dunkel: boolean }> = {
  tuerkis: {
    flaeche: 'bg-koralle text-weiss',
    perle: 'fill-tuerkis-hell',
    schatten: 'fill-tuerkis',
    stern: 'fill-weiss',
    faden: 'stroke-gold',
    dunkel: true,
  },
  koralle: {
    flaeche: 'bg-tuerkis-hell text-tinte',
    perle: 'fill-koralle',
    schatten: 'fill-tinte',
    stern: 'fill-lampe',
    faden: 'stroke-tinte',
    dunkel: false,
  },
  bernstein: {
    flaeche: 'bg-kobalt text-weiss',
    perle: 'fill-gold',
    schatten: 'fill-gold-tief',
    stern: 'fill-lampe',
    faden: 'stroke-weiss',
    dunkel: true,
  },
  kobalt: {
    flaeche: 'bg-gold text-tinte',
    perle: 'fill-kobalt',
    schatten: 'fill-tinte',
    stern: 'fill-tuerkis-hell',
    faden: 'stroke-tinte',
    dunkel: false,
  },
};
const PROBE: Record<Farbe, string> = { tuerkis: 'bg-tuerkis-hell', koralle: 'bg-koralle', bernstein: 'bg-gold', kobalt: 'bg-kobalt' };

/** Mitte des Sterns mit der Zahl */
const STERN_Y = 236;
const KERBE = stern(8, 19, 14.5);
const RING = stern(8, 158, 121);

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
 * sich das Gerät; es geht nichts ins Netz.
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
  const b = BUEHNE[farbe];
  const voll = zahl === ziel;

  const weiter = () => {
    const neu = setze({ gezaehlt: gezaehlt + 1 });
    const schluss = stelle(neu.gezaehlt, ziel).zahl === ziel;
    navigator.vibrate?.(schluss ? [18, 60, 40] : 8);
    if (!ton) return;
    klang.current ??= new AudioContext();
    klick(klang.current, schluss);
  };
  const waehle = (z: Ziel) => setze({ ziel: z, gezaehlt: 0 });
  const kachel =
    'inline-flex min-h-12 druck cursor-pointer items-center gap-2 rounded-pill px-4 text-18 font-bold outline-current max-sm:[&>svg]:hidden md:px-5';

  return (
    <section
      data-taglicht=""
      className={klassen('relative isolate overflow-clip transition-colors duration-(--dauer-auftritt)', b.flaeche)}
    >
      {schmuck}
      <div className="mx-auto grid max-w-(--container-inhalt) gap-x-16 px-4 md:px-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,6fr)] lg:grid-rows-[1fr_1.4fr_auto]">
        {titel}
        <div className="relative mx-auto w-full max-w-130 touch-manipulation select-none lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <svg viewBox={`0 ${BILD.oben} ${BILD.b} ${BILD.h}`} aria-hidden="true" className="tesbih block w-full">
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
            <g textAnchor="middle" className="fill-current font-bold">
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
                  <>
                    <circle r="33.5" className={b.schatten} />
                    <g className="tesbih-teil" style={{ transform: t.gegen }}>
                      <circle cx="-3" cy="-4" r="28.5" className={b.perle} />
                    </g>
                    <path d={KERBE} className={b.stern} />
                    <circle r="5.5" className={b.schatten} />
                  </>
                ) : t.art === 'pul' ? (
                  <>
                    <rect x="-9" y="-37" width="18" height="74" rx="9" className={b.schatten} />
                    <rect x="-9" y="-37" width="12" height="70" rx="6" className={b.stern} />
                  </>
                ) : (
                  <g strokeWidth="4" className={klassen(b.perle, b.dunkel ? 'stroke-weiss' : 'stroke-tinte')}>
                    <path d="M-17-24H17L13 0C27 22 25 62 9 88H-9C-25 62-27 22-13 0Z" />
                    <path d="M-13 88H13L9 106H-9Z" />
                    <path d="M0 106V122" />
                    <circle cy="132" r="11" />
                  </g>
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
            {gezaehlt ? texte.ansage.replace('{zahl}', String(zahl)).replace('{ziel}', String(ziel)).replace('{runde}', String(runde)) : ''}
          </p>
          <p
            aria-hidden
            className={klassen(
              'pointer-events-none absolute inset-x-0 bottom-[12%] text-center text-20 font-bold transition-opacity duration-(--dauer-wechsel)',
              gezaehlt > 0 && 'opacity-0',
            )}
          >
            {texte.tippen}
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-2 md:gap-3 lg:col-start-2 lg:row-start-3 lg:pb-12">
          <button
            type="button"
            disabled={!gezaehlt}
            onClick={() => setze({ gezaehlt: gezaehlt - 1 })}
            className={klassen(kachel, 'border-2 border-current disabled:cursor-default disabled:opacity-50')}
          >
            <Undo2 aria-hidden className="size-5" />
            {texte.zurueck}
          </button>
          <button
            type="button"
            disabled={!gezaehlt}
            onClick={() => setze({ gezaehlt: 0 })}
            className={klassen(kachel, 'border-2 border-current disabled:cursor-default disabled:opacity-50')}
          >
            <RotateCcw aria-hidden className="size-5" />
            {texte.neu}
          </button>
          <button
            type="button"
            aria-pressed={ton}
            onClick={() => setze({ ton: !ton })}
            className={klassen(kachel, 'border-2 border-current', ton && (b.dunkel ? 'bg-weiss text-tinte' : 'bg-tinte text-weiss'))}
          >
            {ton ? <Volume2 aria-hidden className="size-5" /> : <VolumeX aria-hidden className="size-5" />}
            {texte.ton}
          </button>
        </div>
        <div className="flex flex-col gap-10 pt-10 pb-12 lg:col-start-1 lg:row-start-2 lg:pt-8">
          {einleitung}
          <Einstellungen texte={texte} ziel={ziel} farbe={farbe} waehle={waehle} />
        </div>
      </div>
    </section>
  );
}

function Einstellungen({ texte, ziel, farbe, waehle }: { texte: TesbihTexte; ziel: Ziel; farbe: Farbe; waehle: (z: Ziel) => void }) {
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
              onClick={() => ziel !== z && waehle(z)}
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
                'size-14 druck cursor-pointer rounded-full border-4 outline-current',
                PROBE[f],
                farbe === f ? 'border-current ring-4 ring-current/30' : 'border-weiss/70',
              )}
            />
          ))}
        </div>
      </div>
    </>
  );
}
