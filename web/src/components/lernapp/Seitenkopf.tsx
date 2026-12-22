import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Himmel } from '@/components/website/ornament/Himmel';

/**
 * Kopf einer Lern-App-Seite im Himmel der laufenden Gebetszeit (ADR 0055): optional ein Rückweg (Pfeil spiegelt sich in
 * `rtl`), Titel, Einleitung. Der Titel ist die einzige Überschrift erster Ordnung der Seite. `klein`: schmales Band für
 * Seiten, auf denen geübt wird – die Aufgabe steht weit oben. In `rtl` ist auch der Himmel gespiegelt: Er läuft immer zur
 * Textseite hin aus.
 */
export function Seitenkopf({
  titel,
  einleitung,
  zurueck,
  zusatz,
  klein = false,
}: {
  titel: ReactNode;
  einleitung?: ReactNode;
  zurueck?: { adresse: string; text: string };
  zusatz?: ReactNode;
  klein?: boolean;
}) {
  return (
    <div data-voll className={`relative isolate overflow-clip bg-licht-1 text-licht-text ${klein ? 'mb-6 md:mb-10' : 'mb-10 md:mb-14'}`}>
      <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-b from-licht-1 to-licht-2" />
      <Himmel
        id="lernkopf"
        reihen={klein ? [1, 7] : [1, 3, 5, 7]}
        sonne={klein ? false : 'breit'}
        kante="var(--color-papier)"
        auslauf="himmel-auslauf-links"
        className="-z-10 seitenkopf-sonne rtl:-scale-x-100"
      />
      <div
        className={`mx-auto flex max-w-(--container-inhalt) flex-col items-start px-4 md:px-8 ${klein ? 'gap-1 pt-2 pb-8 md:pt-4 md:pb-12' : 'gap-4 pt-8 pb-24 md:pt-12 md:pb-20'}`}
      >
        {zurueck ? (
          <a
            href={zurueck.adresse}
            className="inline-flex min-h-11 items-center gap-2 font-bold text-licht-text underline-offset-4 outline-licht-text hover:text-licht-text hover:underline"
          >
            <ArrowLeft aria-hidden className="size-5 shrink-0 rtl:rotate-180" />
            {zurueck.text}
          </a>
        ) : null}
        <h1 className={`font-bold text-balance lg:max-w-[74%] ${klein ? 'text-display-2' : 'text-display-1'}`}>{titel}</h1>
        {einleitung ? (
          <p
            className={`max-w-text leading-einleitung text-pretty text-licht-text-2 ${klein ? 'text-18 max-md:sr-only' : 'text-20 md:text-24 md:leading-snug'}`}
          >
            {einleitung}
          </p>
        ) : null}
        {zusatz}
      </div>
    </div>
  );
}
