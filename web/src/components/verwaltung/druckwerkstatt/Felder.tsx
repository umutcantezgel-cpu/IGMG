import { type InputHTMLAttributes, type ReactNode, useId } from 'react';
import { BUNT, type Farbwahl, GLASUREN } from '@/lib/druckwerkstatt/angaben';
import { stern } from '@/lib/ornament/stern';
import { cn } from '@/lib/utils';

const STERN = stern(8, 17, 17 * 0.7654);
export const FELD = 'min-h-12 w-full min-w-0 rounded-md border-2 border-rand bg-weiss px-4 text-18';
export const KNOPF =
  'inline-flex min-h-12 druck cursor-pointer items-center justify-center gap-2.5 rounded-pill px-5 text-18 font-bold transition duration-(--dauer-rueckmeldung) disabled:cursor-default disabled:opacity-50';
export const KNOPF_LINIE = cn(KNOPF, 'border-2 border-tinte enabled:hover:bg-tinte enabled:hover:text-weiss');

/** Abschnitt der Eingaben: 2-px-Linie, Überschrift, Felder */
export function Gruppe({ titel, children }: { titel: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0 border-t-2 border-tinte pt-4">
      <legend className="float-left mb-3 w-full font-display text-20 font-bold">{titel}</legend>
      <div className="clear-both flex flex-col gap-5">{children}</div>
    </fieldset>
  );
}

export function Textfeld({
  label,
  wert,
  setze,
  hinweis,
  mehrzeilig,
  className,
  ...rest
}: {
  label: string;
  wert: string;
  setze: (w: string) => void;
  hinweis?: string;
  /** Zeilen des Felds; ohne Angabe ein einzeiliges Feld */
  mehrzeilig?: number;
  className?: string;
} & Pick<InputHTMLAttributes<HTMLInputElement>, 'type' | 'maxLength' | 'placeholder' | 'lang' | 'dir' | 'min' | 'max' | 'inputMode'>) {
  const id = useId();
  const { type = 'text', inputMode, min, max, ...gemein } = rest;
  const alle = {
    ...gemein,
    id,
    value: wert,
    // Namen und Adressen sollen nicht aus dem Speicher des Browsers vorgeschlagen werden
    autoComplete: 'off',
    'aria-describedby': hinweis ? `${id}-hinweis` : undefined,
  };
  return (
    <div className={cn('flex min-w-0 flex-col gap-1.5', className)}>
      <label htmlFor={id} className="font-bold">
        {label}
      </label>
      {mehrzeilig ? (
        <textarea
          {...alle}
          rows={mehrzeilig}
          onChange={(e) => setze(e.target.value)}
          className={cn(FELD, 'resize-y py-2.5 leading-snug')}
        />
      ) : (
        <input {...alle} type={type} inputMode={inputMode} min={min} max={max} onChange={(e) => setze(e.target.value)} className={FELD} />
      )}
      {hinweis ? (
        <p id={`${id}-hinweis`} className="text-16 text-pretty text-tinte-2">
          {hinweis}
        </p>
      ) : null}
    </div>
  );
}

/** Wenige Möglichkeiten nebeneinander; die gewählte trägt einen Balken in Koralle */
export function Wahl<W extends string>({
  label,
  werte,
  namen,
  aktuell,
  waehle,
  zeichen,
  raster,
}: {
  label: string;
  werte: readonly W[];
  namen: Record<W, string>;
  aktuell: W;
  waehle: (w: W) => void;
  zeichen?: (w: W) => ReactNode;
  raster?: string;
}) {
  const id = useId();
  return (
    <div role="radiogroup" aria-labelledby={id} className="flex min-w-0 flex-col gap-1">
      <span id={id} className="font-bold">
        {label}
      </span>
      <div className={cn(raster ? 'grid' : 'flex flex-wrap', 'gap-x-4 gap-y-1', raster)}>
        {werte.map((w) => (
          <label
            key={w}
            className={cn(
              'group/wahl relative flex min-h-12 min-w-0 cursor-pointer flex-col justify-end gap-2 border-b-6 border-linie pb-1.5 leading-tight font-bold transition-colors duration-(--dauer-rueckmeldung) hover:border-rand has-checked:border-koralle has-focus-visible:outline-3 has-focus-visible:outline-offset-2',
              zeichen ? 'text-center text-16' : 'text-18',
            )}
          >
            <input type="radio" name={id} checked={aktuell === w} onChange={() => waehle(w)} className="sr-only" />
            {zeichen?.(w)}
            {namen[w]}
          </label>
        ))}
      </div>
    </div>
  );
}

const GLASURNAMEN = Object.keys(GLASUREN) as (keyof typeof GLASUREN)[];

/** Farbwahl als glasierte Platten; `bunt` nur, wo jedes Stück eine eigene Farbe haben kann */
export function Farbe<W extends Farbwahl>({
  label,
  bunt = false,
  namen,
  aktuell,
  waehle,
}: {
  label: string;
  bunt?: boolean;
  namen: Record<Farbwahl, string>;
  aktuell: W;
  waehle: (w: W) => void;
}) {
  return (
    <Wahl
      label={label}
      werte={(bunt ? ['bunt', ...GLASURNAMEN] : GLASURNAMEN) as W[]}
      namen={namen as Record<W, string>}
      aktuell={aktuell}
      waehle={waehle}
      raster={bunt ? 'grid-cols-4 sm:grid-cols-7 xl:grid-cols-4' : 'grid-cols-3 sm:grid-cols-6'}
      zeichen={(g) => (
        <span aria-hidden data-taglicht className="relative flex h-12 w-full overflow-clip">
          {(g === 'bunt' ? BUNT : [g as keyof typeof GLASUREN]).map((f) => (
            <span key={f} className="grow" style={{ backgroundColor: `var(--color-${GLASUREN[f].grund})` }} />
          ))}
          <svg viewBox="-20 -20 40 40" className="absolute inset-0 m-auto size-9">
            <path d={STERN} fill={g === 'bunt' ? 'var(--color-papier)' : `var(--color-${GLASUREN[g as keyof typeof GLASUREN].akzent})`} />
          </svg>
        </span>
      )}
    />
  );
}

export function Schalter({ label, an, setze }: { label: string; an: boolean; setze: (an: boolean) => void }) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center gap-3 font-bold">
      <input type="checkbox" checked={an} onChange={(e) => setze(e.target.checked)} className="size-6 shrink-0 accent-gruen-700" />
      {label}
    </label>
  );
}

/** Fertige Texte zum Antippen */
export function Vorschlaege({ label, texte, waehle }: { label: string; texte: readonly string[]; waehle: (i: number) => void }) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className="flex min-w-0 flex-col gap-2">
      <span id={id} className="font-bold">
        {label}
      </span>
      <div className="flex flex-wrap gap-2">
        {texte.map((t, i) => (
          <button
            key={t}
            type="button"
            onClick={() => waehle(i)}
            className={cn(KNOPF_LINIE, 'border-rand px-4 enabled:hover:border-tinte')}
          >
            {t}
          </button>
        ))}
      </div>
    </div>
  );
}
