import { X } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { datumText, localeFuer, wochentagKurz } from '@/lib/lernen/ansicht';
import { tagPlus, wochentag } from '@/lib/lernen/termine';
import { cn } from '@/lib/utils';
import { blattdatum } from './Tagesblatt';

export type Wochentermin = {
  id: string;
  datum: string;
  beginn: string | null;
  zeit: string;
  ausgefallen: boolean;
  /** Eingeplante Stufen, am Rechner schon im Feld zu lesen */
  geplant: { id: string; titel: string; lang?: string }[];
  /** Inhalt des Blatts, das ein Tipp auf den Tag abreißt */
  blatt: ReactNode;
};

const montag = (datum: string) => tagPlus(datum, -((wochentag(datum) + 6) % 7));
/** Jeder Unterrichtstag der Woche behält seine Farbe: So stehen die Wochen wie Streifen eines Kelims untereinander. */
const GLASUR = ['bg-zypresse', 'bg-salbei', 'bg-gruen-950'];

/** Woche ab ihrem Montag: „21.–27. Dezember“ */
export function wochenText(mo: string, sprache: string): string {
  const d = (x: string) => new Date(`${x}T12:00:00Z`);
  return new Intl.DateTimeFormat(localeFuer(sprache), { day: 'numeric', month: 'long', timeZone: 'UTC' }).formatRange(
    d(mo),
    d(tagPlus(mo, 6)),
  );
}

/**
 * Nächste Termine einer Gruppe als Wochenbänder: je Woche ein Streifen aus sieben Tagen, Unterrichtstage breit und glasiert, freie
 * Tage schmal. Ein Tipp auf den Tag reißt sein Blatt ab (natives `popover`): Erst dort stehen Planung und „Ausfallen lassen“.
 */
export function Terminwochen({
  heute,
  termine,
  sprache,
  texte,
}: {
  heute: string;
  termine: Wochentermin[];
  sprache: string;
  texte: { ausgefallen: string; schliessen: string };
}) {
  const wochen = [...new Set(termine.map((x) => montag(x.datum)))];
  const unterrichtstage = [...new Set(termine.map((x) => (wochentag(x.datum) + 6) % 7))].sort();
  const naechster = termine.find((x) => !x.ausgefallen)?.id;
  return (
    <>
      <ol className="flex flex-col gap-4">
        {wochen.map((mo) => {
          const tage = Array.from({ length: 7 }, (_, i) => tagPlus(mo, i)).map((datum, i) => ({
            datum,
            glasur: GLASUR[unterrichtstage.indexOf(i) % GLASUR.length],
            termine: termine.filter((x) => x.datum === datum),
          }));
          return (
            <li key={mo}>
              <p className="mb-1.5 text-16 font-bold text-tinte-2 tabular-nums">{wochenText(mo, sprache)}</p>
              <ol
                className="wochenleiste"
                style={
                  { '--spalten': tage.map((x) => (x.termine.length ? 'minmax(3rem,4fr)' : 'minmax(0,1fr)')).join(' ') } as CSSProperties
                }
              >
                {tage.map((tag) =>
                  tag.termine.length ? (
                    <li key={tag.datum} className="flex min-w-0 flex-col gap-1">
                      {tag.termine.map((x) => (
                        <button
                          key={x.id}
                          type="button"
                          popoverTarget={`termin-${x.id}`}
                          aria-haspopup="dialog"
                          data-naechster={x.id === naechster || undefined}
                          className={cn('tagfeld', x.ausgefallen ? 'tagfeld-aus' : cn(tag.glasur, 'text-weiss'))}
                        >
                          <span className="sr-only">
                            {datumText(x.datum, sprache, 'tag')}, {x.zeit}
                            {x.ausgefallen ? `, ${texte.ausgefallen}` : ''}
                          </span>
                          <span aria-hidden className="flex items-baseline gap-1.5">
                            <span className={cn('zeit text-30 leading-none xl:text-36', x.ausgefallen && 'line-through')}>
                              {Number(x.datum.slice(8, 10))}
                            </span>
                            <span className="text-16 font-bold">{wochentagKurz(x.datum, sprache)}</span>
                          </span>
                          <span aria-hidden className="text-16 leading-tight">
                            {x.ausgefallen ? <b>{texte.ausgefallen}</b> : x.beginn}
                          </span>
                          {x.geplant[0] && !x.ausgefallen ? (
                            <span aria-hidden lang={x.geplant[0].lang} className="line-clamp-2 text-16 leading-tight max-xl:hidden">
                              {x.geplant.map((g) => g.titel).join(', ')}
                            </span>
                          ) : null}
                        </button>
                      ))}
                    </li>
                  ) : (
                    <li
                      key={tag.datum}
                      aria-hidden
                      data-tag={tag.datum < heute ? 'vorbei' : tag.datum === heute ? 'heute' : 'frei'}
                      className="ruhetag"
                    >
                      {Number(tag.datum.slice(8, 10))}
                    </li>
                  ),
                )}
              </ol>
            </li>
          );
        })}
      </ol>
      {termine.map((x) => {
        const { tag, wochentag: name, monat } = blattdatum(x.datum, sprache);
        return (
          <div
            key={x.id}
            id={`termin-${x.id}`}
            popover="auto"
            role="dialog"
            aria-labelledby={`termin-${x.id}-titel`}
            className="tageszettel"
          >
            <div className="flex items-center justify-between gap-3 bg-koralle py-1 ps-5 pe-1.5 text-weiss">
              <h3 id={`termin-${x.id}-titel`} className="font-display text-24 font-bold">
                {name}
                <span className="sr-only">, {datumText(x.datum, sprache, 'tag')}</span>
              </h3>
              <span className="ms-auto font-display text-18 font-bold">{monat}</span>
              <button
                type="button"
                popoverTarget={`termin-${x.id}`}
                popoverTargetAction="hide"
                className="grid size-12 shrink-0 cursor-pointer place-items-center rounded-pill outline-weiss hover:bg-weiss/20"
              >
                <X aria-hidden className="size-6" />
                <span className="sr-only">{texte.schliessen}</span>
              </button>
            </div>
            <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 p-5">
              <span aria-hidden className="zeit text-anzeige-96 leading-[0.8] text-koralle">
                {tag}
              </span>
              <div className="flex min-w-0 flex-col gap-3">
                {x.zeit ? <p className="zeit text-30 leading-none">{x.zeit}</p> : null}
                {x.blatt}
              </div>
            </div>
          </div>
        );
      })}
    </>
  );
}
