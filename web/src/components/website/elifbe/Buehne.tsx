import type { ReactNode } from 'react';
import { stern } from '@/lib/ornament/geometrie';
import { cn } from '@/lib/utils';

/** Untere Kante der Bühne: Die Sterne der Fläche greifen in die folgende (wie die letzte Fliesenreihe des Himmels). */
export function Sternkante({ className }: { className?: string }) {
  return (
    <svg aria-hidden className={cn('block h-10 w-full', className)}>
      <defs>
        <pattern id="elifbe-kante" width="80" height="80" y="-40" patternUnits="userSpaceOnUse">
          <path d={stern(8, 40, 40 * 0.7654)} transform="translate(40 40)" fill="currentColor" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#elifbe-kante)" />
    </svg>
  );
}

/**
 * Bühne der Elifbe-Seiten: eine Fläche in Türkis, auf der die Buchstaben selbst das Bild sind – ohne Muster dahinter.
 * Links Titel und Handlung, rechts (am Telefon darunter) das Bild. Ohne `bild` steht nur der Text; `anschluss` lässt die
 * Fläche ohne Sternkante in den folgenden Abschnitt derselben Farbe übergehen.
 */
export function Buehne({
  kennung,
  titel,
  titelLang,
  text,
  bild,
  gross = false,
  anschluss = false,
  unten,
  children,
}: {
  kennung?: string;
  titel: string;
  titelLang?: string;
  text?: ReactNode;
  bild?: ReactNode;
  /** Titel in Bühnengröße (kurze Titel: „Elifbe“, Buchstabennamen) */
  gross?: boolean;
  anschluss?: boolean;
  /** Bedienung des Bildes: ab lg unter dem Titel, am Telefon erst nach dem Bild */
  unten?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <>
      <section className="overflow-clip bg-tuerkis text-weiss">
        <div
          className={cn(
            'mx-auto grid max-w-(--container-inhalt) items-center gap-x-12 gap-y-6 px-4 pt-8 md:px-8 md:pt-12',
            anschluss ? 'pb-2' : 'pb-8 md:pb-12',
            bild && 'lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]',
          )}
        >
          <div className={cn('flex min-w-0 flex-col items-start gap-4', unten && 'lg:self-end')}>
            {kennung ? <p className="text-18 font-bold text-weiss">{kennung}</p> : null}
            <h1
              lang={titelLang}
              className={cn(
                'font-bold text-balance',
                /* Luft für Ğ und Ü unter der Kennung */ gross ? 'pt-[0.12em] text-buehne' : 'text-display-1',
              )}
            >
              {titel}
            </h1>
            {text ? <p className="max-w-text text-20 leading-einleitung text-pretty md:text-24 md:leading-snug">{text}</p> : null}
            {children}
          </div>
          {bild ? <div className={cn('min-w-0', unten && 'lg:col-start-2 lg:row-span-2 lg:row-start-1')}>{bild}</div> : null}
          {unten ? <div className="min-w-0 lg:col-start-1 lg:row-start-2 lg:self-start">{unten}</div> : null}
        </div>
      </section>
      {anschluss ? null : <Sternkante className="text-tuerkis" />}
    </>
  );
}
