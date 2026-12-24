'use no memo';

import '@/app/gestaltung/tageslauf.css';
import { ExternalLink } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Gebet } from '@/lib/gebetszeiten/typen';
import { klassen } from '@/lib/klassen';

export type FreitagTexte = {
  /** Name der Mittagsbahn am Freitag */
  name: string;
  /** Was die Uhrzeit der Bahn ist: der Beginn der Mittagszeit, nicht die Angabe der Gemeinde */
  beschreibung: string;
  /** Zeile der Öffnungszeiten nur für den Freitag, benannt wie gepflegt; null: nichts gepflegt (M-073) */
  angabe: { name: string; zeit: string; ende: string | null } | null;
  /** Neueste Predigt im Verzeichnis der IGMG, immer mit ihrem Datum */
  hutba: { text: string; zusatz: string | null; href: string; sprache: string };
};

/**
 * Der Freitag in der Mittagsbahn (Welle 20, D2): die Kanzel, die gepflegte Angabe der Gemeinde und der Weg zur Predigt. Die Bahnen
 * selbst sind ein Bild (`aria-hidden`), deshalb liegt die Zeile als eigenes Feld darüber (`freitagszeile`, tageslauf.css).
 */
export function Freitagszeile({
  texte,
  licht,
  bild,
  schrift,
}: {
  texte: FreitagTexte;
  licht: Gebet;
  bild: ReactNode;
  /** Wechselt der Himmel, geht die alte Schrift als Abbild mit ihm (`schrift-geht`), und die neue kommt (`schrift-kommt`) */
  schrift?: string;
}) {
  const { angabe, hutba } = texte;
  return (
    <div
      role="group"
      aria-label={texte.name}
      inert={schrift === 'schrift-geht'}
      data-licht={licht}
      className={klassen('freitagszeile tageszeile text-licht-text', schrift)}
    >
      <div className="freitagszeile-innen">
        <span aria-hidden className="freitagszeile-bild">
          {bild}
        </span>
        <div className="flex min-w-0 flex-col items-start">
          {angabe ? (
            <p className="text-18 leading-tight">
              <span className="block">{angabe.name}</span>{' '}
              <strong className="block zeit text-20 whitespace-nowrap lg:text-18 lg:whitespace-normal">{angabe.zeit}</strong>
            </p>
          ) : null}
          <a
            href={hutba.href}
            hrefLang={hutba.sprache}
            rel="noopener noreferrer"
            className="inline-flex min-h-12 flex-col justify-center py-1 text-licht-text no-underline outline-licht-text hover:text-licht-text"
          >
            <span className="text-18 leading-tight font-bold underline decoration-2 underline-offset-4">
              {hutba.text}
              <ExternalLink aria-hidden className="ms-1.5 inline size-4 align-baseline" />
            </span>
            {hutba.zusatz ? <span className="text-16 leading-tight">{hutba.zusatz}</span> : null}
          </a>
        </div>
      </div>
    </div>
  );
}
