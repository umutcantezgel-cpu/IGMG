import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Fliese } from '@/components/website/ornament/Fliese';
import { Himmel } from '@/components/website/ornament/Himmel';

/** Was ansteht: links der Tag oder die Uhrzeit als Ziffer, daneben Name und Einzelheit; die ganze Zeile ist der Link */
export type Anstehend = { schluessel: string; wann: string; titel: string; detail: string; href: string };

/**
 * Bühne von „Mein Bereich“ (ADR 0055): das Zimmer im eigenen Haus. An der hellen Wand stehen die Begrüßung und was
 * ansteht, rechts geht ein Kielbogen-Fenster in den Himmel der laufenden Gebetszeit, unten läuft ein Fliesensockel wie in
 * osmanischen Wohnräumen – jede Fliese die persönliche des Kontos.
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
  anstehend: Anstehend[];
  leer: string;
  fenster: ReactNode;
}) {
  return (
    <div className="relative isolate overflow-clip bg-papier">
      <div className="mx-auto grid max-w-(--container-inhalt) gap-x-14 px-4 md:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)]">
        <div className="flex min-w-0 flex-col pt-8 pb-10 md:pt-12 lg:pb-14">
          <p className="text-18 font-bold text-tinte-2">
            <span className="sr-only">{kennung}, </span>
            {datum}
          </p>
          <h1 className="mt-2 text-display-1 font-bold text-balance hyphens-auto">{titel}</h1>
          <section aria-labelledby="ansteht-titel" className="mt-8 lg:mt-auto lg:pt-12">
            <h2 id="ansteht-titel" className="font-text text-20 font-bold">
              {anstehendTitel}
            </h2>
            {anstehend.length ? (
              <ul className="mt-3 border-b-2 border-tinte">
                {anstehend.map((a) => (
                  <li key={a.schluessel} className="border-t-2 border-tinte">
                    <a
                      href={a.href}
                      className="group grid min-h-20 grid-cols-[6.5rem_minmax(0,1fr)_auto] items-center gap-x-4 py-3 text-tinte no-underline transition-colors duration-(--dauer-rueckmeldung) hover:bg-gruen-100 hover:text-tinte md:grid-cols-[9rem_minmax(0,1fr)_auto]"
                    >
                      <span className="zeit text-36 leading-none md:text-48">{a.wann}</span>
                      <span className="flex min-w-0 flex-col">
                        <span className="font-display text-24 leading-tight font-bold">{a.titel}</span>
                        <span className="text-18 leading-snug text-tinte-2">{a.detail}</span>
                      </span>
                      <ArrowRight
                        aria-hidden
                        className="size-7 transition-transform duration-(--dauer-wechsel) motion-safe:group-hover:translate-x-1 motion-reduce:transition-none"
                      />
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 border-y-2 border-tinte py-6 text-20">{leer}</p>
            )}
          </section>
        </div>
        <div className="hausfenster">
          <span aria-hidden className="haustuer-rahmen bogenform" />
          <div className="hausfenster-blick bogenform">
            <Himmel id="hausfenster" reihen={[1, 2, 3, 4, 5, 6]} auslauf="hausfenster-auslauf" />
            <div className="relative flex h-full flex-col justify-end px-6 pb-7 text-licht-text md:px-9 md:pb-9">{fenster}</div>
          </div>
        </div>
      </div>
      {/* Fensterbank und Fliesensockel */}
      <figure className="relative border-t-12 border-weiss bg-weiss shadow-s2">
        <div aria-hidden className="h-24 border-y-6 border-gold md:h-34">
          <svg className="size-full">
            <defs>
              <pattern id="fliesensockel" width="164" height="123" patternUnits="userSpaceOnUse" viewBox="0 0 400 300">
                <svg width="400" height="300">
                  <Fliese kennung={kennungKonto} className="size-full" />
                </svg>
                <rect width="400" height="300" className="fill-none stroke-weiss" strokeWidth={8} />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#fliesensockel)" />
          </svg>
        </div>
        <figcaption className="mx-auto max-w-(--container-inhalt) px-4 py-3 text-16 text-tinte-2 md:px-8">
          <span className="font-bold text-tinte">{fliese.titel}.</span> {fliese.text}
        </figcaption>
      </figure>
    </div>
  );
}
