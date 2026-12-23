'use client';

import { ArrowRight, Check, X } from 'lucide-react';
import NextLink from 'next/link';
import { type ReactNode, useId, useRef, useState } from 'react';
import { klassen } from '@/lib/klassen';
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
};

/**
 * Übersicht Islamisches Wissen (ADR 0055): links die Themen als große Zeilen auf einer Wand in Kobalt, jedes mit
 * seiner Fliese wie in einem Musterbuch, rechts – ab lg
 * mitlaufend – Suche und Inhalte. Ein Thema ist ein Schalter: Die Wahl wirkt sofort rechts und zeigt dort den Weg zur
 * Themenseite. Am Telefon stehen die Themen in zwei Spalten, damit die Inhalte nah bleiben; die Wahl rollt zu ihnen.
 */
export function WissenInsel({ sprache, texte, themen, artikel, videos, experten, entwurfMarke }: WissenInselProps) {
  const id = useId();
  const [thema, setThema] = useState<string | null>(null);
  const ergebnis = useRef<HTMLDivElement>(null);
  const gewaehlt = thema ? themen.find((t) => t.schluessel === thema) : undefined;

  // Bis lg stehen die Inhalte unter den Themen: nach der Wahl dorthin rollen, sonst bliebe die Wirkung unsichtbar
  function waehleThema(schluessel: string | null) {
    setThema(schluessel);
    if (schluessel && window.matchMedia('(width < 64rem)').matches)
      ergebnis.current?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }

  return (
    <div className="isolate overflow-clip">
      <div className="mx-auto grid max-w-(--container-inhalt) px-4 md:px-8 lg:grid-cols-[minmax(0,6fr)_minmax(0,7fr)] lg:gap-x-16">
        <section
          aria-labelledby={`${id}-themen`}
          className="relative flex flex-col gap-4 pt-4 pb-10 text-weiss before:absolute before:inset-y-0 before:right-0 before:-left-[50vw] before:-z-10 before:bg-zypresse max-lg:before:-right-[50vw] md:gap-8 md:py-16 lg:pe-10"
        >
          <h2 id={`${id}-themen`} className="text-display-2 font-bold text-balance">
            {texte.themenTitel}
          </h2>
          <div
            role="group"
            aria-labelledby={`${id}-themen`}
            className="grid grid-cols-2 gap-x-3 border-b-2 border-weiss/30 max-md:-mx-2 lg:grid-cols-1"
          >
            {themen.map((th) => {
              const an = thema === th.schluessel;
              return (
                <button
                  key={th.schluessel}
                  type="button"
                  aria-pressed={an}
                  onClick={() => waehleThema(an ? null : th.schluessel)}
                  className={klassen(
                    'group relative flex min-h-14 cursor-pointer items-stretch gap-x-2 border-t-2 text-left font-display text-18 leading-tight font-bold outline-weiss transition-colors duration-(--dauer-rueckmeldung) md:min-h-16 md:gap-x-3 md:pe-2 md:text-20 lg:min-h-18 lg:gap-x-6 lg:pe-5 lg:text-30',
                    th.marke && 'max-lg:col-span-2',
                    an ? 'border-gold bg-gold text-tinte' : 'border-weiss/30 hover:bg-weiss hover:text-tinte',
                  )}
                >
                  {th.fliese}
                  <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3 gap-y-1.5 py-2 lg:py-3">
                    <span lang={th.label.lang}>{th.label.text}</span> {th.marke ? entwurfMarke : null}
                  </span>
                  {an ? (
                    <Check
                      aria-hidden
                      className="size-6 shrink-0 self-center max-md:absolute max-md:inset-y-0 max-md:start-0 max-md:h-full max-md:w-10 max-md:bg-gold max-md:p-2 lg:size-8"
                    />
                  ) : null}
                </button>
              );
            })}
          </div>
        </section>

        <div ref={ergebnis} className="scroll-mt-2 pt-6 pb-10 md:py-16 lg:sticky lg:top-0 lg:self-start">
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
                <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                  <p role="status" className="text-20">
                    {texte.gefiltertNach}{' '}
                    <strong lang={gewaehlt.label.lang} className="block font-display text-display-2 leading-tight">
                      {gewaehlt.label.text}
                    </strong>
                  </p>
                  <div className="flex w-full flex-wrap gap-3">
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
              ) : null
            }
          />
        </div>
      </div>
    </div>
  );
}
