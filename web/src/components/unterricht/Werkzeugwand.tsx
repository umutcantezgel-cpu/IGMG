import { ArrowUpRight } from 'lucide-react';
import type { CSSProperties } from 'react';
import { Dingnische, type DingName } from '@/components/website/ornament/Dinge';
import { Link } from '@/i18n/link';
import type { Ziel } from '@/i18n/navigation';
import type { FortschrittStatus } from '@/lib/lernen/ansicht';

export type Werkzeug = { schluessel: string; ding: DingName; titel: string; text: string; ziel: Ziel; zusatz?: string };
export type Mosaik = { stufen: string[]; lernende: { id: string; stand: Record<string, FortschrittStatus | null> }[] };

/** Höchstens so viele Reihen zeigt die Vorschau; ist noch nichts eingetragen, genügen drei leere */
const REIHEN = 5;

/**
 * Werkzeuge der Gruppe: „Fortschritt“ groß, mit dem Mosaik der Gruppe als Vorschau (Zeile = Lernende/r, Spalte = Stufe, dieselben
 * Fliesen wie auf der Seite dahinter); Lern-App, die beiden Chats und die Moderation als kleine Nischen darunter.
 */
export function Werkzeugwand({
  titel,
  fortschritt,
  werkzeuge,
}: {
  titel: string;
  fortschritt?: { titel: string; text: string; ziel: Ziel; mosaik: Mosaik };
  werkzeuge: Werkzeug[];
}) {
  const { stufen, lernende } = fortschritt?.mosaik ?? { stufen: [], lernende: [] };
  const begonnen = lernende.some((l) => stufen.some((s) => l.stand[s]));
  return (
    <section aria-labelledby="werkzeuge-titel" className="flex flex-col gap-5 md:gap-7">
      <h2 id="werkzeuge-titel" className="sr-only">
        {titel}
      </h2>
      {fortschritt ? (
        <div className="group relative grid items-end gap-x-10 gap-y-5 overflow-clip bg-gruen-950 p-5 text-weiss md:p-7 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          {lernende.length && stufen.length ? (
            <span
              aria-hidden
              className="mosaikblick xl:order-last xl:justify-self-end"
              style={{ '--stufen': stufen.length } as CSSProperties}
            >
              {lernende.slice(0, begonnen ? REIHEN : 3).map((l) => (
                <span key={l.id} className="mosaikreihe">
                  {stufen.map((s) => (
                    <span key={s} data-stand={l.stand[s] ?? 'offen'}>
                      <span className="sternform" />
                    </span>
                  ))}
                </span>
              ))}
            </span>
          ) : null}
          <span className="flex items-end justify-between gap-4 xl:flex-col xl:items-start xl:justify-end xl:gap-8">
            <Link
              href={fortschritt.ziel}
              prefetch={false}
              className="flex min-w-0 flex-col gap-1.5 text-current no-underline outline-weiss after:absolute after:inset-0 hover:text-current"
            >
              <span className="font-display text-display-2 leading-none font-bold">{fortschritt.titel}</span>
              <span className="text-18 leading-snug text-gruen-100">{fortschritt.text}</span>
            </Link>
            <span
              aria-hidden
              className="grid size-12 shrink-0 place-items-center rounded-pill bg-gold text-tinte motion-safe:transition motion-safe:duration-(--dauer-wechsel) motion-safe:group-hover:rotate-45"
            >
              <ArrowUpRight className="size-6" />
            </span>
          </span>
        </div>
      ) : null}
      {werkzeuge.length ? (
        <ul className="grid grid-cols-2 gap-x-3 gap-y-5 md:grid-cols-4 md:gap-6">
          {werkzeuge.map((w) => (
            <li key={w.schluessel} className="werkzeugnische group">
              <Dingnische name={w.ding} />
              <Link
                href={w.ziel}
                prefetch={false}
                className="flex min-w-0 flex-col gap-1 text-tinte no-underline after:absolute after:inset-0 hover:text-tinte"
              >
                <span className="font-display text-18 leading-tight font-bold hyphens-auto decoration-gold decoration-3 underline-offset-6 group-hover:underline xl:text-24">
                  {w.titel}
                </span>
                {w.zusatz ? (
                  <span className="self-start rounded-md bg-gold px-2 py-0.5 text-16 leading-tight font-bold text-tinte">{w.zusatz}</span>
                ) : null}
                <span className="text-16 leading-snug text-pretty text-tinte-2 max-md:sr-only">{w.text}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
