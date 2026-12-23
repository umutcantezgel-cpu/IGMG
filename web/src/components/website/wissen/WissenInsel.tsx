'use client';

import { ArrowRight, X } from 'lucide-react';
import NextLink from 'next/link';
import { type ReactNode, useId, useRef, useState } from 'react';
import { THEMENNISCHE, Themennische } from './Themennische';
import type { ArtikelAnzeige, ExpertenAnzeige, ThemaAnzeige, VideoAnzeige, WissenTexte } from './typen';
import { WissenInhalte } from './WissenInhalte';

export type WissenInselProps = {
  /** BCP-47-Kennung der Sprache, für Groß- und Kleinschreibung beim Suchen (Türkisch: İ und ı). */
  sprache: string;
  texte: WissenTexte;
  themen: ThemaAnzeige[];
  artikel: ArtikelAnzeige[];
  videos: VideoAnzeige[];
  experten: ExpertenAnzeige[];
  /**
   * Marke „Entwurf“ (`EntwurfMarke`), vom Server fertig gerendert, für Themen mit `marke` (ADR 0047). So bleiben Markup und
   * Zeichen aus dem Client-Bundle (K-12, Welle 3 – JS-Grenze der Wissensseiten).
   */
  entwurfMarke?: ReactNode;
  /** Bild neben den Inhalten, solange kein Thema gewählt ist (Server-Komponente, nur ab lg) */
  ruhebild?: ReactNode;
};

/**
 * Übersicht Islamisches Wissen (ADR 0055, Welle 13): die Themen als Wand voller Nischen, in jeder ein Gegenstand; darunter Suche und
 * Inhalte. Eine Nische ist ein Schalter: In ihr geht das Licht an, die Inhalte darunter zeigen nur noch dieses Thema und
 * der Weg zur Themenseite. Unter 64rem stehen zwei Bretter übereinander, an denen man seitlich entlangwischt.
 */
export function WissenInsel({ sprache, texte, themen, artikel, videos, experten, entwurfMarke, ruhebild }: WissenInselProps) {
  const id = useId();
  const [thema, setThema] = useState<string | null>(null);
  const ergebnis = useRef<HTMLDivElement>(null);
  const gewaehlt = thema ? themen.find((t) => t.schluessel === thema) : undefined;

  // Die Inhalte stehen unter der Wand: nach der Wahl dorthin rollen, sonst bliebe die Wirkung unsichtbar
  function waehleThema(schluessel: string | null) {
    setThema(schluessel);
    const oben = ergebnis.current?.getBoundingClientRect().top ?? 0;
    if (schluessel && oben > window.innerHeight * 0.4)
      ergebnis.current?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }

  return (
    <div className="isolate overflow-clip">
      <section aria-labelledby={`${id}-themen`} className="themenwand">
        <h2 id={`${id}-themen`} className="themenwand-titel">
          {texte.themenTitel}
        </h2>
        <div role="group" aria-labelledby={`${id}-themen`} className="themenwand-regal">
          {themen.map((th) => {
            const an = thema === th.schluessel;
            return (
              <button
                key={th.schluessel}
                type="button"
                aria-pressed={an}
                onClick={() => waehleThema(an ? null : th.schluessel)}
                className={THEMENNISCHE}
              >
                <Themennische bild={th.fliese} label={th.label} marke={th.marke ? entwurfMarke : null} an={an} />
              </button>
            );
          })}
        </div>
        <span aria-hidden className="wisch-schnur" />
      </section>

      <div ref={ergebnis} className="mx-auto max-w-(--container-inhalt) scroll-mt-2 px-4 pt-6 pb-10 md:px-8 md:py-16 lg:scroll-mt-0">
        <WissenInhalte
          sprache={sprache}
          texte={texte}
          themen={themen}
          artikel={thema ? artikel.filter((a) => a.thema === thema) : artikel}
          videos={thema ? videos.filter((v) => v.thema === thema) : videos}
          experten={experten}
          mitSuche
          kopf={
            gewaehlt ? (
              // Auf dem Weg zur Themenseite wächst die Nische an ihren Platz in der Wand (`Nischenwand`, wissen.css)
              <div className="themenwahl" data-morph-karte="nische">
                <span data-morph={gewaehlt.schluessel}>{gewaehlt.fliese}</span>
                <div className="flex min-w-0 flex-col items-start gap-3 md:gap-4">
                  <p role="status" className="text-20">
                    {texte.gefiltertNach}{' '}
                    <strong lang={gewaehlt.label.lang} className="block font-display text-30 leading-tight hyphens-auto md:text-36">
                      {gewaehlt.label.text}
                    </strong>
                  </p>
                  {gewaehlt.href ? (
                    <NextLink
                      href={gewaehlt.href}
                      prefetch={false}
                      aria-label={`${texte.mehrErfahren}: ${gewaehlt.label.text}`}
                      className="inline-flex min-h-12 druck items-center gap-2 rounded-pill bg-zypresse px-6 text-18 font-bold text-weiss no-underline transition duration-(--dauer-rueckmeldung) hover:bg-tinte hover:text-weiss"
                    >
                      {texte.mehrErfahren}
                      <ArrowRight aria-hidden className="size-5" />
                    </NextLink>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => setThema(null)}
                    className="inline-flex min-h-12 druck cursor-pointer items-center gap-2 rounded-pill border-2 border-tinte px-5 text-18 font-bold transition duration-(--dauer-rueckmeldung) hover:bg-tinte hover:text-weiss"
                  >
                    <X aria-hidden className="size-5" />
                    {texte.filterEntfernen}
                  </button>
                </div>
              </div>
            ) : (
              ruhebild
            )
          }
        />
      </div>
    </div>
  );
}
