'use client';

import { Eye, EyeOff, Pin, TimerReset } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useEffectEvent, useId, useRef, useState, useSyncExternalStore } from 'react';
import { wenigBewegung } from '@/components/verwaltung/bewegung/useWandern';
import { LadeStern } from '@/components/website/ornament/LadeStern';
import { cn } from '@/lib/utils';

/**
 * Kafes – das Holzgitter vor dem Fenster (Maschrabiyya): Davor steht eine vertrauliche Angabe, zu sehen ist nur das Gitter.
 *
 * - Der Wert ist nicht im Dokument, solange er nicht geholt ist. `hole` fragt den Server bei jedem Öffnen neu (Recht und
 *   Protokoll liegen dort); beim Schließen wird der Wert weggeworfen.
 * - Geöffnet wird nur mit dem Knopf, nie durch Überfahren. Escape schließt, ebenso das Verlassen der Seite.
 * - Nach 30 Sekunden geht das Gitter von selbst zu (geteilter Bildschirm, Blick über die Schulter). WCAG 2.2.1: 20 Sekunden
 *   vorher kommt die Ansage; „Länger zeigen“ und „Offen halten“ stehen vom ersten Augenblick an da.
 *
 * Zeichnung und Bewegung: `gestaltung/verwaltung.css`.
 */
const OFFEN_S = 30;
const ANSAGE_S = 20;
/** Länge der Flügelbewegung (wie `.kafes-fluegel` in verwaltung.css) */
const GANG_MS = 260;

type Stand = 'zu' | 'holt' | 'offen' | 'schliesst';

const nebenknopf =
  'inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-pill px-3 text-16 font-bold text-gruen-700 hover:bg-gruen-100 hover:text-gruen-800 aria-pressed:bg-gruen-100 aria-pressed:text-gruen-800';

