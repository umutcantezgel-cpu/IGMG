import '@/app/gestaltung/kandil.css';
import type { CSSProperties, ReactNode } from 'react';
import { klassen } from '@/lib/klassen';
import { stern } from '@/lib/ornament/stern';
import { kranzloch, lampe, type Lochung, OBEN, strahl } from './kandilform';

/** Messing im Licht von links: dunkler Rand, Glanz, tiefer Ton, schmale helle Kante */
const DUNKEL = 'color-mix(in oklab, var(--color-gold-tief) 62%, var(--color-gruen-950))';
const MITTEL = 'color-mix(in oklab, var(--color-gold) 34%, var(--color-gold-tief))';
const HELL = 'color-mix(in oklab, var(--color-gold) 78%, var(--color-gold-tief))';
const Messing = ({ id }: { id: string }) => (
  <linearGradient id={id}>
    <stop offset="0" style={{ stopColor: DUNKEL }} />
    <stop offset=".25" style={{ stopColor: HELL }} />
    <stop offset=".42" style={{ stopColor: MITTEL }} />
    <stop offset=".72" style={{ stopColor: 'var(--color-gold-tief)' }} />
    <stop offset=".94" style={{ stopColor: DUNKEL }} />
    <stop offset="1" style={{ stopColor: MITTEL }} />
  </linearGradient>
);
/** Blick in die Flamme: in der Mitte fast weiß, zum Rand hin Gold */
const Glut = ({ id, y, r }: { id: string; y: number; r: number }) => (
  <radialGradient id={id} gradientUnits="userSpaceOnUse" cx="0" cy={y} r={r}>
    <stop offset="0" style={{ stopColor: 'var(--color-weiss)' }} />
    <stop offset=".55" style={{ stopColor: 'var(--color-lampe)' }} />
    <stop offset="1" style={{ stopColor: 'var(--color-gold)' }} />
  </radialGradient>
);

