import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/link';
import { Ding } from '../ornament/Dinge';

type Schaltflaeche = { text: string; label: string };

/**
 * Aufruf vor „Weiter mit“: Hier fängt das Weitererzählen an (Welle 24). Der offene Koffer mit den zehn Fragen an die Älteren ist der
 * eine gefüllte Knopf, „Kontakt“ steht als Link daneben. Linknamen nach K-11: „Sichtbarer Text: Titel“.
 */
export function Aufruf({ titel, text, koffer, kontakt }: { titel: string; text: string; koffer: string; kontakt: Schaltflaeche }) {
  return (
    <section
      aria-labelledby="ueber-aufruf"
      className="grid grid-cols-[minmax(0,1fr)_7.5rem] items-center gap-x-4 gap-y-5 md:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] md:gap-x-16"
    >
      <h2 id="ueber-aufruf" className="text-display-2 font-bold text-balance max-md:col-span-2 md:self-end">
        {titel}
      </h2>
      <Ding name="kofferOffen" className="w-full max-md:order-1 md:row-span-3" />
      <p className="max-w-text text-20 leading-einleitung text-pretty text-tinte-2">{text}</p>
      <div className="flex w-full flex-wrap items-center gap-x-8 gap-y-1 max-md:order-2 max-md:col-span-2 md:self-start">
        <Link
          href="/zehn-fragen"
          className="inline-flex min-h-14 druck items-center justify-center gap-3 rounded-pill bg-gruen-950 px-7 text-20 font-bold text-weiss no-underline transition duration-(--dauer-rueckmeldung) hover:bg-gruen-800 hover:text-weiss max-md:w-full"
        >
          {koffer}
          <ArrowRight aria-hidden className="size-5" />
        </Link>
        <Link
          href="/kontakt"
          aria-label={kontakt.label}
          className="inline-flex min-h-12 items-center text-20 font-bold text-gruen-800 underline decoration-minze decoration-2 underline-offset-6"
        >
          {kontakt.text}
        </Link>
      </div>
    </section>
  );
}
