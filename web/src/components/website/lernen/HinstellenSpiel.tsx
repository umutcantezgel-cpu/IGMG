'use client';

import '@/app/gestaltung/hinstellen.css';
import { type MouseEvent, type PointerEvent, useRef, useState } from 'react';
import { HinstellenSzene, stuecke } from './HinstellenSzene';
import { DINGE, type Ding, type HinstellenDaten, PLAETZE, SAETZE, type Stand, TISCH, type Zielsprache } from './hinstellenTypen';

/** Was jeder Satz sagt: Ortswort, das Ding, um das es geht, und wo es dafür stehen muss */
const REGELN: Record<(typeof SAETZE)[number], [wort: string, ding: Ding, stimmt: (s: Record<Ding, number>) => boolean][]> = {
  eins: [
    ['a', 'laterne', (s) => s.laterne === 1],
    ['b', 'uhr', (s) => s.uhr === 0],
  ],
  zwei: [['a', 'tee', (s) => s.tee === 1]],
  drei: [
    ['a', 'tee', (s) => s.tee === 0],
    ['b', 'uhr', (s) => s.uhr === s.laterne + 1],
  ],
};

/** Ab hier ist es Ziehen und kein Antippen mehr (px) */
const ZUG = 8;

/**
 * „Stell es hin“ (Welle 19, F11): einen Satz verstehen, indem man ihn tut. Ding antippen, Platz antippen (oder umgekehrt, oder ziehen);
 * stehen alle drei, zeigt die Lampe, ob es stimmt. Stimmt etwas nicht, wackelt das Ding und sein Ortswort im Satz ist unterstrichen.
 * Keine Uhr, keine Punkte, nichts wird gespeichert. Mit der Tastatur springt der Fokus vom Ding zum freien Platz und zurück.
 */
