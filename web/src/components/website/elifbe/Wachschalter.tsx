'use client';

import '@/app/gestaltung/schloss.css';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { halteWach, kannWachHalten } from '@/lib/pult/wach';

/** Danach liegt das Gerät wohl nur noch da */
const RUHE_MS = 30 * 60_000;
const nie = () => () => undefined;

/**
 * „Bildschirm bleibt an“ in den Lesereihen: Beim lauten Lesen tippt niemand, und mitten in Reihe 7 soll das Telefon nicht dunkel werden.
 * Der Schalter zeigt, was der Browser wirklich zugesagt hat; kann das Gerät es nicht, steht er nicht da.
 */
export function Wachschalter({ text }: { text: string }) {
  const kann = useSyncExternalStore<boolean | null>(nie, kannWachHalten, () => null);
  const [an, setAn] = useState(false);
  const wach = useRef<{ lasseLos: () => void; uhr: number } | null>(null);

  const aus = () => {
    window.clearTimeout(wach.current?.uhr);
    wach.current?.lasseLos();
    wach.current = null;
    setAn(false);
  };
  useEffect(
    () => () => {
      window.clearTimeout(wach.current?.uhr);
      wach.current?.lasseLos();
    },
    [],
  );

  if (kann === false) return null;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={an}
      onClick={() => {
        if (wach.current) aus();
        else wach.current = { ...halteWach(setAn), uhr: window.setTimeout(aus, RUHE_MS) };
      }}
      // Bis der Browser geantwortet hat, hält der Schalter seinen Platz frei
      className={`wach-schalter ${kann ? '' : 'invisible'}`}
    >
      <i aria-hidden />
      {text}
    </button>
  );
}
