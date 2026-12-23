import { ArrowRight } from 'lucide-react';
import NextLink from 'next/link';
import { FachInhalt } from '@/components/verwaltung/brief/Umschlag';
import { HANDLUNGS_MODULE } from '@/components/verwaltung/shell/module';
import { cn } from '@/lib/utils';
import type { KennzahlModul } from './sichtbarkeit';

export type KennzahlKachel = { schluessel: KennzahlModul; pfad: string; label: string; wert: number; hinweis: string };

/** Bereiche, in denen Arbeit liegen bleibt: Ihre Zahl ist eine Aufgabe, nicht nur eine Auskunft */
export const istVorgang = (k: { schluessel: KennzahlModul }) => (HANDLUNGS_MODULE as readonly string[]).includes(k.schluessel);

const FACH: Partial<Record<KennzahlModul, { fuellung: string; zettel: boolean }>> = {
  eingaenge: { fuellung: 'fill-tuerkis', zettel: false },
  postfach: { fuellung: 'fill-kobalt', zettel: false },
  tickets: { fuellung: 'fill-koralle', zettel: true },
};

/**
 * Kennzahlen der Übersicht (Blatt V01, ADR 0055): das Regal am Eingang. Was wartet, steckt als Brief oder Zettel im Fach und
 * schaut heraus – man sieht es, bevor man liest; ein leeres Fach ist leer. Daneben, ruhiger, der Bestand der Website als
 * Zeilen. Am Telefon stehen die Fächer nebeneinander und passen ohne Wischen.
 */
export function Kennzahlen({ kacheln, titel }: { kacheln: KennzahlKachel[]; titel: string }) {
  const vorgaenge = kacheln.filter(istVorgang);
  const bestand = kacheln.filter((k) => !istVorgang(k));
  return (
    <section
      aria-label={titel}
      className={cn('grid gap-x-10 gap-y-4', vorgaenge.length > 0 && bestand.length > 0 && 'lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]')}
    >
      {vorgaenge.length ? (
        <ul className="flex gap-1.5 border-t-8 border-koralle bg-gold p-1.5 max-md:-mx-4 md:gap-3 md:p-3">
          {vorgaenge.map((k) => (
            <li key={k.schluessel} className="flex min-w-0 flex-1">
              <NextLink href={k.pfad} className="group flex w-full min-w-0 druck flex-col no-underline outline-offset-2 outline-gruen-950">
                <span
                  aria-hidden
                  className="relative block h-20 overflow-clip bg-gruen-950 shadow-[inset_0_0.75rem_1rem_var(--color-tinte)] md:h-36"
                >
                  <FachInhalt
                    anzahl={k.wert}
                    fuellung={FACH[k.schluessel]?.fuellung ?? 'fill-gruen-700'}
                    zettel={FACH[k.schluessel]?.zettel}
                  />
                </span>
                <span className="flex flex-1 flex-col bg-weiss p-2.5 text-tinte transition-colors duration-(--dauer-rueckmeldung) group-hover:bg-lampe md:p-4">
                  <span className="order-2 text-16 leading-tight font-bold break-words hyphens-auto md:text-20">{k.label} </span>
                  <span className={cn('order-1 zeit text-48 leading-none md:text-anzeige-64', k.wert === 0 && 'text-tinte-3')}>
                    {k.wert}
                  </span>
                  <span className="order-3 text-16 leading-snug text-tinte-2 max-md:sr-only"> {k.hinweis}</span>
                </span>
              </NextLink>
            </li>
          ))}
        </ul>
      ) : null}
      {bestand.length ? (
        <ul className="flex flex-col border-b-2 border-tinte">
          {bestand.map((k) => (
            <li key={k.schluessel} className="flex flex-1 border-t-2 border-tinte">
              <NextLink
                href={k.pfad}
                className="group grid min-h-16 flex-1 druck grid-cols-[4.5rem_minmax(0,1fr)_auto] items-center gap-x-3 py-2 text-tinte no-underline transition-colors duration-(--dauer-rueckmeldung) hover:bg-weiss hover:text-tinte"
              >
                <span className="col-start-2 row-start-1 flex flex-col">
                  <span className="text-20 leading-tight font-bold">{k.label} </span>
                  <span className="text-16 leading-snug text-tinte-2"> {k.hinweis}</span>
                </span>
                <span className={cn('col-start-1 row-start-1 zeit text-48 leading-none', k.wert === 0 && 'text-tinte-3')}>{k.wert}</span>
                <ArrowRight
                  aria-hidden
                  className="col-start-3 row-start-1 size-6 motion-safe:transition-transform motion-safe:duration-(--dauer-wechsel) motion-safe:group-hover:translate-x-1"
                />
              </NextLink>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