export function HinstellenSpiel({ daten }: { daten: HinstellenDaten }) {
  const { texte: t, woerter, sprache } = daten;
  const [ziel, setZiel] = useState<Zielsprache>(daten.zuerst);
  const [runde, setRunde] = useState(0);
  const [stand, setStand] = useState<Stand>(TISCH);
  const [hand, setHand] = useState<Ding | null>(null);
  const [platz, setPlatz] = useState<number | null>(null);
  const [zuletzt, setZuletzt] = useState<Ding | null>(null);
  const feld = useRef<HTMLDivElement>(null);
  const satz = useRef<HTMLParagraphElement>(null);
  const zug = useRef<{ x: number; y: number; aktiv: boolean; gezogen: boolean }>({ x: 0, y: 0, aktiv: false, gezogen: false });

  const nr = SAETZE[runde]!;
  const voll = DINGE.every((d) => stand[d] !== null);
  const regel = voll ? REGELN[nr].find(([, , stimmt]) => !stimmt(stand as Record<Ding, number>)) : undefined;
  const falsch = regel ? { wort: regel[0], ding: regel[1] } : null;
  const fertig = voll && !regel;
  const name = (d: Ding) => woerter[sprache]!.dinge[d];
  const stelle = (i: number) => t.plaetze[PLAETZE[i]!];

  const fokus = (welches: string) => feld.current?.querySelector<HTMLElement>(welches)?.focus({ preventScroll: true });
  /** Stellt ein Ding hin; steht dort schon eines, tauschen die beiden */
  function stelleHin(ding: Ding, wohin: number | null) {
    const dort = wohin === null ? undefined : DINGE.find((d) => d !== ding && stand[d] === wohin);
    const neu = { ...stand, [ding]: wohin, ...(dort ? { [dort]: stand[ding] } : {}) };
    setStand(neu);
    setHand(null);
    setPlatz(null);
    setZuletzt(wohin === null ? null : ding);
    return neu;
  }
  function neuerSatz(naechste: number) {
    setStand(TISCH);
    setHand(null);
    setPlatz(null);
    setZuletzt(null);
    setRunde(naechste);
    satz.current?.focus({ preventScroll: true });
  }

  // `detail` ist 0, wenn Tastatur oder Vorlesegerät den Knopf auslösen: Dann geht der Fokus mit
  function amDing(ding: Ding, e: MouseEvent) {
    if (zug.current.gezogen) return;
    if (hand === ding) return setHand(null);
    if (platz !== null) return void stelleHin(ding, platz);
    if (hand && stand[ding] !== null) return void stelleHin(hand, stand[ding]);
    setHand(ding);
    if (e.detail === 0) fokus('.hinstellen-platz:not([data-belegt])');
  }
  function amPlatz(wohin: number, e: MouseEvent) {
    const dort = DINGE.find((d) => stand[d] === wohin);
    if (!hand) {
      if (dort) setHand(dort);
      else setPlatz(platz === wohin ? null : wohin);
      return;
    }
    const neu = stelleHin(hand, wohin);
    const wartet = DINGE.find((d) => neu[d] === null);
    if (e.detail === 0 && wartet) fokus(`[data-ding='${wartet}']`);
  }

  const zieh = {
    onPointerDown(e: PointerEvent<HTMLButtonElement>) {
      zug.current = { x: e.clientX, y: e.clientY, aktiv: e.button === 0, gezogen: false };
    },
    onPointerMove(e: PointerEvent<HTMLButtonElement>) {
      const z = zug.current;
      if (!z.aktiv || !e.buttons) return;
      const [x, y] = [e.clientX - z.x, e.clientY - z.y];
      if (!z.gezogen) {
        if (Math.hypot(x, y) < ZUG) return;
        z.gezogen = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        e.currentTarget.dataset.zug = '';
        setPlatz(null);
        setHand(e.currentTarget.dataset.ding as Ding);
      }
      e.currentTarget.style.setProperty('--zx', `${x}px`);
      e.currentTarget.style.setProperty('--zy', `${y}px`);
    },
    onPointerUp(e: PointerEvent<HTMLButtonElement>) {
      const z = zug.current;
      z.aktiv = false;
      if (!z.gezogen) return;
      const ding = e.currentTarget.dataset.ding as Ding;
      const bild = e.currentTarget.getBoundingClientRect();
      const bord = feld.current!.getBoundingClientRect();
      const spalte = Math.floor(((bild.left + bild.width / 2 - bord.left) / bord.width) * 3);
      const oben = bild.top + bild.height / 2 < bord.top + bord.height / 2;
      lasseLos(e.currentTarget);
      // Der Klick, der auf das Ziehen folgt, zählt nicht als Antippen
      setTimeout(() => (z.gezogen = false), 60);
      stelleHin(ding, oben ? Math.max(0, Math.min(2, spalte)) : null);
    },
    onPointerCancel(e: PointerEvent<HTMLButtonElement>) {
      zug.current.aktiv = false;
      if (!zug.current.gezogen) return;
      zug.current.gezogen = false;
      lasseLos(e.currentTarget);
      setHand(null);
    },
  };

  const wort = falsch && stuecke(woerter[ziel]!.saetze[nr]).find((s) => s.wort === falsch.wort)?.text;
  const meldung = hand
    ? t.genommen.replace('{ding}', name(hand))
    : platz !== null
      ? t.platzZuerst.replace('{platz}', stelle(platz))
      : fertig
        ? t.richtig
        : falsch
          ? t.falsch
          : zuletzt
            ? t.belegt.replace('{platz}', stelle(stand[zuletzt]!)).replace('{ding}', name(zuletzt))
            : t.anleitung;
  const letzter = runde === SAETZE.length - 1;

  return (
    <HinstellenSzene
      daten={daten}
      ziel={ziel}
      satz={nr}
      nummer={t.satz.replace('{nr}', String(runde + 1)).replace('{alle}', String(SAETZE.length))}
      stand={stand}
      hand={hand}
      platz={platz}
      falsch={falsch}
      fertig={fertig}
      wege={
        fertig ? (
          <p className="hinstellen-wege tritt-auf">
            <button type="button" onClick={() => neuerSatz(letzter ? 0 : runde + 1)} data-leise={letzter || undefined}>
              {letzter ? t.nochmal : t.weiter}
            </button>
            <a href={daten.app} data-leise={!letzter || undefined}>
              {t.app}
            </a>
          </p>
        ) : null
      }
      griffe={{ feld, satz, sprache: setZiel, ding: amDing, platz: amPlatz, zieh }}
    >
      <p role="status" className="hinstellen-meldung">
        {meldung}
        {falsch && !hand && platz === null ? (
          <>
            {' '}
            <b lang={ziel}>{wort}</b>
          </>
        ) : null}
      </p>
    </HinstellenSzene>
  );
}

/** Nach dem Ziehen gleitet das Ding von der Hand an seinen Platz */
function lasseLos(e: HTMLElement) {
  delete e.dataset.zug;
  e.style.removeProperty('--zx');
  e.style.removeProperty('--zy');
}