export function Kafes({
  name,
  anzeigen,
  anzeigenLabel,
  hinweis,
  fehlertext,
  hole,
  className,
}: {
  /** Wie die Angabe heißt („IBAN“): für Ansagen und den Knopf „… verbergen“ */
  name: string;
  anzeigen: string;
  anzeigenLabel: string;
  /** Steht unter dem geschlossenen Gitter */
  hinweis: string;
  fehlertext: string;
  /** Holt den Wert; null = nicht zu haben */
  hole: () => Promise<string | null>;
  className?: string;
}) {
  const t = useTranslations('verwaltung.schuelertabelle.kafes');
  const fensterId = useId();
  const [stand, setStand] = useState<Stand>('zu');
  const [wert, setWert] = useState<string | null>(null);
  /** Zeitpunkt, zu dem das Gitter zugeht; null = keine Uhr (zu oder offen gehalten) */
  const [frist, setFrist] = useState<number | null>(null);
  const [rest, setRest] = useState(OFFEN_S);
  const [ansage, setAnsage] = useState('');
  const [fehler, setFehler] = useState(false);
  const huelle = useRef<HTMLDivElement>(null);
  const knopf = useRef<HTMLButtonElement>(null);
  /** Zählt die Öffnungen: Eine Antwort, auf die niemand mehr wartet, wird verworfen */
  const lauf = useRef(0);
  const gang = useRef<ReturnType<typeof setTimeout>>(undefined);

  const offen = stand === 'offen';

  function stelleUhr() {
    setRest(OFFEN_S);
    setFrist(Date.now() + OFFEN_S * 1000);
    setAnsage('');
  }

  async function oeffne() {
    const meiner = ++lauf.current;
    clearTimeout(gang.current);
    setWert(null);
    setFehler(false);
    setAnsage('');
    setStand('holt');
    let neu: string | null = null;
    try {
      neu = await hole();
    } catch {
      neu = null;
    }
    if (meiner !== lauf.current) return;
    if (neu === null) {
      setFehler(true);
      setStand('zu');
      return;
    }
    setWert(neu);
    setStand('offen');
    stelleUhr();
  }

  function schliesse(vonSelbst = false) {
    lauf.current++;
    setFrist(null);
    setAnsage(vonSelbst ? t('verdeckt', { name }) : '');
    // Die Nebenknöpfe verschwinden: Der Fokus geht vorher auf den Knopf, der bleibt
    if (huelle.current?.contains(document.activeElement)) knopf.current?.focus({ preventScroll: true });
    setStand('schliesst');
    clearTimeout(gang.current);
    gang.current = setTimeout(
      () => {
        setWert(null);
        setStand('zu');
      },
      wenigBewegung() ? 0 : GANG_MS,
    );
  }

  // Die Uhr rechnet mit dem Zeitpunkt, nicht mit Schlägen: Ein Reiter im Hintergrund schließt sofort beim Zurückkommen
  const schlag = useEffectEvent((bis: number) => {
    const s = Math.ceil((bis - Date.now()) / 1000);
    if (s <= 0) {
      schliesse(true);
      return;
    }
    setRest(s);
    if (s <= ANSAGE_S && !ansage) setAnsage(t('warnung', { name, sekunden: ANSAGE_S }));
  });
  useEffect(() => {
    if (frist === null) return;
    const weiter = () => schlag(frist);
    const uhr = setInterval(weiter, 250);
    document.addEventListener('visibilitychange', weiter);
    return () => {
      clearInterval(uhr);
      document.removeEventListener('visibilitychange', weiter);
    };
  }, [frist]);

  const taste = useEffectEvent((e: KeyboardEvent) => {
    if (e.key === 'Escape' && !e.defaultPrevented) schliesse();
  });
  const sichtbar = offen || stand === 'holt';
  useEffect(() => {
    if (!sichtbar) return;
    const hoere = (e: KeyboardEvent) => taste(e);
    document.addEventListener('keydown', hoere);
    return () => document.removeEventListener('keydown', hoere);
  }, [sichtbar]);
  // Wer die Seite verlässt, schließt das Gitter: Next hält verlassene Seiten samt Zustand im Dokument (Cache Components), und beim
  // Zurückkommen stünde der Wert sonst ohne neuen Abruf und ohne Eintrag im Protokoll wieder da
  useEffect(
    () => () => {
      lauf.current++;
      clearTimeout(gang.current);
      setWert(null);
      setStand('zu');
      setFrist(null);
      setAnsage('');
    },
    [],
  );

  return (
    <div ref={huelle} className={cn('kafes', className)} data-stand={stand}>
      <div className="kafes-rahmen">
        <button
          ref={knopf}
          type="button"
          className="kafes-knopf"
          aria-expanded={offen}
          aria-controls={fensterId}
          aria-label={offen ? t('verbergenLabel', { name }) : anzeigenLabel}
          // nicht `disabled`: Der Fokus bliebe sonst nicht auf dem Knopf
          aria-disabled={stand === 'holt' || undefined}
          onClick={() => {
            if (offen) schliesse();
            else if (stand !== 'holt') void oeffne();
          }}
        >
          {stand === 'holt' ? <LadeStern /> : offen ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
          {offen ? t('verbergen') : anzeigen}
        </button>
        <div id={fensterId} className="kafes-fenster">
          <p role="status" className="kafes-wert">
            {wert}
          </p>
          <span aria-hidden className="kafes-fluegel" />
          <span aria-hidden className="kafes-fluegel" />
        </div>
        {frist === null ? null : <span aria-hidden className="kafes-uhr" style={{ scale: `${rest / OFFEN_S} 1` }} />}
      </div>
      {fehler ? (
        <p role="alert" className="py-3 text-16 leading-tight font-bold text-fehler">
          {fehlertext}
        </p>
      ) : offen ? (
        <div className="flex flex-wrap items-center">
          <p aria-hidden className="py-3 pr-5 text-16 leading-tight text-tinte-2 tabular-nums">
            {frist === null ? t('bleibt') : t('schliesst', { sekunden: rest })}
          </p>
          <div className="-ml-3 flex">
            {frist === null ? null : (
              <button type="button" className={nebenknopf} onClick={stelleUhr}>
                <TimerReset aria-hidden className="size-5" />
                {t('laenger')}
              </button>
            )}
            <button
              type="button"
              className={nebenknopf}
              aria-pressed={frist === null}
              onClick={() => {
                if (frist === null) stelleUhr();
                else {
                  setFrist(null);
                  setAnsage('');
                }
              }}
            >
              <Pin aria-hidden className="size-5" />
              {t('halten')}
            </button>
          </div>
        </div>
      ) : (
        <p className="py-3 text-16 leading-tight text-tinte-2">{hinweis}</p>
      )}
      <p role="status" className="sr-only">
        {ansage}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* „Gitter zu“ in der Schülertabelle                                                                                   */
/* ------------------------------------------------------------------------------------------------------------------ */

const MERKER = 'igmg-schuelertabelle-gitter';
/** Wahl auf dieser Seite; gilt auch, wenn der Browser nichts speichern lässt */
let gewaehlt: boolean | null = null;
const hoerer = new Set<() => void>();

function abonniere(melde: () => void) {
  const anderswo = (e: StorageEvent) => {
    if (e.key !== MERKER) return;
    gewaehlt = null;
    melde();
  };
  hoerer.add(melde);
  window.addEventListener('storage', anderswo);
  return () => {
    hoerer.delete(melde);
    window.removeEventListener('storage', anderswo);
  };
}

function istZu(): boolean {
  if (gewaehlt !== null) return gewaehlt;
  try {
    return localStorage.getItem(MERKER) === 'zu';
  } catch {
    return false;
  }
}

/** Bis das Gerät seinen Stand kennt, ist alles verdeckt: Neu laden am Beamer lässt nichts aufblitzen */
const amServer = () => true;
/** … aber noch nicht eingeschaltet: Der Hinweis über der Tabelle verschwände sonst beim Laden wieder, und sie spränge */
const nochNicht = () => false;

function setzeGitter(zu: boolean) {
  gewaehlt = zu;
  try {
    if (zu) localStorage.setItem(MERKER, 'zu');
    else localStorage.removeItem(MERKER);
  } catch {
    // ohne Speicher gilt die Wahl bis zum nächsten Laden
  }
  for (const melde of hoerer) melde();
}

/**
 * Verdeckt die Tabelle ihre vertraulichen Spalten? Der Stand bleibt auf dem Gerät. `verdeckt` gilt für die Zellen, `an` für Knopf
 * und Hinweis; beide unterscheiden sich nur, bis das Gerät seinen Stand kennt.
 */
export function useGitter(): { verdeckt: boolean; an: boolean; setze: (zu: boolean) => void } {
  const verdeckt = useSyncExternalStore(abonniere, istZu, amServer);
  const an = useSyncExternalStore(abonniere, istZu, nochNicht);
  return { verdeckt, an, setze: setzeGitter };
}

/** Kleines Zeichen des Gitters für Knopf und Hinweis */
export function GitterZeichen({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" className={className}>
      <path d="M3 3h18v18H3z" />
      <path d="M3 12l9-9 9 9-9 9zM3 3l18 18M21 3L3 21" strokeWidth={1.5} />
    </svg>
  );
}
