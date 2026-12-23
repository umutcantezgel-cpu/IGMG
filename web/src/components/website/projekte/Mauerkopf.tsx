import { Check } from 'lucide-react';
import type { ReactNode } from 'react';
import { Achtstern } from '@/components/website/Icons';
import { mitStrich } from '@/components/website/umbruch';
import { Ziegelwand } from './Ziegelwand';

/**
 * Kopf von /projekte, sobald das Vorhaben fertig ist (ADR 0055): Die Ziegelwand mit dem Jahr steht randlos über die ganze Breite,
 * der Titel darunter auf ihrem Sims. Beim Laden setzen sich nur die obersten Lagen, einmal (`ziegelwand[data-kopf]`, ziegel.css);
 * der Titel steht von Anfang an. Höhe der Wand nach der Höhe des Fensters, damit der Titel im ersten Bild bleibt.
 */
export function Mauerkopf({
  jahr,
  jahrText,
  kennung,
  titel,
  kinder,
}: {
  jahr: string;
  /** „Fertigstellung: 2026“, nur vorgelesen – sichtbar steht das Jahr in der Wand */
  jahrText: string;
  kennung: ReactNode;
  titel: string;
  kinder: ReactNode;
}) {
  return (
    <section className="relative overflow-clip bg-papier">
      <Ziegelwand jahr={jahr} kopf />
      <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-4 px-4 pt-7 pb-2 text-tinte md:gap-5 md:px-8 md:pt-9">
        {kennung}
        <div className="flex min-w-0 items-start gap-4 md:gap-6">
          <span
            aria-hidden
            className="relative mt-1 inline-flex size-10 shrink-0 items-center justify-center text-gruen-700 md:mt-2 md:size-18"
          >
            <Achtstern viewBox="3.5 3.5 17 17" className="absolute inset-0 size-full" />
            <Check className="relative size-5 text-weiss md:size-9" strokeWidth={3} />
          </span>
          <h1 className="min-w-0 text-display-1 leading-none font-bold text-balance wrap-break-word max-md:text-36">{mitStrich(titel)}</h1>
        </div>
        <p className="sr-only">{jahrText}</p>
        {kinder}
      </div>
    </section>
  );
}
