'use client';

import { useLayoutEffect, useRef } from 'react';

/** Kleiner als so hoch (in em) zählt kein Zeichen: Hā und Hamza bleiben neben Lām erkennbar kleiner */
const NIEDRIG = 0.5;

/** Tinte eines Texts in em: Höhe, Breite, Versatz ihrer Mitte von der Mitte der Zeile und die Schriftlinie darin */
function tinte(text: string, familie: string) {
  // jedes Mal ein neues Blatt: Ein altes merkt sich die Ersatzschrift, wenn Amiri erst danach kommt
  const blatt = document.createElement('canvas').getContext('2d');
  if (!blatt) return null;
  blatt.font = `100px ${familie}`;
  blatt.direction = 'rtl';
  blatt.textAlign = 'center';
  const m = blatt.measureText(text);
  const [oben, unten] = [m.actualBoundingBoxAscent / 100, m.actualBoundingBoxDescent / 100];
  const [links, rechts] = [m.actualBoundingBoxLeft / 100, m.actualBoundingBoxRight / 100];
  if (!(oben + unten > 0)) return null;
  const linie = (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 200;
  return {
    '--hoch': Math.max(NIEDRIG, oben + unten),
    '--breit': links + rechts,
    '--x': (links - rechts) / 2,
    '--y': (oben - unten) / 2 - linie,
    '--linie': linie,
  };
}

/**
 * Ein arabisches Zeichen, das seinen Platz füllt (Welle 23, B2): Größe und Lage richten sich nach seiner Tinte, nicht nach der
 * Zeile. Yā reicht tief, Alif ragt hoch, Silben tragen Zeichen darüber – alle stehen in der Mitte, keines wird abgeschnitten.
 * Gemessen wird im Browser, damit auch verbundene Formen und Silben stimmen; der Platz bekommt sein Maß von außen
 * (`schriftzeichen` in aufgabe.css). `linie` zieht die goldene Schreiblinie links und rechts vom Zeichen.
 */
export function Schriftzeichen({ text, bild, linie = false }: { text: string; /** Name als Bild */ bild?: string; linie?: boolean }) {
  const zeichen = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = zeichen.current;
    if (!el || !document.fonts) return;
    let da = true;
    const familie = getComputedStyle(el).fontFamily;
    const messe = () => {
      if (!da) return;
      for (const [k, v] of Object.entries(tinte(text, familie) ?? {})) el.style.setProperty(k, v.toFixed(3));
    };
    messe();
    // Kommt die Schrift erst noch, wird mit ihr noch einmal gemessen
    document.fonts.load(`100px ${familie}`, text).then(messe, () => undefined);
    void document.fonts.ready.then(messe);
    return () => {
      da = false;
    };
  }, [text]);
  return (
    <span className={`schriftzeichen ${linie ? 'schriftzeichen-linie' : ''}`}>
      <span ref={zeichen} role={bild ? 'img' : undefined} aria-label={bild} lang="ar" dir="rtl" className="font-arabic">
        {text}
      </span>
    </span>
  );
}
