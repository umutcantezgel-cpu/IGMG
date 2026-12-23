'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { klassen } from '@/lib/klassen';

/** Texte der Einbettung (vom Server, K-12). `link`: reiner Link zum Anbieter, z. B. „Auf YouTube ansehen“. */
export type NachKlickTexte = { laden: string; hinweis: string; iframeTitel: string; link?: string };

/**
 * Einbettung erst nach Klick (K-14): Vor dem Klick nur der Platzhalter vom Server, der Ladeknopf und der Hinweis auf die
 * Datenübertragung – keine Anfrage an den Anbieter, kein Vorschaubild (auch nicht von ytimg). Nach dem Klick die
 * Einbettung, blendet ein (B-04). Die Fläche hat feste Maße (Video: Seitenverhältnis 16:9), damit nichts springt (CLS).
 * Die Adressen berechnet der Server (`youtubeEinbettung`, `osmEinbettung`); Hosts nur aus `frame-src` der CSP.
 */
export function NachKlick({
  einbettung,
  texte,
  platzhalter,
  verhaeltnis,
  referrerPolicy,
  allow,
  vollbild = false,
  linkZiel,
  kontext,
  flaeche = 'bg-gruen-950',
}: {
  einbettung: string;
  texte: NachKlickTexte;
  /** Inhalt der Fläche vor dem Klick (Server-Element, z. B. Titel und Symbol). */
  platzhalter: ReactNode;
  verhaeltnis: 'video' | 'karte';
  referrerPolicy: 'no-referrer' | 'strict-origin-when-cross-origin';
  allow?: string;
  vollbild?: boolean;
  /** Adresse für `texte.link` (z. B. `youtubeLink(id)`); ohne beide kein Link. */
  linkZiel?: string;
  /** Kontext für Knopf und Link, wenn mehrere Einbettungen auf einer Seite stehen (z. B. der Videotitel, MUSTER §4). */
  kontext?: string;
  /** Glasur der Fläche (Klasse); darauf muss Weiß lesbar sein. */
  flaeche?: string;
}) {
  const mitKontext = (sichtbar: string) => (kontext ? `${sichtbar}: ${kontext}` : undefined);
  const [geladen, setGeladen] = useState(false);
  const feld = useRef<HTMLDivElement>(null);

  // Der Knopf verschwindet beim Laden; der Fokus wandert deshalb in die Fläche, damit er nicht verloren geht (K-11).
  useEffect(() => {
    if (geladen) feld.current?.focus();
  }, [geladen]);

  return (
    <div className={klassen('flex flex-col gap-3', verhaeltnis === 'karte' && 'flex-1')}>
      <div
        ref={feld}
        tabIndex={-1}
        className={klassen(
          'relative isolate flex items-center justify-center overflow-hidden text-weiss',
          flaeche,
          verhaeltnis === 'video' ? 'aspect-video md:max-xl:min-h-72' : 'min-h-85 flex-1',
        )}
      >
        {geladen ? (
          <iframe
            src={einbettung}
            title={texte.iframeTitel}
            referrerPolicy={referrerPolicy}
            allow={allow}
            allowFullScreen={vollbild}
            className="blendet-ein absolute inset-0 size-full border-0"
            style={{ '--dauer': 'var(--dauer-wechsel)' } as CSSProperties}
          />
        ) : (
          <div className="flex flex-col items-center gap-5 p-6 text-center text-20">
            {platzhalter}
            <button
              type="button"
              onClick={() => setGeladen(true)}
              aria-label={mitKontext(texte.laden)}
              className="inline-flex min-h-14 druck items-center justify-center rounded-pill bg-weiss px-8 text-20 font-bold text-tinte outline-weiss transition duration-(--dauer-rueckmeldung) hover:bg-gruen-100"
            >
              {texte.laden}
            </button>
          </div>
        )}
      </div>
      <p className="text-16 text-tinte-2">{texte.hinweis}</p>
      {texte.link && linkZiel ? (
        <a
          href={linkZiel}
          rel="noopener noreferrer"
          aria-label={mitKontext(texte.link)}
          className="inline-flex min-h-12 items-center self-start text-18 font-bold text-tinte underline decoration-2 underline-offset-6 hover:text-gruen-700"
        >
          {texte.link}
        </a>
      ) : null}
    </div>
  );
}
