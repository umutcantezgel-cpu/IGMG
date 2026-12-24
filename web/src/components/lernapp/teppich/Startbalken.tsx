'use client';

import { ArrowDown, ArrowRight } from 'lucide-react';
import type { MouseEvent, ReactNode } from 'react';
import { richtung, type Sprache } from '@/lib/lernapp/kurse';

export type Text = { text: string; sprache?: Sprache };

/** Zur Station springen; steht sie noch nicht da (die Stationen folgen in Häppchen), einen Augenblick später. */
export function springe(e: MouseEvent, nr: number) {
  if (document.getElementById(`einheit-${nr}`)) return;
  e.preventDefault();
  setTimeout(() => document.getElementById(`einheit-${nr}`)?.scrollIntoView(), 600);
}

export const anders = (t: Text) => (t.sprache ? { lang: t.sprache, dir: richtung(t.sprache) } : {});

export type Anfang = {
  /** Adresse der Lektion; `null`, solange nur die Einheit bekannt ist (dann führt der Balken zu ihrer Station) */
  lektion: string | null;
  nummer: number;
  /** „Erste Lektion · Einheit 1“ */
  zeile: string;
  titel: Text;
  /** Thema der Einheit */
  einheit: Text | null;
};

/**
 * Startbalken (Welle 21): das Erste auf der Kursseite. Ein Tipp führt in die Lektion, die jetzt dran ist; daneben leise die Wege
 * zu Einstufung und Wiederholung. Ist der ganze Kurs geschafft, stehen nur sie da.
 */
export function Startbalken({ anfang, wege }: { anfang: Anfang | null; wege: ReactNode }) {
  const Pfeil = anfang?.lektion ? ArrowRight : ArrowDown;
  return (
    <div className="kursstart">
      {anfang ? (
        <a
          href={anfang.lektion ?? `#einheit-${anfang.nummer}`}
          onClick={anfang.lektion ? undefined : (e) => springe(e, anfang.nummer)}
          data-kursstart
          className="startbalken druck"
        >
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-16 font-bold md:text-18">{anfang.zeile}</span>
            <span
              {...anders(anfang.titel)}
              className="line-clamp-3 font-display text-[min(var(--text-24),7.5vw)] leading-tight font-bold text-balance wrap-break-word md:text-36 lg:text-48"
            >
              {anfang.titel.text}
            </span>
            {anfang.einheit ? (
              <span {...anders(anfang.einheit)} className="line-clamp-2 text-16 leading-snug md:text-18">
                {anfang.einheit.text}
              </span>
            ) : null}
          </span>
          <Pfeil aria-hidden className={`size-10 shrink-0 md:size-14 ${anfang.lektion ? 'rtl:rotate-180' : ''}`} />
        </a>
      ) : null}
      {wege}
    </div>
  );
}
