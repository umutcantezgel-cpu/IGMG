import '@/app/gestaltung/tageslauf.css';
import { Info } from 'lucide-react';
import type { ReactNode } from 'react';
import { Achtstern } from '@/components/website/Icons';
import { DruckBand } from '@/components/website/DruckBand';
import { Gitter } from '@/components/website/ornament/Gitter';
import { GEBETE, type Gebet } from '@/lib/gebetszeiten/typen';
import type { Sprache } from '@/lib/i18n/inhalt';
import { cn } from '@/lib/utils';
import type { GebetszeitenMonat } from '@/server/queries/gebetszeiten';
import { monatsname, wochentagKurz } from './zeiten';

export type MonatsTabelleTexte = {
  titel: string;
  untertitel: string;
  berechnet: string;
  /** Marke je gerechnetem Tag in einem gemischten Monat („vorläufig“, ADR 0048) */
  vorlaeufig: string;
  ramadan: string;
  datum: string;
  /** „Heute“ an der Zeile des heutigen Tages */
  heute: string;
  namen: Record<Gebet, string>;
  /** Zeiten sind berechnet und nicht von der Gemeinde bestätigt (G-06). */
  hinweis: boolean;
};

/** Schmaler Streifen im Licht einer Gebetszeit über ihrer Spalte (Monatstabelle, Imsakiye); braucht `relative` am Kopf. */
export function Zeitglasur({ gebet }: { gebet: Gebet }) {
  return (
    <span aria-hidden data-licht={gebet} className="absolute inset-x-px top-0 h-3 bg-linear-to-r from-licht-1 to-licht-2 md:inset-x-0.5" />
  );
}

/**
 * Monatsübersicht als Rolle (ADR 0055, Muster 18; Tab Monatlich): links das haftende Schild mit dem Monatsnamen, rechts
 * eine ruhige Tabelle ohne Kasten, deren Kopf beim Rollen stehen bleibt. Heute ist die eine kräftige Zeile, der Freitag
 * trägt Achtstern und Sandton, nach dem Sonntag folgt eine starke Linie. Über jeder Spalte liegt die Glasur ihrer Zeit,
 * dieselbe wie in den Tagesbahnen (`Zeitglasur`). Ramadan-Tage mit Textmarke, Hinweis „berechnet
 * (vorläufig)“ solange die Quelle nicht bestätigt ist. Mischt ein Monat Tabellen-Tage (IGMG oder Import) mit gerechneten
 * Tagen, trägt jeder gerechnete Tag die Marke „vorläufig“ (ADR 0048). Am Telefon passen alle sieben Spalten ins Bild,
 * die Namen stehen dort senkrecht; mit großer Schrift rollt die Tabelle seitlich, der Tag bleibt stehen. Gedruckt steht jeder Monat auf einem Blatt.
 */
