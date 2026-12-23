import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Fliese } from '@/components/website/ornament/Fliese';
import { Himmel } from '@/components/website/ornament/Himmel';
import { Sternmarke } from './Sternmarke';

/**
 * Was ansteht: links der Tag oder die Uhrzeit als Ziffer, daneben Name und Einzelheit; die ganze Zeile ist der Link.
 * `kinder`: die eigenen Kinder, für die der Termin gilt (Sternmarke nach dem ganzen Namen, daneben der Vorname).
 */
export type Anstehend = {
  schluessel: string;
  wann: string;
  titel: string;
  detail: string;
  href: string;
  kinder?: { name: string; vorname: string }[];
};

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
  anstehend: Anstehend[];
  leer: string;
  fenster: ReactNode;
}) {
  return (
    <div className="relative isolate overflow-clip bg-papier max-md:grid max-md:grid-cols-[minmax(0,1fr)_10rem]">
      <div className="mx-auto grid max-w-(--container-inhalt) gap-x-14 px-4 max-md:contents md:grid-cols-[minmax(0,1fr)_minmax(0,18rem)] md:gap-x-8 md:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)] lg:gap-x-14 wand:grid-cols-[minmax(0,1fr)_minmax(0,33rem)] wand:gap-x-24">
        <div className="flex min-w-0 flex-col pt-8 pb-10 max-md:contents md:pt-12 lg:pb-14">
          <div className="max-md:self-end max-md:ps-4 max-md:pe-1 max-md:pt-5 max-md:pb-6">
            <p className="text-18 leading-snug font-bold text-tinte-2 md:leading-normal">
              <span className="sr-only">{kennung}, </span>
              {datum}
            </p>
            <h1 className="mt-2 text-30 leading-ueberschrift font-bold text-balance hyphens-auto md:text-display-1">{titel}</h1>
          </div>
          <section
            aria-labelledby="ansteht-titel"
            className="mt-8 max-md:order-1 max-md:col-span-2 max-md:mt-5 max-md:px-4 md:mt-auto md:pt-12"
          >
            <h2 id="ansteht-titel" className="font-text text-20 font-bold">
              {anstehendTitel}
            </h2>
            {anstehend.length ? (
              <ul className="mt-3 border-b-2 border-tinte">
                {anstehend.map((a) => (
                  <li key={a.schluessel} className="border-t-2 border-tinte">
                    <a
                      href={a.href}
                      className="group grid min-h-18 grid-cols-[5.5rem_minmax(0,1fr)_auto] items-center gap-x-3 py-2.5 text-tinte no-underline transition-colors duration-(--dauer-rueckmeldung) hover:bg-gruen-100 hover:text-tinte md:min-h-20 md:grid-cols-[6rem_minmax(0,1fr)_auto] md:gap-x-4 md:py-3 lg:grid-cols-[9rem_minmax(0,1fr)_auto]"
                    >
                      <span className="zeit text-30 leading-none lg:text-48">{a.wann}</span>
                      <span className="flex min-w-0 flex-col">
                        <span className="font-display text-20 leading-tight font-bold md:text-24">{a.titel}</span>
                        <span className="text-16 leading-snug text-tinte-2 md:text-18">{a.detail}</span>
                        {a.kinder ? (
                          <span className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1.5">
                            {a.kinder.map((kind, i) => (
                              <span key={`${kind.name}-${i}`} className="flex items-center gap-1.5 text-16 font-bold md:text-18">
                                <Sternmarke name={kind.name} className="size-9 text-16" />
                                {kind.vorname}
                              </span>
                            ))}
                          </span>
                        ) : null}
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
            <Himmel
              id="hausfenster"
              reihen={[1, 2, 3, 4, 5, 6]}
              auslauf="hausfenster-auslauf"
              className="max-md:bottom-auto max-md:h-[34rem]"
            />
            <div className="relative flex h-full flex-col justify-end px-6 pb-7 text-licht-text max-md:px-3 max-md:pb-3 md:pb-9 lg:px-9">
              {fenster}
            </div>
          </div>
        </div>
      </div>
      <Fliesensockel kennung={kennungKonto} titel={fliese.titel} text={fliese.text} />
    </div>
  );
}

/** Fensterbank und Fliesensockel wie in osmanischen Wohnräumen: jede Fliese ist die persönliche des Kontos */
export function Fliesensockel({ kennung, titel, text }: { kennung: string; titel: string; text: string }) {
  return (
    <figure className="relative border-t-12 border-weiss bg-weiss shadow-s2 max-md:col-span-2 max-md:border-t-8 max-md:shadow-none">
      <div aria-hidden className="h-20 border-y-6 border-gold md:h-34">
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
      <figcaption className="mx-auto max-w-(--container-inhalt) px-4 py-2.5 text-16 leading-snug text-tinte-2 md:px-8 md:py-3 md:leading-normal">
        <span className="font-bold text-tinte">{titel}.</span> {text}
      </figcaption>
    </figure>
  );
}
