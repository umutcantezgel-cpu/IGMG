import { ArrowRight, Mail } from 'lucide-react';
import { Link } from '@/i18n/link';

type Schaltflaeche = { text: string; label: string };

/**
 * Aufruf zur Teilnahme vor „Weiter mit“: eine ruhige Zeile auf Papier, der Satz groß, zwei Wege daneben. „Kontakt“ ist der
 * einzige gefüllte Knopf. Linknamen nach K-11: „Sichtbarer Text: Titel“.
 */
export function Aufruf({ titel, text, kontakt, mehr }: { titel: string; text: string; kontakt: Schaltflaeche; mehr: Schaltflaeche }) {
  return (
    <section aria-labelledby="ueber-aufruf" className="grid items-end gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <h2 id="ueber-aufruf" className="text-display-2 font-bold text-balance">
        {titel}
      </h2>
      <div className="flex flex-col items-start gap-6">
        <p className="max-w-text text-20 leading-einleitung text-pretty text-tinte-2">{text}</p>
        <div className="flex w-full flex-wrap items-center gap-x-8 gap-y-3">
          <Link
            href="/kontakt"
            aria-label={kontakt.label}
            className="inline-flex min-h-14 druck items-center justify-center gap-3 rounded-pill bg-gruen-950 px-7 text-20 font-bold text-weiss no-underline transition duration-(--dauer-rueckmeldung) hover:bg-gruen-800 hover:text-weiss max-md:w-full"
          >
            <Mail aria-hidden className="size-5" />
            {kontakt.text}
          </Link>
          <Link
            href="/vorstand"
            aria-label={mehr.label}
            className="inline-flex min-h-12 items-center gap-2 text-20 font-bold text-gruen-800 underline decoration-tuerkis-hell decoration-2 underline-offset-6"
          >
            {mehr.text}
            <ArrowRight aria-hidden className="size-5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
