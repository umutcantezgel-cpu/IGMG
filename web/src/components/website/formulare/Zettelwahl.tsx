import '@/app/gestaltung/anliegen.css';
import { Heart, Info, Lightbulb, type LucideIcon, MessageCircleWarning } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { Fehler, feldId } from '@/components/formular/Felder';
import type { MELDUNG_TYPEN } from '@/lib/validierung/formulare/meldung';

type Typ = (typeof MELDUNG_TYPEN)[number];

const ZETTEL: { typ: Typ; Zeichen: LucideIcon; neigung: string }[] = [
  { typ: 'beschwerde', Zeichen: MessageCircleWarning, neigung: '-1.5deg' },
  { typ: 'wunsch', Zeichen: Heart, neigung: '1.25deg' },
  { typ: 'vorschlag', Zeichen: Lightbulb, neigung: '-1deg' },
  { typ: 'information', Zeichen: Info, neigung: '1.75deg' },
];

/** Farbe des Streifens, für den Zettel im Kasten nach dem Absenden (wie `[data-typ]` in `anliegen.css`) */
export const STREIFEN: Record<Typ, string> = {
  beschwerde: 'var(--color-koralle)',
  wunsch: 'var(--color-gold)',
  vorschlag: 'var(--color-salbei)',
  information: 'var(--color-gruen-950)',
};

/** Worum geht es? Vier Zettel zum Aufnehmen (`anliegen.css`). Native Radioknöpfe, gleicher Feldname `typ` wie zuvor die Auswahlliste. */
export function Zettelwahl({
  label,
  pflicht,
  namen,
  wert,
  fehler,
}: {
  label: ReactNode;
  pflicht: string;
  namen: Record<Typ, string>;
  wert?: string;
  fehler?: string;
}) {
  const id = feldId('typ');
  return (
    <fieldset
      aria-describedby={fehler ? `${id}-fehler` : undefined}
      aria-invalid={fehler ? true : undefined}
      className="m-0 flex min-w-0 flex-col gap-3 border-0 p-0"
    >
      <legend className="float-left w-full p-0 font-display text-30 leading-tight font-bold">
        {label} <span className="font-text text-18 font-normal text-tinte-2">{pflicht}</span>
      </legend>
      <div className="anliegen-wahl grid grid-cols-2 gap-4 pt-4 sm:grid-cols-4">
        {ZETTEL.map(({ typ, Zeichen, neigung }, i) => (
          <label
            key={typ}
            data-taglicht
            style={{ '--neigung': neigung } as CSSProperties}
            className="anliegen-zettel block min-w-0 cursor-pointer rounded-sm outline-offset-4 has-focus-visible:outline-3 has-focus-visible:outline-gruen-700"
          >
            <span
              aria-hidden
              className={`anliegen-nadel absolute -top-3 left-1/2 z-1 size-7 -translate-x-1/2 sternform ${typ === 'beschwerde' ? 'bg-gruen-950' : 'bg-koralle'}`}
            />
            <span
              data-typ={typ}
              className="anliegen-papier relative block px-2.5 pb-7 font-display text-18 leading-tight font-bold min-[23rem]:px-3 min-[23rem]:text-20 sm:px-4 sm:pb-9"
            >
              <span className="anliegen-streifen -mx-2.5 mb-3 flex min-h-14 items-center justify-between gap-2 px-2.5 min-[23rem]:-mx-3 min-[23rem]:px-3 sm:-mx-4 sm:mb-5 sm:min-h-20 sm:px-4">
                <Zeichen aria-hidden className="size-7 sm:size-9" />
                <input
                  id={i === 0 ? id : undefined}
                  type="radio"
                  name="typ"
                  value={typ}
                  required
                  defaultChecked={wert === typ}
                  className="size-6 shrink-0 accent-gruen-700 outline-none"
                />
              </span>
              {namen[typ]}
            </span>
          </label>
        ))}
      </div>
      {fehler ? <Fehler id={id} text={fehler} /> : null}
    </fieldset>
  );
}

/** Das Blatt unter den Zetteln: Kopf im Streifen des gewählten, darunter wird geschrieben. Was gewählt ist, sagt der Radioknopf. */
export function Zettelblatt({ ohne, titel, children }: { ohne: string; titel: Record<Typ, string>; children: ReactNode }) {
  const kopf = 'flex items-center gap-3 px-4 py-3 font-display text-24 leading-tight font-bold sm:px-6';
  return (
    <div className="bg-weiss shadow-[0_1.5rem_2.5rem_-1.5rem_rgb(from_var(--color-gruen-950)_r_g_b_/_0.5)] max-sm:-mx-4">
      <div aria-hidden data-taglicht className="anliegen-kopf">
        <span className={kopf}>{ohne}</span>
        {ZETTEL.map(({ typ, Zeichen }) => (
          <span key={typ} data-typ={typ} className={`anliegen-titel anliegen-streifen ${kopf}`}>
            <Zeichen className="size-7 shrink-0" />
            {titel[typ]}
          </span>
        ))}
      </div>
      <div className="grid gap-6 px-4 pt-6 pb-8 sm:px-6">{children}</div>
    </div>
  );
}
