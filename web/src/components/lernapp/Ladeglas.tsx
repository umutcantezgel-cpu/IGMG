'use client';

import { type CSSProperties, type ReactNode, useEffect, useState } from 'react';

/** Grüne Bänder, wie sie sich um das Glas winden: am Rand steil, vorn flach. Zeichenfläche 90 × 144, alle 24 kehrt eines wieder. */
const BAENDER = Array.from({ length: 10 }, (_, i) => {
  const y = i * 24;
  return `M0 ${y}C0 ${y - 22} 28 ${y - 26} 45 ${y - 34}S90 ${y - 46} 90 ${y - 68}V${y - 56}C90 ${y - 34} 62 ${y - 30} 45 ${y - 22}S0 ${y - 10} 0 ${y + 12}Z`;
}).join('');

const Streifen = () => (
  <svg viewBox="0 0 90 144" preserveAspectRatio="none" className="ladeglas-streifen">
    <path d={BAENDER} />
  </svg>
);

/**
 * Streifenglas beim Laden (Welle 19, F14): Der Stand steigt mit den echten Bytes, die Streifen laufen nur, solange etwas ankommt.
 * Kommt `geduld` ms lang nichts dazu, stehen sie still, und `stockt` sagt es. Voll läuft einmal ein Glanz darüber. Das Bild ist ein
 * `progressbar` mit Wert und Text; alles Wichtige steht daneben als Text (`children`).
 */
export function Ladeglas({
  anteil,
  beschriftung,
  wertText,
  stockt,
  geduld = 6000,
  children,
}: {
  /** 0 … 1 nach Bytes */
  anteil: number;
  beschriftung: string;
  wertText?: string;
  stockt: string;
  geduld?: number;
  children: ReactNode;
}) {
  const a = Math.max(0, Math.min(1, Number.isFinite(anteil) ? anteil : 0));
  // Der Rest unter 1 % sind geschätzte Größen; danach wird nur noch eingerichtet
  const voll = a >= 0.99;
  const [stehtBei, setStehtBei] = useState<number | null>(null);
  useEffect(() => {
    if (voll) return;
    const uhr = setTimeout(() => setStehtBei(a), geduld);
    return () => clearTimeout(uhr);
  }, [a, voll, geduld]);
  const still = !voll && stehtBei === a;
  return (
    <div className="ladeglas" data-still={still || undefined} data-voll={voll || undefined}>
      <div
        role="progressbar"
        aria-label={beschriftung}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(a * 100)}
        aria-valuetext={wertText}
        className="ladeglas-gefaess"
        style={{ '--stand': voll ? 1 : a } as CSSProperties}
      >
        <div className="ladeglas-innen">
          <Streifen />
          <div className="ladeglas-stand">
            <div className="ladeglas-gegen">
              <Streifen />
            </div>
          </div>
          <span className="ladeglas-glanz" />
        </div>
      </div>
      <div className="ladeglas-text">
        {children}
        <p aria-live="polite" className="ladeglas-stockt">
          {still ? stockt : ''}
        </p>
      </div>
    </div>
  );
}
