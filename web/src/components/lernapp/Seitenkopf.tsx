import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Bereichswand } from '@/components/website/ornament/Bereichswand';

const PAPIER = 'var(--color-papier)';

/**
 * Kopf einer Lern-App-Seite im Himmel der laufenden Gebetszeit (ADR 0055): optional ein Rückweg (Pfeil spiegelt sich in
 * `rtl`), Titel, Einleitung. Der Titel ist die einzige Überschrift erster Ordnung der Seite. `klein`: eine Zeile für
 * Seiten, auf denen geübt wird – die Aufgabe steht weit oben. In `rtl` ist auch der Himmel gespiegelt: Er läuft immer zur
 * Textseite hin aus.
 */
export function Seitenkopf({
  titel,
  einleitung,
  zurueck,
  zusatz,
  klein = false,
  knapp = false,
  titelKlasse = klein ? 'text-30 md:text-48' : 'text-display-1',
  kante = PAPIER,
}: {
  titel: ReactNode;
  einleitung?: ReactNode;
  zurueck?: { adresse: string; text: string };
  zusatz?: ReactNode;
  klein?: boolean;
  /** flach, Titel und Einleitung in einer Zeile, wenn sie passen: Darunter steht schon die Bühne der Seite */
  knapp?: boolean;
  /** Schriftgröße des Titels, wenn nicht er, sondern der Abschnitt darunter die Bühne ist */
  titelKlasse?: string;
  /** Farbe des Abschnitts darunter: Sie wächst als Sternkante in den Himmel */
  kante?: string;
}) {
  return (
    <div
      data-voll
      data-kopf={klein ? 'klein' : undefined}
      className={`relative isolate overflow-clip bg-licht-1 text-licht-text ${kante !== PAPIER ? '' : klein ? 'mb-6 md:mb-10' : 'mb-5 md:mb-14'}`}
    >
      <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-b from-licht-1 to-licht-2" />
      <Bereichswand
        wand="bildung"
        id="lernkopf"
        reihen={klein ? [1, 7] : [1, 3, 5, 7]}
        sonne={!klein}
        kante={kante}
        auslauf="himmel-auslauf-links"
        className={`-z-10 seitenkopf-sonne rtl:-scale-x-100 ${klein ? '[&_.buehne-lichtkegel]:opacity-40' : ''}`}
      />
      <div
        className={`mx-auto flex max-w-(--container-inhalt) px-4 md:px-8 ${klein ? 'min-h-24 flex-wrap items-center gap-x-6 pt-1 pb-6 md:min-h-32 md:gap-x-8 md:pb-8' : knapp ? `flex-wrap items-baseline gap-x-3 pb-12 md:gap-x-8 md:pt-6 md:pb-14 ${zurueck ? 'pt-1' : 'pt-3'}` : kante !== PAPIER ? 'flex-col items-start gap-1 pt-3 pb-18 md:gap-2 md:pt-8 md:pb-14' : 'flex-col items-start gap-2 pt-5 pb-16 md:gap-4 md:pt-12 md:pb-20'}`}
      >
        {zurueck ? (
          <a
            href={zurueck.adresse}
            className={`inline-flex min-h-11 items-center gap-2 font-bold ${knapp ? 'basis-full' : ''} text-licht-text underline-offset-4 outline-licht-text hover:text-licht-text hover:underline`}
          >
            <ArrowLeft aria-hidden className="size-5 shrink-0 rtl:rotate-180" />
            {zurueck.text}
          </a>
        ) : null}
        {/* Arabisch: Der Titel steht immer für sich. Passte er mit der Ersatzschrift noch neben die Einleitung und danach nicht mehr, spränge
            die Seite beim Laden der Schrift */}
        <h1 className={`font-bold text-balance lg:max-w-[74%] ${knapp ? 'rtl:basis-full' : ''} ${titelKlasse}`}>{titel}</h1>
        {einleitung ? (
          <p
            className={`max-w-text text-pretty text-licht-text-2 ${klein ? 'text-18 leading-einleitung max-lg:sr-only lg:max-w-[42ch]' : `text-18 ${knapp ? 'leading-snug' : 'leading-normal'} md:max-w-[62%] md:text-24 md:leading-snug`}`}
          >
            {einleitung}
          </p>
        ) : null}
        {zusatz}
      </div>
    </div>
  );
}
