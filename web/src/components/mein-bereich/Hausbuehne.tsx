import type { ReactNode } from 'react';
import { Fliese } from '@/components/website/ornament/Fliese';
import { Himmel } from '@/components/website/ornament/Himmel';
import { cn } from '@/lib/utils';
import type { Anstehendes } from './tagesfolge';
import { TagesZeilen } from './TagesZeile';

/**
 * Bühne von „Mein Bereich“ (ADR 0055): das Zimmer im eigenen Haus. An der hellen Wand stehen die Begrüßung und was
 * ansteht, rechts geht ein Kielbogen-Fenster in den Himmel der laufenden Gebetszeit, unten läuft ein Fliesensockel wie in
 * osmanischen Wohnräumen – jede Fliese die persönliche des Kontos. Am Telefon stehen Begrüßung und Fenster nebeneinander
 * auf dem Sockel, darunter was ansteht.
 */
export function Hausbuehne({
  kennung,
  datum,
  titel,
  kennungKonto,
  fliese,
  anstehendTitel,
  anstehend,
  leer,
  fenster,
}: {
  kennung: string;
  /** Kopfzeile: Kalendertag und Hidschri-Datum */
  datum: string;
  titel: string;
  /** Kennung der persönlichen Fliese */
  kennungKonto: string;
  fliese: { titel: string; text: string };
  anstehendTitel: string;
  anstehend: Anstehendes;
  leer: string;
  fenster: ReactNode;
}) {
  return (
    <div className="relative isolate overflow-clip bg-papier max-md:grid max-md:grid-cols-[minmax(0,1fr)_10rem]">
      <div className="mx-auto grid max-w-(--container-inhalt) gap-x-14 px-4 max-md:contents md:grid-cols-[minmax(0,1fr)_minmax(0,18rem)] md:gap-x-8 md:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)] lg:gap-x-14 wand:grid-cols-[minmax(0,1fr)_minmax(0,33rem)] wand:gap-x-24">
        <div className="flex min-w-0 flex-col pt-8 pb-10 max-md:contents md:pt-12 lg:pb-14">
          <div className="max-md:self-end max-md:ps-4 max-md:pe-1 max-md:pt-5 max-md:pb-4">
            <p className="text-18 leading-snug font-bold text-tinte-2 md:leading-normal">
              <span className="sr-only">{kennung}, </span>
              {datum}
            </p>
            <h1 className="mt-2 text-30 leading-ueberschrift font-bold text-balance hyphens-auto max-[24rem]:text-24 max-[21rem]:text-20 md:text-display-1">
              {titel}
            </h1>
          </div>
          <section
            aria-labelledby="ansteht-titel"
            className="mt-8 max-md:order-1 max-md:col-span-2 max-md:mt-3 max-md:px-4 md:mt-auto md:pt-12"
          >
            <h2 id="ansteht-titel" className="font-text text-20 font-bold">
              {anstehendTitel}
            </h2>
            <TagesZeilen anstehend={anstehend} buehne="haus" leer={leer} />
          </section>
        </div>
        <div className="hausfenster">
          <span aria-hidden className="haustuer-rahmen bogenform" />
          <div className="hausfenster-blick bogenform">
            <Himmel
              id="hausfenster"
              reihen={[1, 2, 3, 4, 5, 6]}
              auslauf="hausfenster-auslauf"
              className="max-md:bottom-auto max-md:h-[34rem]"
            />
            <div className="relative flex h-full flex-col justify-end px-6 pb-7 text-licht-text max-md:ps-3.5 max-md:pe-2 max-md:pb-2.5 md:pb-9 lg:px-9">
              {fenster}
            </div>
          </div>
        </div>
      </div>
      <Fliesensockel kennung={kennungKonto} titel={fliese.titel} text={fliese.text} schmal />
    </div>
  );
}

/**
 * Fensterbank und Fliesensockel wie in osmanischen Wohnräumen: jede Fliese ist die persönliche des Kontos. `schmal`: am Telefon nur eine
 * Bordüre ohne sichtbare Erklärung, damit das, was ansteht, ohne Rollen Platz hat.
 */
export function Fliesensockel({
  kennung,
  titel,
  text,
  schmal = false,
}: {
  kennung: string;
  titel: string;
  text: string;
  schmal?: boolean;
}) {
  return (
    <figure
      className={cn(
        'relative border-t-12 border-weiss bg-weiss shadow-s2 max-md:col-span-2 max-md:shadow-none',
        schmal ? 'max-md:border-t-4' : 'max-md:border-t-8',
      )}
    >
      <div aria-hidden className={cn('border-y-6 border-gold md:h-34', schmal ? 'h-8 max-md:border-y-4' : 'h-20')}>
        <svg className="size-full">
          <defs>
            <pattern id="fliesensockel" width="164" height="123" patternUnits="userSpaceOnUse" viewBox="0 0 400 300">
              <svg width="400" height="300">
                <Fliese kennung={kennung} className="size-full" />
              </svg>
              <rect width="400" height="300" className="fill-none stroke-weiss" strokeWidth={8} />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#fliesensockel)" />
        </svg>
      </div>
      <figcaption
        className={cn(
          'mx-auto max-w-(--container-inhalt) px-4 py-2.5 text-16 leading-snug text-tinte-2 md:px-8 md:py-3 md:leading-normal',
          schmal && 'max-md:sr-only',
        )}
      >
        <span className="font-bold text-tinte">{titel}.</span> {text}
      </figcaption>
    </figure>
  );
}