/** Muster an der Wand: ein Strahl und seine Drehungen, nach außen vergehend */
function Scheibe({ lochung, id }: { lochung: Lochung; id: string }) {
  const s = strahl(lochung);
  return (
    <svg viewBox="-200 -200 400 400" className="kandil-scheibe">
      <defs>
        <radialGradient id={`${id}-w`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="200">
          <stop offset=".3" style={{ stopColor: 'var(--color-lampe)', stopOpacity: 0.85 }} />
          <stop offset=".6" style={{ stopColor: 'var(--color-gold)', stopOpacity: 0.42 }} />
          <stop offset="1" style={{ stopColor: 'var(--color-gold)', stopOpacity: 0 }} />
        </radialGradient>
        <path id={`${id}-s`} d={s.pfad} />
      </defs>
      <g fill={`url(#${id}-w)`}>
        {Array.from({ length: s.anzahl }, (_, i) => (
          <use key={i} href={`#${id}-s`} transform={i ? `rotate(${((360 * i) / s.anzahl).toFixed(1)})` : undefined} />
        ))}
      </g>
    </svg>
  );
}

const RAHMEN = '-72 0 144 262';

/**
 * Kandil (Welle 17, ADR 0055): eine Lampe aus gelochtem Messing an einem Faden, je besonderem Tag eine eigene Lochung. Vorbild sind
 * die durchbrochenen Moscheelampen, deren Licht als Muster auf der Wand liegt. Rein dekorativ; Datum und Name stehen daneben als
 * Text. `klein`: im Register, ohne Muster an der Wand. Wie hell sie brennt, steht in `kandil.css` (`data-naechste`, Zeiger, Wischen).
 */
export function Kandil({
  kennung,
  lochung,
  klein = false,
  className,
}: {
  kennung: string;
  lochung: Lochung;
  klein?: boolean;
  className?: string;
}) {
  const id = `kandil-${kennung}`;
  const l = lampe(lochung, !klein);
  const fuss = l.unten - 206;
  return (
    <span aria-hidden className={klassen('kandil', klein && 'kandil-klein', className)}>
      {klein ? null : (
        <span className="kandil-licht kandil-wand">
          <span className="kandil-hell">
            <Scheibe lochung={lochung} id={id} />
          </span>
        </span>
      )}
      <span className="kandil-haengt">
        <svg viewBox={RAHMEN}>
          <defs>
            <Messing id={`${id}-m`} />
          </defs>
          <circle cy="7" r="5" fill="none" strokeWidth="2.5" className="stroke-gold" />
          <path d="M-7 14H7V20C10 30 25 31 31 40H-31C-25 31-10 30-7 20Z" fill={`url(#${id}-m)`} />
          <path d={`M-34 40H34V${OBEN + 1}H-34Z`} className="fill-gold" />
          <path d={l.koerper} fill={`url(#${id}-m)`} strokeWidth="1.5" className="stroke-gold" />
          <path d={l.ringe} fill="none" strokeWidth="1.5" className="stroke-gold" />
          {/* Blechkante: jedes Loch hat unten rechts einen hellen Rand */}
          <path d={l.loecher + l.punkte} transform="translate(.7 .9)" className="fill-gold" />
          <path d={l.loecher + l.punkte} className="kandil-dunkel" />
          <g transform={fuss ? `translate(0 ${fuss})` : undefined}>
            <path d="M-29 204H29V211H-29Z" className="fill-gold" />
            <path d="M-25 211H25C20 222 8 222 6 233H-6C-8 222-20 222-25 211Z" fill={`url(#${id}-m)`} />
            <circle cy="237" r="4" className="fill-gold" />
            <path d={stern(8, 8.5, 6.2)} transform="translate(0 249)" className="fill-koralle" />
          </g>
        </svg>
        <span className="kandil-licht">
          <span className="kandil-hell">
            <svg viewBox={RAHMEN}>
              <defs>
                <Glut id={`${id}-g`} y={l.mitte} r={78} />
                <radialGradient id={`${id}-k`} gradientUnits="userSpaceOnUse" cx="0" cy={l.mitte} r="70">
                  <stop offset="0" style={{ stopColor: 'var(--color-lampe)', stopOpacity: 0.55 }} />
                  <stop offset="1" style={{ stopColor: 'var(--color-gold)', stopOpacity: 0 }} />
                </radialGradient>
              </defs>
              <path d={l.koerper} fill={`url(#${id}-k)`} />
              <path d={l.loecher + l.punkte} fill={`url(#${id}-g)`} strokeWidth="2.5" className="stroke-lampe/35" />
            </svg>
          </span>
        </span>
      </span>
    </span>
  );
}

/** Löcher im Kranz: eines je Tag des letzten Monats vor dem besonderen Tag */
const KRANZ = 30;
const STUFEN = 6;

/**
 * Große Lampe für den nächsten besonderen Tag: in der Mitte eine dunkle Platte mit der Zahl als Text, darum ein Kranz aus 30 Löchern.
 * Davon brennen so viele, wie von den letzten 30 Tagen vergangen sind; das oberste, größte ist der Tag selbst.
 */
export function Kandilkranz({ tage, children }: { tage: number; children: ReactNode }) {
  const brennt = Math.min(KRANZ, Math.max(0, KRANZ - tage));
  // Nummer 1 … 30, die 30 steht oben
  const loch = (nr: number) => kranzloch(nr, KRANZ, 107, nr === KRANZ ? 13 : 8.6, nr === KRANZ ? 12 : 8);
  const alle = Array.from({ length: KRANZ }, (_, i) => loch(i + 1)).join('');
  const rand = Array.from({ length: 60 }, (_, i) => kranzloch(i + 0.5, 60, 126, 2.8, 4)).join('');
  const lochung: Lochung = { zacken: 8, rund: 16, umriss: 'kugel' };
  return (
    <div className="kandil kandil-gross">
      <span aria-hidden className="kandil-licht kandil-wand">
        <Scheibe lochung={lochung} id="kandil-kranz" />
      </span>
      <div className="kandil-haengt">
        <svg aria-hidden viewBox="-140 -196 280 372">
          <defs>
            <Messing id="kandil-kranz-m" />
          </defs>
          <circle cy="-186" r="7" fill="none" strokeWidth="3.5" className="stroke-gold" />
          <path d="M-10-177H10V-168C14-150 34-150 44-134H-44C-34-150-14-150-10-168Z" fill="url(#kandil-kranz-m)" />
          <path d="M-50-134H50V-124H-50Z" className="fill-gold" />
          <circle r="134" fill="url(#kandil-kranz-m)" strokeWidth="2.5" className="stroke-gold" />
          <circle r="119" fill="none" strokeWidth="1.5" className="stroke-gold" />
          <path d={rand + alle} transform="translate(1 1.3)" className="fill-gold" />
          <path d={rand + alle} className="kandil-dunkel" />
          <circle r="93" strokeWidth="3" className="fill-gruen-950 stroke-gold" />
          <circle r="87" fill="none" strokeWidth="1" className="stroke-gold/60" />
          <path d="M-34 128H34V138H-34Z" className="fill-gold" />
          <path d="M-29 138H29C22 152 10 150 7 160H-7C-10 150-22 152-29 138Z" fill="url(#kandil-kranz-m)" />
          <path d={stern(8, 9, 6.6)} transform="translate(0 167)" className="fill-koralle" />
        </svg>
        {/* Entzündet in sechs Schritten zu je fünf Tagen */}
        {Array.from({ length: STUFEN }, (_, k) => {
          const nrn = Array.from({ length: 5 }, (_, i) => k * 5 + i + 1).filter((nr) => nr <= brennt);
          return nrn.length ? (
            <svg key={k} aria-hidden viewBox="-140 -196 280 372" className="kandil-stufe" style={{ '--nr': k } as CSSProperties}>
              <path d={nrn.map(loch).join('')} strokeWidth="5" strokeLinejoin="round" className="fill-lampe stroke-gold/45" />
              <path d={nrn.map(loch).join('')} className="fill-lampe" />
            </svg>
          ) : null;
        })}
        <div className="kandil-platte">{children}</div>
      </div>
    </div>
  );
}
