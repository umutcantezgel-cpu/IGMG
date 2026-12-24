import '@/app/gestaltung/kontakt.css';
import type { ReactNode } from 'react';
import { FormularMosaik } from '@/components/website/formulare/FormularMosaik';
import { Gitter } from '@/components/website/ornament/Gitter';
import { stern } from '@/lib/ornament/stern';

/**
 * Das Kontaktformular liegt auf einem Briefbogen (ADR 0055): links der breite Rand mit doppelter Goldlinie (Cetvel) wie auf
 * osmanischen Schreiben, darin die Fliesenwand, die mit jedem ausgefüllten Feld wächst. Unten steckt der Bogen im Umschlag; das
 * Siegel ist vorgezeichnet und sitzt, sobald alle Pflichtfelder und das Häkchen stehen (`--schritt`, gestaltung/formular.css).
 * `marken` = Rolle Briefmarken davor, `platz` = wo die gewählte klebt; `children` = Formular, `nachsatz` = Hinweis auf dem Umschlag. Feld, Prüfung und Rückmeldung bleiben, wie sie sind.
 */
export function Brief({
  titelId,
  titel,
  einleitung,
  marken,
  platz,
  nachsatz,
  children,
}: {
  titelId: string;
  titel: string;
  einleitung: string;
  marken?: ReactNode;
  platz?: ReactNode;
  nachsatz: ReactNode;
  children: ReactNode;
}) {
  const siegel = stern(16, 62, 54);
  return (
    <div className="brief relative isolate overflow-clip bg-salbei pt-abschnitt max-md:pt-8">
      <Gitter art="acht" groesse={170} winkel={67.5} strich={1} className="absolute inset-0 -z-20 size-full text-minze opacity-25" />
      {marken}
      <section id="nachricht" aria-labelledby={titelId} className="scroll-mt-8">
        <div data-taglicht="papier" className="brief-bogen">
          <div className="brief-rand">
            <FormularMosaik kennung="kurs" schritte={5} felder />
          </div>
          <div className="flex min-w-0 flex-col gap-6 md:gap-10">
            <div className="flow-root space-y-4">
              {platz}
              <h2 id={titelId} className="text-display-1 font-bold text-balance">
                {titel}
              </h2>
              <p className="max-w-einleitung text-20 leading-einleitung text-pretty text-tinte-2">{einleitung}</p>
            </div>
            {children}
          </div>
        </div>
        <div data-taglicht="papier" className="brief-huelle">
          <span aria-hidden className="brief-klappe tor-kiel">
            <Gitter art="acht" groesse={96} winkel={67.5} strich={5} className="absolute inset-0 size-full text-gold" />
          </span>
          <span aria-hidden className="brief-tasche">
            <span className="brief-falte" />
          </span>
          <svg aria-hidden="true" viewBox="-80 -80 160 160" className="brief-siegel">
            <path d={stern(8, 66, 50)} className="fill-none stroke-tinte-3" strokeWidth={2.5} strokeDasharray="0 7" strokeLinecap="round" />
            <g className="brief-lack">
              <path d={siegel} className="fill-koralle" strokeWidth={12} strokeLinejoin="round" stroke="var(--color-koralle)" />
              <circle r={48} className="brief-lack-rand" />
              <path d={stern(8, 34, 25)} className="fill-none stroke-gold" strokeWidth={4} strokeLinejoin="round" />
              <path d={stern(8, 16, 11)} className="fill-gold" />
            </g>
          </svg>
          <div className="brief-nachsatz">{nachsatz}</div>
        </div>
      </section>
    </div>
  );
}
