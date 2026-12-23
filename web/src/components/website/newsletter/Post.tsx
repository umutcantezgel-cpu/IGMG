import '@/app/gestaltung/kontakt.css';
import '@/app/gestaltung/post.css';
import type { ReactNode } from 'react';
import { Fehler, feldId } from '@/components/formular/Felder';
import { Ding, dingFormen, type DingName } from '@/components/website/ornament/Dinge';
import { stern } from '@/lib/ornament/stern';
import { cn } from '@/lib/utils';
import { THEMEN } from '@/lib/validierung/formulare/newsletter';

type Sprache = 'de' | 'tr' | 'en';
type Thema = (typeof THEMEN)[number];

/** Farbe der Umschlagklappe je Sprache, wie die drei Briefe im Seitenkopf (`Zierden.tsx`) */
const KLAPPE: Record<Sprache, string> = { de: 'fill-koralle', tr: 'fill-gold', en: 'fill-salbei' };
const SCHRIFT: Record<Sprache, string> = { de: 'fill-weiss', tr: 'fill-(--tag-tinte)', en: 'fill-weiss' };
/** Markenbild je Thema aus dem Bilderschatz */
const MARKE: Record<Thema, DingName> = { allgemein: 'tuer', veranstaltungen: 'zelt', bildung: 'buch', ramadan: 'laterne' };

function Feldsatz({
  name,
  label,
  hinweis,
  fehler,
  children,
}: {
  name: string;
  label: ReactNode;
  hinweis?: ReactNode;
  fehler?: string;
  children: ReactNode;
}) {
  const id = feldId(name);
  const beschreibung = [hinweis ? `${id}-hinweis` : null, fehler ? `${id}-fehler` : null].filter(Boolean).join(' ') || undefined;
  return (
    <fieldset
      aria-describedby={beschreibung}
      aria-invalid={fehler ? true : undefined}
      className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0"
    >
      <legend className="mb-2 p-0 text-18 font-bold">{label}</legend>
      {hinweis ? (
        <p id={`${id}-hinweis`} className="mb-1 max-w-text text-16 text-tinte-2">
          {hinweis}
        </p>
      ) : null}
      {children}
      {fehler ? <Fehler id={id} text={fehler} /> : null}
    </fieldset>
  );
}

/** Ein Umschlag: Klappe zu; gewählt schlägt sie auf, und der Brief schaut heraus (`post.css`). Zeichenfläche 160 × 150. */
function Umschlagbild({ sprache }: { sprache: Sprache }) {
  return (
    <svg viewBox="0 0 160 150" aria-hidden="true" className="post-umschlag h-auto w-full max-w-40 overflow-visible">
      <path d="M12 60H148V142H12Z" className="fill-(--tag-tinte)/20" transform="translate(-5 5)" />
      {/* Innenseite und offene Klappe liegen hinter dem Brief */}
      <path d="M12 60H148V100H12Z" className="fill-gruen-950" />
      <path d="M12 60L80 6L148 60Z" className={cn('post-klappe-offen', KLAPPE[sprache])} />
      <g className="post-brief">
        <path d="M26 62H134V136H26Z" className="fill-lampe" />
        <text x="80" y="92" textAnchor="middle" fontSize="28" className="fill-(--tag-tinte) font-display font-bold">
          {sprache.toUpperCase()}
        </text>
        <path d="M44 106H116M44 118H98" strokeWidth="4" strokeLinecap="round" className="stroke-salbei" />
      </g>
      <path d="M12 60L80 112L148 60V142H12Z" className="fill-(--tag-weiss)" />
      <path d="M12 142L68 103M148 142L92 103" fill="none" strokeWidth="1.5" className="stroke-(--tag-tinte)/25" />
      <g className="post-klappe-zu">
        <path d="M12 60H148L84 114C82 116 78 116 76 114Z" className={KLAPPE[sprache]} />
        <text x="80" y="84" textAnchor="middle" fontSize="20" className={cn('font-display font-bold', SCHRIFT[sprache])}>
          {sprache.toUpperCase()}
        </text>
        <path d={stern(8, 13, 9.4)} transform="translate(80 112)" className="fill-gruen-950" />
      </g>
    </svg>
  );
}

/** Sprache der E-Mails: drei Umschläge, der gewählte steht offen. Native Radioknöpfe, die Zeichnung ist Schmuck. */
export function SprachUmschlaege({
  label,
  wert,
  fehler,
  namen,
}: {
  label: ReactNode;
  wert: string;
  fehler?: string;
  namen: Record<Sprache, string>;
}) {
  return (
    <Feldsatz name="mailSprache" label={label} fehler={fehler}>
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {(['de', 'tr', 'en'] as const).map((s, i) => (
          <label
            key={s}
            className="post-sprache relative flex min-w-0 cursor-pointer flex-col items-center justify-end gap-2 rounded-md border-2 border-rand bg-sand px-2 pt-4 pb-3 transition-colors duration-(--dauer-rueckmeldung) hover:border-tinte has-checked:border-gruen-950 has-checked:bg-gruen-100 motion-reduce:transition-none sm:px-4"
          >
            <Umschlagbild sprache={s} />
            <span className="flex items-center justify-center gap-x-2.5 gap-y-1 max-sm:flex-col">
              <input
                id={i === 0 ? feldId('mailSprache') : undefined}
                type="radio"
                name="mailSprache"
                value={s}
                defaultChecked={wert === s}
                className="size-6 shrink-0 accent-gruen-700"
              />
              <strong className="text-18 leading-snug sm:text-20">{namen[s]}</strong>
            </span>
          </label>
        ))}
      </div>
    </Feldsatz>
  );
}

