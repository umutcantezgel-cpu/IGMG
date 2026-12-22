import { ArrowRight, type LucideIcon } from 'lucide-react';
import NextLink from 'next/link';

export type Kachel = { schluessel: string; Icon: LucideIcon; titel: string; text: string; href: string | null };

const PFEIL =
  'mt-1 size-6 shrink-0 transition-transform duration-(--dauer-rueckmeldung) motion-safe:group-hover:translate-x-1 motion-reduce:transition-none';

/**
 * Bereiche der Startseite von „Mein Bereich“ als offene Zeilen (ADR 0055): kräftiger Strich, großer Name, kurzer Satz,
 * Pfeil – die ganze Zeile ist der Link. Noch nicht gebaute Bereiche stehen ruhig mit „bald verfügbar“ ohne Link.
 */
export function Kacheln({ titel, kacheln, bald }: { titel: string; kacheln: Kachel[]; bald: string }) {
  return (
    <section aria-labelledby="kacheln-titel" className="flex flex-col gap-5">
      <h2 id="kacheln-titel" className="text-30 font-bold">
        {titel}
      </h2>
      <ul className="grid border-b-2 border-tinte sm:grid-cols-2 sm:gap-x-8">
        {kacheln.map(({ schluessel, Icon, titel: name, text, href }) => (
          <li key={schluessel} className="flex border-t-2 border-tinte">
            {href ? (
              <NextLink
                href={href}
                prefetch={false}
                className="group flex w-full druck items-start gap-4 py-5 text-tinte no-underline transition duration-(--dauer-rueckmeldung) hover:bg-weiss hover:text-tinte sm:px-2"
              >
                <Icon aria-hidden className="mt-1 size-6 shrink-0" />
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="font-display text-24 leading-tight font-bold text-balance">{name}</span>
                  <span className="text-pretty text-tinte-2">{text}</span>
                </span>
                <ArrowRight aria-hidden className={PFEIL} />
              </NextLink>
            ) : (
              <div className="flex w-full items-start gap-4 py-5 text-tinte-2 sm:px-2">
                <Icon aria-hidden className="mt-1 size-6 shrink-0" />
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="font-display text-24 leading-tight font-bold text-balance">{name}</span>
                  <span className="text-pretty">{text}</span>
                  <span className="mt-1 self-start rounded-pill bg-sand px-2.5 py-0.5 text-16 font-bold">{bald}</span>
                </span>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