export function MonatsTabelle({
  monat,
  sprache,
  heute,
  texte,
  aktion,
}: {
  monat: GebetszeitenMonat;
  sprache: Sprache;
  /** Heutiges Datum (JJJJ-MM-TT, Serverdatum); im Browser zieht `GebetszeitenTabs` die Marke auf den laufenden Tag um */
  heute: string;
  texte: MonatsTabelleTexte;
  aktion?: ReactNode;
}) {
  const jeTag = monat.quelle === 'gemischt' && texte.hinweis;
  const [name, jahr] = monatsname(monat.monat, sprache).split(/\s+(?=\d{4}$)/);
  return (
    <section className="druckblatt grid break-inside-avoid grid-cols-1 items-start gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] print:gap-y-2">
      <DruckBand titel={name ?? ''} jahr={jahr} zeile={`IGMG Wetzlar · ${texte.titel.split(' – ').at(-1)}`} ton="zypresse" />
      <div className="flex min-w-0 flex-col gap-5 lg:haftet-[calc(var(--reiterzeile,0px)+1.5rem)] print:gap-2">
        <div className="@container relative isolate overflow-clip rounded-lg bg-zypresse p-6 text-weiss md:p-8 lg:min-h-[22rem] print:hidden">
          <Gitter
            art="acht"
            winkel={67.5}
            groesse={112}
            strich={2}
            className="absolute inset-0 -z-10 size-full mask-t-from-50% mask-t-to-75% text-gold/70 max-lg:hidden"
          />
          <h3 className="flex flex-col text-[clamp(2.75rem,17cqi,4.5rem)] leading-none font-bold text-weiss">
            <span>{name}</span> <span className="zeit text-gold">{jahr}</span>
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <p className="text-18 text-tinte-2">{texte.untertitel}</p>
          {texte.hinweis ? (
            <span className="inline-flex items-center gap-1.5 text-18 font-bold">
              <Info aria-hidden className="size-5 shrink-0" />
              {texte.berechnet}
            </span>
          ) : null}
        </div>
        {aktion ? <div>{aktion}</div> : null}
      </div>
      {/* Unter 23 rem (starke Vergrößerung) rollt nur die Tabelle, nicht die Seite; ein Schatten am Rand zeigt, wo es weitergeht */}
      <div role="region" aria-label={texte.titel} tabIndex={0} className="monatsrolle -mx-2 min-w-0 max-[23rem]:overflow-x-auto md:mx-0">
        <table className="w-full border-collapse text-18 md:text-20 print:[&_:is(td,th,span)]:leading-none">
          <caption className="sr-only">{texte.titel}</caption>
          <thead className="z-10 bg-papier max-[23rem]:sticky max-[23rem]:top-0 min-[23rem]:haftet-[calc(var(--reiterzeile,0px)+0px)] print:static">
            <tr className="border-b-4 border-tinte text-left align-bottom">
              <th scope="col" className="monatstag py-3 pr-1 pl-2 text-16 md:px-3 md:text-18">
                {texte.datum}
              </th>
              {GEBETE.map((g) => (
                <th key={g} scope="col" className="relative px-0.5 pt-6 pb-3 text-end text-16 md:px-3 md:text-18 print:py-1">
                  <Zeitglasur gebet={g} />
                  <span className="ml-auto inline-block max-md:rotate-180 max-md:leading-none max-md:[writing-mode:vertical-rl] gross:rotate-0 gross:[writing-mode:initial]">
                    {texte.namen[g]}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {monat.tage.map((tag) => {
              const wochentag = new Date(`${tag.datum}T12:00:00Z`).getUTCDay();
              const istHeute = tag.datum === heute;
              const freitag = wochentag === 5;
              return (
                <tr
                  key={tag.datum}
                  data-tag={tag.datum}
                  aria-current={istHeute ? 'date' : undefined}
                  className={cn(
                    'group/tag aria-[current=date]:bg-zypresse aria-[current=date]:text-weiss',
                    wochentag === 0 ? 'border-b-2 border-tinte' : 'border-b border-linie',
                    freitag && 'bg-sand',
                  )}
                >
                  <th scope="row" className="monatstag py-2.5 pr-1 pl-2 text-left font-normal md:px-3 md:py-3 print:py-0.5">
                    <span className="flex flex-wrap items-baseline gap-x-1.5 md:gap-x-4">
                      <span className="w-[1.4em] text-end zeit text-20 md:text-24 print:text-18">{Number(tag.datum.slice(8))}</span>
                      <span className={cn('text-16 group-aria-[current=date]/tag:font-bold md:text-18', freitag && 'font-bold')}>
                        {wochentagKurz(tag.datum, sprache)}
                      </span>
                      {freitag ? (
                        <Achtstern size={16} className="self-center text-kobalt group-aria-[current=date]/tag:text-gold max-md:hidden" />
                      ) : null}
                      <span className="hidden text-16 font-bold group-aria-[current=date]/tag:inline max-md:sr-only">{texte.heute}</span>
                      {tag.ramadan ? (
                        <span className="text-16 font-bold text-gruen-700 group-aria-[current=date]/tag:text-inherit">{texte.ramadan}</span>
                      ) : null}
                      {jeTag && tag.quelle === 'berechnet' ? (
                        <span className="text-16 text-tinte-2 group-aria-[current=date]/tag:text-inherit">{texte.vorlaeufig}</span>
                      ) : null}
                    </span>
                  </th>
                  {GEBETE.map((g) => (
                    <td
                      key={g}
                      className={cn(
                        'px-0.5 py-2.5 text-end text-16 tabular-nums group-aria-[current=date]/tag:font-bold md:px-3 md:py-3 md:text-20 print:py-0.5 print:text-16',
                        g === 'gunes' && 'text-tinte-2 group-aria-[current=date]/tag:text-inherit',
                      )}
                    >
                      {tag[g]}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
