'use client';

import { ArrowRight, BookOpen, CalendarDays, FileText, Newspaper } from 'lucide-react';
import Link from 'next/link';
import { klassen } from '@/lib/klassen';
import { sofortTreffer, type SofortArt, type SofortEintrag } from '@/lib/suche/sofort';

export { gleite } from '@/lib/gestaltung/gleiten';

const ZEICHEN = { seite: FileText, termin: CalendarDays, nachricht: Newspaper, wissen: BookOpen } satisfies Partial<
  Record<SofortArt, typeof FileText>
>;

/** Ein Abruf je Verzeichnis und Besuch; schlägt er fehl, bleibt das Feld ein gewöhnliches Suchfeld */
const geladen = new Map<string, Promise<SofortEintrag[]>>();
export function lade(quelle: string): Promise<SofortEintrag[]> {
  let v = geladen.get(quelle);
  if (!v) {
    v = fetch(quelle).then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))));
    v.catch(() => geladen.delete(quelle));
    geladen.set(quelle, v);
  }
  return v;
}
export const treffer = async (quelle: string, wert: string) => sofortTreffer(await lade(quelle), wert);

/** Die Vorschläge selbst: Dieser Teil lädt erst, wenn jemand ins Suchfeld geht (`Sofortliste`) */
export function Sofortzeilen({
  begriff,
  treffer,
  texte,
  schliessen,
}: {
  begriff: string;
  treffer: SofortEintrag[];
  texte: { liste: string; keine: string };
  schliessen: () => void;
}) {
  // Ein einziger Vorschlag bekommt die ganze Breite
  const gross = treffer.length === 1;
  if (!treffer.length) return begriff.length > 1 ? <p className="py-6 text-24 font-bold text-balance">{texte.keine}</p> : null;
  return (
    <ul aria-label={texte.liste} className={klassen('grid gap-x-12', !gross && 'lg:grid-cols-2')}>
      {treffer.map((e) => {
        const Zeichen = e.art === 'sure' ? null : ZEICHEN[e.art];
        return (
          <li key={e.href} data-gleitet={e.href} className="border-t-2 border-weiss/30">
            <Link
              href={e.href}
              prefetch={false}
              onClick={schliessen}
              className={klassen(
                'group flex min-h-20 items-center gap-4 py-3 text-weiss no-underline outline-weiss hover:text-weiss',
                gross ? 'md:min-h-44 md:gap-8' : 'lg:min-h-24',
              )}
            >
              <span
                aria-hidden
                className={klassen(
                  'grid size-14 shrink-0 place-items-center font-display text-20 leading-none font-bold sternform',
                  e.art === 'sure' ? 'bg-gold text-tinte' : 'bg-weiss/15 text-weiss',
                  gross && 'md:size-24 md:text-30',
                )}
              >
                {Zeichen ? <Zeichen className="size-6" /> : e.nr}
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span
                  className={klassen(
                    'font-display text-24 leading-tight font-bold wrap-break-word decoration-2 underline-offset-4 group-hover:underline',
                    gross ? 'md:text-48' : 'lg:text-30',
                  )}
                >
                  <span data-titelwort>{e.titel}</span>
                </span>
                <span className="line-clamp-1 text-18 text-weiss/85">{e.text}</span>
              </span>
              {e.ar ? (
                <span
                  lang="ar"
                  dir="rtl"
                  className={klassen('shrink-0 font-kufi text-30 leading-tight font-semibold text-gold', gross && 'md:text-anzeige-64')}
                >
                  {e.ar}
                </span>
              ) : (
                <ArrowRight aria-hidden className="size-6 shrink-0" />
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
