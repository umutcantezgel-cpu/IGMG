import { ArrowUpRight } from 'lucide-react';
import type { ReactNode } from 'react';

/**
 * Bereich der Trefferliste (ADR 0055): links haftet ab lg der Name des Bereichs groß, darunter „3 Treffer“ als Wort – eine
 * große Zahl davor las sich wie eine Nummerierung. Rechts stehen die Treffer als Register.
 */
export function TrefferGruppe({
  id,
  titel,
  anzahlText,
  children,
}: {
  id: string;
  titel: string;
  /** Wird nicht mehr gezeigt; `HadithTrefferliste` gibt ihn noch mit */
  anzahl?: number;
  anzahlText: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="grid gap-x-12 gap-y-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,9fr)]">
      <h3
        id={id}
        className="flex flex-wrap items-baseline gap-x-4 gap-y-1 self-start font-bold lg:sticky lg:top-28 lg:flex-col lg:items-start"
      >
        <span className="text-30 leading-tight text-balance hyphens-auto xl:text-36">{titel}</span>{' '}
        <span className="font-sans text-20 font-normal text-tinte-2">{anzahlText}</span>
      </h3>
      <ol className="border-b-2 border-tinte">{children}</ol>
    </section>
  );
}

/** Ein Treffer: die ganze Zeile führt zum Inhalt (Titel-Link mit ::after), rechts der Pfeil als Bild. */
export const ZEILE =
  'group relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 border-t-2 border-tinte py-6 transition-colors duration-(--dauer-rueckmeldung) hover:bg-sand md:gap-x-10 md:py-7';
export const TITEL = 'text-24 leading-tight font-bold text-balance md:text-36';
export const TITEL_LINK = 'text-tinte no-underline group-hover:text-gruen-800 after:absolute after:inset-0';

/** Pfeil am Zeilenende, wie im Register (`Registerzeile`) */
export function Pfeil() {
  return (
    <span
      aria-hidden
      className="flex size-12 shrink-0 items-center justify-center rounded-pill border-2 border-tinte motion-safe:transition motion-safe:duration-(--dauer-geste) motion-safe:ease-eintritt motion-safe:group-hover:rotate-45 max-md:size-10 max-md:self-start"
    >
      <ArrowUpRight className="size-6" />
    </span>
  );
}