/** Stempelabdruck: zwei Ringe, Stern und Wellen; setzt sich, sobald die Marke gewählt ist */
function Stempel({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 64" aria-hidden="true" className={cn('post-stempel', className)}>
      <g fill="none" strokeWidth="3.5" className="stroke-lampe">
        <circle cx="32" cy="32" r="28" />
        <circle cx="32" cy="32" r="20" strokeWidth="1.5" />
        <path d="M64 16q7-6 14 0t14 0 14 0 14 0M66 27q7-6 14 0t14 0 14 0 12 0M66 38q7-6 14 0t14 0 14 0 12 0M64 49q7-6 14 0t14 0 14 0 14 0" />
      </g>
      <path d={stern(8, 13, 9)} transform="translate(32 32)" className="fill-lampe" />
    </svg>
  );
}

function Marke({ thema, className }: { thema: Thema; className?: string }) {
  return (
    <span aria-hidden className={cn('post-marke block shrink-0', className)}>
      <span className="briefmarke block size-full bg-(--tag-weiss) p-2">
        <span className={cn('flex size-full items-end justify-center overflow-clip', dingFormen(MARKE[thema]).grund)}>
          <Ding name={MARKE[thema]} className="h-auto w-[86%]" />
        </span>
      </span>
    </span>
  );
}

/** Themen als Briefmarken: Wer eine wählt, sieht den Stempel darauf fallen. Native Kästchen, die Marke ist Schmuck. */
export function ThemenMarken({
  label,
  hinweis,
  wert,
  fehler,
  texte,
}: {
  label: ReactNode;
  hinweis: ReactNode;
  wert: readonly string[];
  fehler?: string;
  texte: Record<Thema, { titel: string; text: string }>;
}) {
  return (
    <Feldsatz name="themen" label={label} hinweis={hinweis} fehler={fehler}>
      <div className="grid gap-3 sm:grid-cols-2">
        {THEMEN.map((thema, i) => (
          <label
            key={thema}
            className="post-thema relative flex min-h-16 cursor-pointer items-center gap-4 rounded-md border-2 border-rand bg-weiss py-3 pr-4 pl-3 transition-colors duration-(--dauer-rueckmeldung) hover:border-tinte has-checked:border-gruen-950 has-checked:bg-gruen-100 motion-reduce:transition-none"
          >
            <span className="relative shrink-0">
              <Marke thema={thema} className="h-24 w-20" />
              <Stempel className="absolute -bottom-1 -left-3 w-23" />
            </span>
            <span className="flex min-w-0 flex-1 flex-col leading-snug">
              <strong className="text-20">{texte[thema].titel}</strong>
              <span className="text-16 text-tinte-2">{texte[thema].text}</span>
            </span>
            <input
              id={i === 0 ? feldId('themen') : undefined}
              type="checkbox"
              name="themen"
              value={thema}
              defaultChecked={wert.includes(thema)}
              className="size-6 shrink-0 accent-gruen-700"
            />
          </label>
        ))}
      </div>
    </Feldsatz>
  );
}

/**
 * Der Umschlag neben dem Formular (ab lg): Er füllt sich beim Ausfüllen – jedes gewählte Thema klebt eine Marke darauf, die
 * Sprache steht im Stempel, und mit gültiger Adresse sind die Zeilen beschrieben. Nur CSS (`.post:has(…)`, post.css), keine Angabe
 * wird kopiert. `fertig`: gestempelt, in der Erfolgsansicht. Dekorativ.
 */
export function Postumschlag({ absender, fertig = false, className }: { absender: string; fertig?: boolean; className?: string }) {
  return (
    <div aria-hidden data-taglicht className={cn('post-blatt relative', className)} data-fertig={fertig ? '' : undefined}>
      <div className="post-rand">
        <div className="relative grid aspect-7/5 grid-cols-[1fr_auto] gap-4 bg-(--tag-weiss) p-5 text-(--tag-tinte)">
          <span className="self-start font-display text-18 leading-tight font-bold">{absender}</span>
          <span className="grid grid-cols-2 gap-1.5 self-start">
            {THEMEN.map((thema) => (
              <span key={thema} className="post-platz relative h-18 w-15" data-thema={thema}>
                <Marke thema={thema} className="absolute inset-0" />
              </span>
            ))}
          </span>
          <span className="post-adresse col-span-2 flex w-3/5 flex-col gap-3 self-end pb-1">
            <span />
            <span />
            <span />
          </span>
          <span className={cn('post-poststempel absolute', fertig ? 'top-1/3 left-[18%]' : 'top-1/3 left-1/3')}>
            <svg viewBox="0 0 100 100" className="size-24">
              <g fill="none" strokeWidth="3" className="stroke-(--tag-tinte)">
                <circle cx="50" cy="50" r="46" />
                <circle cx="50" cy="50" r="33" strokeWidth="1.5" />
              </g>
              {fertig ? <path d={stern(8, 22, 15.5)} transform="translate(50 50)" className="fill-(--tag-tinte)" /> : null}
              {(['de', 'tr', 'en'] as const).map((s) => (
                <text
                  key={s}
                  x="50"
                  y="60"
                  textAnchor="middle"
                  fontSize="28"
                  className="post-sprachzeichen fill-(--tag-tinte) font-display font-bold"
                  data-sprache={s}
                >
                  {s.toUpperCase()}
                </text>
              ))}
            </svg>
          </span>
        </div>
      </div>
    </div>
  );
}
