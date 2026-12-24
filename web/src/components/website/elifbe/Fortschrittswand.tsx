'use client';

import { type CSSProperties, useSyncExternalStore } from 'react';
import { FORTSCHRITT_SCHLUESSEL, leseFortschritt } from '@/lib/elifbe/uebung';
import { speichereBlatt } from './blattspeicher';
import { fuelle } from './uebenTypen';

/** Geübte Buchstaben aus localStorage als eine Zeichenkette (stabil für React); Server und Hydrierung: null. */
const hoerer = new Set<() => void>();
function abonnieren(rueckruf: () => void) {
  hoerer.add(rueckruf);
  addEventListener('storage', rueckruf);
  return () => {
    hoerer.delete(rueckruf);
    removeEventListener('storage', rueckruf);
  };
}
function geuebtJetzt(): string {
  try {
    return Object.keys(leseFortschritt(localStorage.getItem(FORTSCHRITT_SCHLUESSEL)).buchstaben)
      .sort()
      .join(' ');
  } catch {
    return '';
  }
}

/** Nach jedem Eintrag in den Fortschritt aufrufen: `storage` meldet sich nur in anderen Fenstern. */
export function meldeFortschritt() {
  hoerer.forEach((h) => h());
}

/** Löscht auch das Übungsblatt: Es ist die Handschrift zu diesem Fortschritt. */
function vergessen() {
  try {
    localStorage.removeItem(FORTSCHRITT_SCHLUESSEL);
  } catch {
    // Speicher gesperrt: nichts zu löschen
  }
  meldeFortschritt();
  speichereBlatt(null);
}

export type WandZeichen = { slug: string; zeichen: string; lage?: CSSProperties };

/**
 * Fortschritt als Bild: alle 29 Buchstaben als Sternwand auf der Bühne; jeder geübte wird ein voller goldener Stern, das
 * letzte Feld zählt mit. Die Wand ist Schmuck zum Satz darunter, der die Zahl nennt. Alles bleibt im Browser.
 */
export function Fortschrittswand({ buchstaben, texte }: { buchstaben: WandZeichen[]; texte: { geuebt: string; vergessen: string } }) {
  const stand = useSyncExternalStore(abonnieren, geuebtJetzt, () => null);
  const geuebt = new Set(stand ? stand.split(' ') : []);
  const anzahl = buchstaben.filter((b) => geuebt.has(b.slug)).length;
  const feld = 'grid aspect-square place-items-center sternform transition-colors duration-(--dauer-geste)';
  return (
    <div className="flex flex-col gap-3">
      <div aria-hidden dir="rtl" className="grid grid-cols-10">
        {buchstaben.map((b) => (
          <span key={b.slug} className={`@container ${feld} ${geuebt.has(b.slug) ? 'bg-gold text-tinte' : 'bg-gruen-950/35 text-weiss'}`}>
            <span lang="ar" dir="rtl" className="block text-[length:50cqw] leading-none" style={b.lage}>
              {b.zeichen}
            </span>
          </span>
        ))}
        <span className={`@container ${feld} bg-papier text-tinte`}>
          <span className="zeit text-[length:42cqw] leading-none">{anzahl}</span>
        </span>
      </div>
      <div className="flex min-h-12 flex-wrap items-center gap-x-4 text-16 md:text-18">
        {stand !== null ? (
          <>
            <span>{fuelle(texte.geuebt, { anzahl })}</span>
            {anzahl > 0 ? (
              <button
                type="button"
                onClick={vergessen}
                className="min-h-12 font-bold text-weiss underline decoration-gold decoration-2 underline-offset-6 outline-weiss"
              >
                {texte.vergessen}
              </button>
            ) : null}
          </>
        ) : null}
      </div>
    </div>
  );
}
