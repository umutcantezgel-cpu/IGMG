'use client';

import { AudioLines, Play, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

/** Merker im sessionStorage: In diesem Tab wurde der Assistent geschlossen (kein Cookie, K-01). */
export const ASSISTENT_GESCHLOSSEN = 'igmg-assistent-geschlossen';
/** Kurze Pause nach dem Laden: Erst steht die Seite, dann meldet sich der Assistent. */
const ERSCHEINT_NACH_MS = 900;

export type AssistentTexte = {
  kicker: string;
  titel: string;
  text: string;
  waehlen: string;
  ton: string;
  schliessen: string;
  /** Je Sprache der Vorstellung: Name in der Sprache selbst, Dauer in der Sprache der Seite, Ziel mit Direktstart. */
  sprachen: { sprache: 'de' | 'tr'; name: string; dauer: string; ziel: string }[];
};

/**
 * Assistent der Startseite (ADR 0053, Nachtrag Assistent): bietet an, die Website vorzustellen, und übergibt mit einem
 * Klick an die Selbstpräsentation (`/praesentation?start=de|tr`, Direktstart). Nur in der Vorführung (Testzugang,
 * ADR 0052) – die Startseite rendert ihn sonst nicht. Erscheint nicht im Rahmen der Präsentation selbst, nicht über dem
 * Konzept-Hinweis und nicht mehr, nachdem man ihn in diesem Tab geschlossen hat. Kein Dialog: Er nimmt keinen Fokus
 * und sperrt nichts; die Seite bleibt bedienbar.
 */
export function Assistent({ texte }: { texte: AssistentTexte }) {
  const [sichtbar, setSichtbar] = useState(false);
  const [klein, setKlein] = useState(false);

  useEffect(() => {
    // Im Rahmen der Präsentation (oder einer anderen Einbettung) nie: Dort führt schon die Regie
    if (window.self !== window.top) return;
    try {
      if (sessionStorage.getItem(ASSISTENT_GESCHLOSSEN) === '1') return;
    } catch {
      // Ohne Speicher erscheint er bei jedem Besuch der Startseite
    }
    let uhr: ReturnType<typeof setTimeout> | undefined;
    const hinweis = document.getElementById('konzepthinweis') as HTMLDialogElement | null;
    const zeigen = () => {
      uhr = setTimeout(() => setSichtbar(true), ERSCHEINT_NACH_MS);
    };
    // Der Konzept-Hinweis (einmal je Browser, modal) geht vor: Der Assistent kommt nach seinem Schließen
    if (hinweis?.open) hinweis.addEventListener('close', zeigen, { once: true });
    else zeigen();
    return () => {
      clearTimeout(uhr);
      hinweis?.removeEventListener('close', zeigen);
    };
  }, []);

  // Neben der Bühne steht die ganze Karte; wer weiterrollt, behält nur Frage und Sprachen, damit der Inhalt frei bleibt
  useEffect(() => {
    const buehne = document.getElementById('hero-titel')?.closest('section');
    if (!sichtbar || !buehne) return;
    const waechter = new IntersectionObserver(([e]) => setKlein(!e?.isIntersecting), { rootMargin: '-40% 0px 0px' });
    waechter.observe(buehne);
    return () => waechter.disconnect();
  }, [sichtbar]);

  if (!sichtbar) return null;

  function schliessen() {
    setSichtbar(false);
    try {
      sessionStorage.setItem(ASSISTENT_GESCHLOSSEN, '1');
    } catch {
      // nur für diesen Besuch geschlossen
    }
  }

  return (
    <aside
      aria-labelledby="assistent-titel"
      data-assistent
      className={`tritt-auf fixed inset-x-4 bottom-4 z-40 flex flex-col gap-3 rounded-lg bg-gruen-950 p-4 text-weiss shadow-s3 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-full ${klein ? 'sm:max-w-84' : 'sm:max-w-assistent sm:gap-4 sm:p-5'}`}
      onKeyDown={(e) => {
        if (e.key === 'Escape') schliessen();
      }}
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className={`inline-flex shrink-0 items-center justify-center bg-gold text-tinte sternform ${klein ? 'size-11' : 'size-14'}`}
        >
          <AudioLines className={klein ? 'size-5' : 'size-6'} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          {klein ? null : <p className="text-16 font-bold text-gruen-100">{texte.kicker}</p>}
          <h2
            id="assistent-titel"
            className={`font-display leading-tight font-bold text-balance ${klein ? 'text-20' : 'text-24 sm:text-30'}`}
          >
            {texte.titel}
          </h2>
        </div>
        <button
          type="button"
          onClick={schliessen}
          aria-label={texte.schliessen}
          title={texte.schliessen}
          className="-mt-1 -mr-1 inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-pill text-weiss outline-weiss transition-colors duration-(--dauer-rueckmeldung) hover:bg-gruen-800"
        >
          <X aria-hidden className="size-5" />
        </button>
      </div>
      {/* Auf dem Telefon ohne Fließtext: Die Karte soll die Startseite nicht verdecken */}
      {klein ? null : <p className="text-18 leading-snug max-sm:hidden">{texte.text}</p>}
      <div className="flex flex-col gap-2">
        <p className={klein ? 'sr-only' : 'text-18 font-bold max-sm:sr-only'}>{texte.waehlen}</p>
        <div className="grid grid-cols-2 gap-1.5">
          {texte.sprachen.map((s) => (
            <Link
              key={s.sprache}
              href={s.ziel}
              prefetch={false}
              onClick={() => {
                // Geht man zur Präsentation, hat der Assistent seine Arbeit getan: zurück auf der Startseite bleibt er weg
                try {
                  sessionStorage.setItem(ASSISTENT_GESCHLOSSEN, '1');
                } catch {
                  // egal
                }
              }}
              className={`flex druck items-center justify-between gap-2 rounded-md ${klein ? 'min-h-11 px-3 py-1' : 'min-h-16 px-4 py-2'} text-weiss no-underline outline-weiss transition-colors duration-(--dauer-rueckmeldung) hover:bg-weiss hover:text-tinte ${s.sprache === 'tr' ? 'bg-salbei' : 'bg-zypresse'}`}
            >
              <span className="flex flex-col">
                <span lang={s.sprache} className="text-20 font-bold">
                  {s.name}
                </span>
                {klein ? null : <span className="text-16 whitespace-nowrap">{s.dauer}</span>}
              </span>
              <Play aria-hidden className="size-6 shrink-0 translate-x-0.5 fill-current" />
            </Link>
          ))}
        </div>
      </div>
      {klein ? null : (
        <p className="flex items-center gap-2 text-16 text-gruen-100">
          <AudioLines aria-hidden className="size-4 shrink-0" />
          {texte.ton}
        </p>
      )}
    </aside>
  );
}
