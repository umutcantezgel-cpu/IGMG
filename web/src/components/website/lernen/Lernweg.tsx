import '@/app/gestaltung/ranke.css';
import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Ziel } from '@/components/website/navigation';
import { Ranke } from '@/components/website/ornament/Ranke';
import { Link } from '@/i18n/link';
import { klassen } from '@/lib/klassen';

export interface Station {
  kennung: string;
  titel: string;
  text: string;
  ziel?: Ziel;
  linkText?: string;
  /** Ohne eigenes Angebot: Plakette statt eines Links (Sichtabnahme L-1) */
  plakette?: string;
  /** Schriftbild der Station, z. B. die ersten Buchstaben */
  bild?: ReactNode;
  /** Farbe des Sterns im Herzen der Ranke */
  stern: string;
}

/**
 * Lernweg als Ranke (ADR 0055): Lernen wächst. Jede Station ist ein Kreis der Ranke mit einem Stern im Herzen; der Stängel
 * zieht beim Rollen von Station zu Station weiter und öffnet Blatt um Blatt. Ab lg stehen die Texte abwechselnd links und
 * rechts auf Höhe ihres Kreises (Radius 150 px, eine Zeile = Abstand zweier Kreise), darunter läuft eine schmale Ranke am
 * linken Rand mit. Die ganze Station ist der Weg.
 */
export function Lernweg({ titel, stationen }: { titel: string; stationen: readonly Station[] }) {
  return (
    <div className="ranke-lauf ranke-kurz relative">
      <Ranke
        saat="lernweg"
        anzahl={stationen.length}
        r={150}
        ton="papier"
        senkrecht
        ohneBluete
        className="absolute top-0 left-1/2 block w-138 -translate-x-1/2 max-lg:hidden"
      />
      <Ranke
        saat="lernweg-schmal"
        anzahl={26}
        r={40}
        neigung={0.3}
        ton="papier"
        senkrecht
        className="absolute inset-y-0 -left-2 block h-full w-22 lg:hidden"
      />
      <ol aria-label={titel} className="relative flex flex-col lg:py-19">
        {stationen.map((s, i) => (
          <li
            key={s.kennung}
            className="group relative grid min-h-40 content-center gap-x-6 py-4 ps-26 max-lg:border-t-2 max-lg:border-linie max-lg:first:border-t-0 lg:h-68 lg:grid-cols-2 lg:p-0"
          >
            <span
              aria-hidden
              className={klassen(
                'absolute top-7 left-1 grid size-18 place-items-center font-display text-30 leading-none font-bold sternform motion-safe:transition-[rotate] motion-safe:duration-(--dauer-moment) motion-safe:ease-eintritt motion-safe:group-focus-within:rotate-45 motion-safe:group-hover:rotate-45 lg:top-1/2 lg:left-1/2 lg:size-34 lg:-translate-1/2 lg:text-display-2',
                i % 2 === 0 ? 'lg:-ml-16' : 'lg:ml-16',
                s.stern,
              )}
            >
              <span className="motion-safe:transition-[rotate] motion-safe:duration-(--dauer-moment) motion-safe:ease-eintritt motion-safe:group-focus-within:-rotate-45 motion-safe:group-hover:-rotate-45">
                {i + 1}
              </span>
            </span>
            <div
              className={klassen(
                'flex flex-col items-start gap-1.5',
                i % 2 === 0 ? 'lg:col-start-2 lg:ps-52' : 'lg:col-start-1 lg:items-end lg:pe-52 lg:text-right',
              )}
            >
              <span className="sr-only">{s.kennung}</span>
              {s.bild ? (
                <span aria-hidden className="block">
                  {s.bild}
                </span>
              ) : null}
              <h3 className="text-display-2 leading-none font-bold">{s.titel}</h3>
              <p className="max-w-96 text-18 leading-snug text-pretty text-tinte-2 md:text-20">{s.text}</p>
              {s.ziel && s.linkText ? (
                <Link
                  href={s.ziel}
                  aria-label={`${s.linkText}: ${s.titel}`}
                  className="inline-flex min-h-12 items-center gap-2 text-20 font-bold text-gruen-700 no-underline underline-offset-6 group-hover:underline after:absolute after:inset-0 hover:text-gruen-700 focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:outline-offset-[-0.25rem]"
                >
                  {s.linkText}
                  <ArrowRight aria-hidden className="size-6" />
                </Link>
              ) : null}
              {s.plakette ? (
                <span className="mt-2 rounded-pill bg-gruen-100 px-4 py-1.5 text-18 font-bold text-gruen-950">{s.plakette}</span>
              ) : null}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
