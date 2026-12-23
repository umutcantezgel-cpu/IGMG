import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import type { Ziel } from '@/components/website/navigation';
import { Link } from '@/i18n/link';
import { cn } from '@/lib/utils';
import { Raumbild } from './Raumbild';
import { RAUM, STATIONEN, type Station } from './stationen';

export type Stationstext = { name: string; wort: string; text: string; schau: string; mehr: { text: string; ziel: Ziel }[] };
export type Raumtexte = {
  auswahl: string;
  uebersicht: string;
  zurueck: string;
  weiter: string;
  schau: string;
  von: (nr: number) => string;
  stationen: Record<Station, Stationstext>;
};

/** Kamera je Station: `:has()` am Raum setzt Mitte und Nähe der Bühne (`gestaltung/raum.css`) */
const KAMERA = STATIONEN.map(({ id, x, y, naehe }) => {
  const an = `.raum:has([value='${id}']:checked)`;
  return `${an} .raum-buehne{--x:${x};--y:${y};--naehe:${naehe}}${an} [data-tafel='${id}']{display:block}${an} [data-station='${id}']{opacity:0}`;
}).join('');

const PFEIL =
  'inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-pill border-2 border-tinte text-18 font-bold whitespace-nowrap transition-colors duration-(--dauer-rueckmeldung) hover:bg-tinte hover:text-papier';
const NAME = 'raum-station';
const feld = (id: string) => `raum-${id}`;

/**
 * Der Gebetsraum zum Umschauen: Bühne mit Kamera, darunter die Stationen als Auswahlfelder (Pfeiltasten fahren die Kamera),
 * daneben die Tafel der gewählten Station. Ohne Browser-Code; die Sterne auf den Dingen und die Pfeile in der Tafel sind
 * Beschriftungen derselben Felder.
 */
export function Raum({ texte, oben, unten }: { texte: Raumtexte; oben?: ReactNode; unten?: ReactNode }) {
  const name = (i: number) => (STATIONEN[i] ? texte.stationen[STATIONEN[i].id].name : texte.uebersicht);
  const id = (i: number) => feld(STATIONEN[i]?.id ?? 'raum');
  return (
    <div className="raum relative isolate">
      <style href="raum-kamera" precedence="default">
        {KAMERA}
      </style>
      {oben}
      <div id="innen" data-druckbild="raum" className="raum-buehne relative overflow-clip bg-gruen-950">
        <div className="raum-welt">
          <Raumbild className="block size-full" />
          {STATIONEN.map((s, i) => (
            <label
              key={s.id}
              htmlFor={feld(s.id)}
              data-station={s.id}
              aria-hidden="true"
              className="raum-stern group/stern grid size-12 cursor-pointer place-items-center"
              style={{ left: `${(s.stern[0] / RAUM.b) * 100}%`, top: `${(s.stern[1] / RAUM.h) * 100}%` } as CSSProperties}
            >
              <span className="raum-marke grid size-9 place-items-center bg-gruen-950 sternform">
                <span className="size-6 bg-gold transition-colors duration-(--dauer-rueckmeldung) sternform group-hover/stern:bg-weiss print:hidden" />
                <span className="hidden print:block">{i + 1}</span>
              </span>
              <span className="raum-schild pointer-events-none absolute top-full rounded-sm bg-gruen-950 px-2.5 py-1 text-16 font-bold whitespace-nowrap text-weiss">
                {texte.stationen[s.id].name}
              </span>
            </label>
          ))}
        </div>
      </div>
      <fieldset className="raum-leiste relative z-10 min-w-0 bg-gruen-950 text-weiss print:hidden" data-dunkel="">
        <legend className="sr-only">{texte.auswahl}</legend>
        <div className="mx-auto flex max-w-(--container-inhalt) snap-x scroll-px-4 gap-x-1 overflow-x-auto px-4 md:px-8 lg:flex-wrap lg:justify-center lg:overflow-visible">
          {[null, ...STATIONEN].map((s) => {
            const wert = s?.id ?? 'raum';
            return (
              <label
                key={wert}
                className="group/feld relative flex min-h-14 shrink-0 cursor-pointer snap-start items-center gap-2.5 px-3 text-18 font-bold whitespace-nowrap transition-colors duration-(--dauer-rueckmeldung) hover:bg-gruen-800 has-checked:bg-gold has-checked:text-tinte has-focus-visible:outline-3 has-focus-visible:-outline-offset-3 has-focus-visible:outline-weiss lg:min-h-16"
              >
                <input
                  type="radio"
                  name={NAME}
                  id={feld(wert)}
                  value={wert}
                  defaultChecked={!s}
                  aria-label={s ? texte.stationen[s.id].name : texte.uebersicht}
                  className="sr-only"
                />
                <span aria-hidden className="size-3 shrink-0 bg-gold sternform group-has-checked/feld:bg-tinte" />
                {s ? texte.stationen[s.id].name : texte.uebersicht}
              </label>
            );
          })}
        </div>
      </fieldset>
      <div aria-live="polite" className="raum-tafeln print:hidden">
        {STATIONEN.map((s, i) => {
          const t = texte.stationen[s.id];
          return (
            <article key={s.id} data-tafel={s.id} aria-labelledby={`tafel-${s.id}`} className="raum-tafel bg-papier text-tinte">
              <p className="text-16 font-bold text-tinte-2">{texte.von(i + 1)}</p>
              <h2 id={`tafel-${s.id}`} className="mt-1 font-display text-36 leading-none font-bold text-balance">
                {t.name}
              </h2>
              <p lang="tr" className="mt-1.5 text-18 font-bold text-gruen-700">
                {t.wort}
              </p>
              <p className="mt-4 text-18 leading-relaxed text-pretty">{t.text}</p>
              <p className="mt-4 border-t-2 border-tinte pt-3 text-18 leading-relaxed text-pretty">
                <strong className="font-bold">{texte.schau}</strong> {t.schau}
              </p>
              {t.mehr.map((m) => (
                <Link key={m.text} href={m.ziel} className="mt-2 flex min-h-12 w-fit items-center gap-2 text-18 font-bold">
                  {m.text}
                  <ArrowRight aria-hidden className="size-5" />
                </Link>
              ))}
              <div aria-hidden className="mt-4 flex justify-between gap-2 print:hidden">
                <label htmlFor={id(i - 1)} title={`${texte.zurueck}: ${name(i - 1)}`} className={cn(PFEIL, 'w-14 justify-center')}>
                  <ArrowLeft className="size-5" />
                </label>
                <label htmlFor={id(i + 1)} title={texte.weiter} className={cn(PFEIL, 'px-5')}>
                  {name(i + 1)}
                  <ArrowRight className="size-5" />
                </label>
              </div>
            </article>
          );
        })}
      </div>
      {unten}
    </div>
  );
}
