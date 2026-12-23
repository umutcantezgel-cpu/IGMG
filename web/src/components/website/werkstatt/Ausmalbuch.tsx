'use client';

import '@/app/gestaltung/werkstatt.css';
import { Check, Printer } from 'lucide-react';
import { type CSSProperties, type ReactNode, useEffect, useId, useMemo, useState } from 'react';
import { flushSync } from 'react-dom';
import glyphen from '@/lib/elifbe/glyphen.json';
import {
  BLATT,
  BUCHSTABENFELD,
  buchstabenblatt,
  type Malblatt,
  malblatt,
  type Motiv,
  MOTIVE,
  STRICH,
  type Stufe,
  STUFEN,
} from '@/lib/ornament/ausmalbuch';
import { stern } from '@/lib/ornament/stern';
import { type Glasur, GLASUREN } from '@/lib/ornament/werkstatt';
import { Gruppe } from './Gruppe';
import { type KlassenTexte, Klassenwand } from './Klassenwand';
import type { Wand } from './teile';

export type AusmalTexte = {
  stufe: string;
  stufen: Record<Stufe, string>;
  alter: Record<Stufe, string>;
  blaetter: string;
  motive: Record<Motiv, string>;
  /** „Buchstabe {name}“ */
  buchstabe: string;
  buchstaben: string;
  buchstabenText: string;
  alle: string;
  keine: string;
  /** Namen aller Buchstaben in der Reihenfolge des Elifbe */
  namen: readonly { slug: string; name: string }[];
  gewaehltEins: string;
  /** „{zahl} Blätter“ */
  gewaehlt: string;
  leer: string;
  drucken: string;
  name: string;
  marke: string;
  klasse: KlassenTexte;
};

type Glyphe = { rumpf: string; punkte: string[]; box: number[] };
const GLYPHEN = glyphen.glyphen as Record<string, Glyphe>;
const LEGENDENSTERN = stern(8, 6, 4.4);

/** Buchstabe in ein Feld gesetzt: Umriss mittig, so groß wie möglich */
function lage(slug: string, x: number, y: number, breite: number, hoehe: number) {
  const [x0 = 0, y0 = 0, x1 = 1, y1 = 1] = GLYPHEN[slug]?.box ?? [];
  const s = Math.min(breite / (x1 - x0), hoehe / (y1 - y0));
  return { s, transform: `translate(${x - ((x0 + x1) / 2) * s} ${y - ((y0 + y1) / 2) * s}) scale(${s})` };
}

/**
 * Ausmalbuch: Blätter antippen, drucken, losmalen. Ein ausgewähltes Blatt zeigt sich in den Farben der eigenen Wand, gedruckt
 * werden nur die Linien – und nur, was ausgewählt ist (`.malblatt` in gestaltung/werkstatt.css). Lädt erst in der Nähe.
 */
export function Ausmalbuch({
  wand,
  texte,
  glasuren,
  wegBuchstaben,
}: {
  wand: Wand;
  texte: AusmalTexte;
  glasuren: Record<Glasur, string>;
  wegBuchstaben: ReactNode;
}) {
  const id = useId();
  const [stufe, setStufe] = useState<Stufe>('mittel');
  const [motive, setMotive] = useState<readonly Motiv[]>(['wand']);
  const [buchstaben, setBuchstaben] = useState<readonly string[]>([]);
  /** Der Buchstabe, dessen Blatt auf dem Tisch liegt */
  const [vorn, setVorn] = useState('be');
  const blaetter = useMemo(() => MOTIVE.map((m) => [m, malblatt(m, wand, stufe)] as const), [wand, stufe]);
  const fuerBuchstaben = useMemo(() => buchstabenblatt(wand, stufe), [wand, stufe]);
  const name = (slug: string) => texte.namen.find((n) => n.slug === slug)?.name ?? slug;
  const zahl = motive.length + buchstaben.length;
  const alle = buchstaben.length === texte.namen.length;

  /** Gedruckt wird gerade die Klassenwand. Der erste Griff danach räumt sie weg, dann drucken wieder die Blätter von oben. */
  const [wanddruck, setWanddruck] = useState(false);
  useEffect(() => {
    if (!wanddruck) return;
    const raeume = () => flushSync(() => setWanddruck(false));
    const ereignisse = ['pointerdown', 'keydown'] as const;
    for (const e of ereignisse) window.addEventListener(e, raeume, { capture: true, once: true });
    return () => {
      for (const e of ereignisse) window.removeEventListener(e, raeume, { capture: true });
    };
  }, [wanddruck]);

  const waehle = (m: Motiv) =>
    setMotive((l) => (l.includes(m) ? l.filter((x) => x !== m) : MOTIVE.filter((x) => x === m || l.includes(x))));
  const waehleBuchstabe = (slug: string) => {
    setVorn(slug);
    setBuchstaben((l) =>
      l.includes(slug) ? l.filter((x) => x !== slug) : texte.namen.flatMap((n) => (n.slug === slug || l.includes(n.slug) ? [n.slug] : [])),
    );
  };

  return (
    <>
      <div className="malbuch flex flex-col gap-8 md:gap-12">
        <Gruppe titel={texte.stufe}>
          <div className="grid grid-cols-3 gap-2">
            {STUFEN.map((s) => (
              <label
                key={s}
                className="flex min-h-14 cursor-pointer items-center gap-x-4 gap-y-2 rounded-md px-4 py-2 transition-colors duration-(--dauer-rueckmeldung) hover:bg-papier/50 has-checked:bg-papier has-focus-visible:outline-3 max-sm:flex-col max-sm:px-1 max-sm:text-center"
              >
                <input type="radio" name={`${id}-stufe`} checked={stufe === s} onChange={() => setStufe(s)} className="sr-only" />
                <svg
                  viewBox="-24 -24 48 48"
                  aria-hidden="true"
                  className="size-12 shrink-0 stroke-current"
                  fill="none"
                  strokeLinejoin="round"
                >
                  <path d={stern(8, 21, 15.5)} strokeWidth={STRICH[s] * 3.4} />
                  {s === 'grob' ? null : <path d={stern(8, 12, 9, -67.5)} strokeWidth={STRICH[s] * 3} />}
                  {s === 'fein' ? <path d={stern(8, 6, 4.4)} strokeWidth={STRICH[s] * 3} /> : null}
                </svg>
                <span className="flex flex-col leading-tight">
                  <span className="text-20 font-bold">{texte.stufen[s]}</span>
                  <span className="text-16">{texte.alter[s]}</span>
                </span>
              </label>
            ))}
          </div>
        </Gruppe>

        <div
          className="grid grid-cols-2 items-start gap-x-4 gap-y-6 md:grid-cols-3 md:gap-x-8 md:gap-y-10 lg:grid-cols-4"
          role="group"
          aria-label={texte.blaetter}
        >
          {blaetter.map(([m, b]) => (
            <Blatt key={m} titel={texte.motive[m]} gewaehlt={motive.includes(m)} beiWahl={() => waehle(m)} nurSchirm={wanddruck}>
              <Bild blatt={b} stufe={stufe} glasuren={glasuren} texte={texte} />
            </Blatt>
          ))}
          <Blatt
            titel={texte.buchstabe.replace('{name}', name(vorn))}
            gewaehlt={buchstaben.includes(vorn)}
            beiWahl={() => waehleBuchstabe(vorn)}
            nurSchirm
          >
            <Bild blatt={fuerBuchstaben} stufe={stufe} glasuren={glasuren} texte={texte}>
              <Buchstabe slug={vorn} name={name(vorn)} stufe={stufe} />
            </Bild>
          </Blatt>
          {/* Ausgewählte Buchstaben in der Reihenfolge des Elifbe: nur auf Papier */}
          {buchstaben.map((b) => (
            <div key={b} className="malblatt hidden" data-druck={wanddruck ? undefined : ''}>
              <Bild blatt={fuerBuchstaben} stufe={stufe} glasuren={glasuren} texte={texte}>
                <Buchstabe slug={b} name={name(b)} stufe={stufe} />
              </Bild>
            </div>
          ))}
          <div className="col-span-2 md:col-span-3 lg:col-span-2">
            <Gruppe titel={texte.buchstaben}>
              <p className="mb-4 max-w-text text-18 text-pretty">{texte.buchstabenText}</p>
              <div dir="rtl" className="grid grid-cols-6 gap-1 font-text leading-normal sm:grid-cols-8">
                {texte.namen.map(({ slug, name: n }) => (
                  <label
                    key={slug}
                    className="flex min-h-12 cursor-pointer flex-col items-center gap-1 rounded-md px-1 pt-2 pb-1.5 text-center text-16 leading-tight transition-colors duration-(--dauer-rueckmeldung) hover:bg-papier/50 has-checked:bg-tinte has-checked:text-weiss has-focus-visible:outline-3"
                  >
                    <input type="checkbox" checked={buchstaben.includes(slug)} onChange={() => waehleBuchstabe(slug)} className="sr-only" />
                    <svg viewBox="0 0 40 32" aria-hidden="true" className="h-8 fill-current">
                      <Zeichen slug={slug} transform={lage(slug, 20, 16, 34, 28).transform} />
                    </svg>
                    <bdi>{n}</bdi>
                  </label>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
                <button
                  type="button"
                  onClick={() => setBuchstaben(alle ? [] : texte.namen.map((n) => n.slug))}
                  className="inline-flex min-h-12 cursor-pointer items-center text-18 font-bold underline decoration-2 underline-offset-6"
                >
                  {alle ? texte.keine : texte.alle.replace('{zahl}', String(texte.namen.length))}
                </button>
                {wegBuchstaben}
              </div>
            </Gruppe>
          </div>
        </div>

        <div className="sticky bottom-24 z-2 mx-auto flex w-full max-w-120 items-center gap-3 rounded-lg bg-gruen-950 py-3 pr-3 pl-5 text-weiss shadow-s3 max-md:ml-14 max-md:w-auto max-md:max-w-none max-md:self-stretch md:bottom-4 md:gap-6 md:pl-7 print:hidden">
          <Stapel zahl={zahl} />
          <p role="status" className="flex-1 text-18 leading-tight font-bold whitespace-nowrap md:text-24">
            {zahl === 0 ? texte.leer : zahl === 1 ? texte.gewaehltEins : texte.gewaehlt.replace('{zahl}', String(zahl))}
          </p>
          <button
            type="button"
            disabled={zahl === 0}
            onClick={() => window.print()}
            className="inline-flex min-h-14 druck cursor-pointer items-center justify-center gap-2.5 rounded-pill bg-gold px-5 text-18 font-bold text-tinte transition-colors duration-(--dauer-rueckmeldung) hover:bg-papier focus-visible:outline-weiss disabled:cursor-default disabled:opacity-50 md:px-8 md:text-20"
          >
            <Printer aria-hidden className="size-5" />
            {texte.drucken}
          </button>
        </div>
      </div>
      <Klassenwand wand={wand} stufe={stufe} texte={texte.klasse} druckt={wanddruck} beiDruck={() => setWanddruck(true)} />
    </>
  );
}

/** Ein Blatt auf dem Tisch: antippen wählt es aus, ein Stern hakt es ab. */
function Blatt({
  titel,
  gewaehlt,
  beiWahl,
  nurSchirm = false,
  children,
}: {
  titel: string;
  gewaehlt: boolean;
  beiWahl: () => void;
  /** Gedruckt wird ein anderes Exemplar */
  nurSchirm?: boolean;
  children: ReactNode;
}) {
  return (
    <label
      className="malblatt group cursor-pointer"
      data-gewaehlt={gewaehlt ? '' : undefined}
      data-druck={gewaehlt && !nurSchirm ? '' : undefined}
    >
      <input type="checkbox" checked={gewaehlt} onChange={beiWahl} className="sr-only" />
      <span className="malblatt-papier">
        {children}
        <svg viewBox="-24 -24 48 48" aria-hidden="true" className="malblatt-haken">
          <path d={stern(8, 23, 17.6)} className="fill-gruen-950" />
          <Check x={-10} y={-10} width={20} height={20} strokeWidth={3.5} className="text-weiss" />
        </svg>
      </span>
      <span className="malblatt-titel text-18 leading-tight font-bold md:text-20">{titel}</span>
    </label>
  );
}

/** Zeichnung eines Blatts in Millimetern: dieselben Flächen auf dem Bildschirm in Farbe, auf Papier weiß mit Linie */
function Bild({
  blatt,
  stufe,
  glasuren,
  texte,
  children,
}: {
  blatt: Malblatt;
  stufe: Stufe;
  glasuren: Record<Glasur, string>;
  texte: AusmalTexte;
  children?: ReactNode;
}) {
  const breite = Math.min(26, 186 / blatt.legende.length);
  return (
    <svg viewBox={`0 0 ${BLATT.b} ${BLATT.h}`} aria-hidden="true" data-taglicht className="malblatt-bild">
      <g className="stroke-tinte" strokeWidth={STRICH[stufe]} strokeLinejoin="round">
        {blatt.flaechen.map((f) => (
          <path
            key={`${f.lage}-${f.farbe}-${f.welle}`}
            d={f.d}
            className="malfeld"
            style={{ '--malfarbe': `var(--color-${GLASUREN[f.farbe]})`, transitionDelay: `${f.welle * 60}ms` } as CSSProperties}
          />
        ))}
      </g>
      {blatt.zahlen.length ? (
        <g className="malzahlen fill-tinte font-bold" textAnchor="middle">
          {blatt.zahlen.map((z) => (
            <text key={`${z.x}-${z.y}`} x={z.x.toFixed(1)} y={(z.y + z.groesse * 0.35).toFixed(1)} fontSize={z.groesse.toFixed(1)}>
              {z.farbe + 1}
            </text>
          ))}
        </g>
      ) : null}
      {blatt.legende.map((f, i) => {
        const x = BLATT.b / 2 + (i - (blatt.legende.length - 1) / 2) * breite;
        return (
          <g key={f} textAnchor="middle" className="fill-tinte">
            <path
              d={LEGENDENSTERN}
              transform={`translate(${x} 252)`}
              strokeWidth={0.7}
              className="malfeld stroke-tinte"
              style={{ '--malfarbe': `var(--color-${GLASUREN[f]})` } as CSSProperties}
            />
            <text x={x} y={254} fontSize={5.6} className="malzahlen font-bold">
              {f + 1}
            </text>
            <text x={x} y={264.5} fontSize={4.2}>
              {glasuren[GLASUREN[f] ?? 'papier'].replaceAll('\u00AD', '')}
            </text>
          </g>
        );
      })}
      {children}
      <text x={14} y={284} fontSize={5} className="fill-tinte">
        {texte.name}
      </text>
      <path d="M56 285H128" strokeWidth={0.4} className="stroke-tinte" />
      <text x={196} y={284} fontSize={4} textAnchor="end" className="fill-tinte">
        {texte.marke}
      </text>
    </svg>
  );
}

function Zeichen({ slug, transform }: { slug: string; transform: string }) {
  const g = GLYPHEN[slug];
  return g ? (
    <g transform={transform}>
      <path d={g.rumpf} />
      {g.punkte.map((p, i) => (
        <path key={i} d={p} />
      ))}
    </g>
  ) : null;
}

/** Großer Buchstabe im Stern, darunter sein Name und vier Umrisse zum Nachspuren */
function Buchstabe({ slug, name, stufe }: { slug: string; name: string; stufe: Stufe }) {
  const { x, y, r } = BUCHSTABENFELD;
  const gross = lage(slug, x, y, r * 1.3, r * 1.25);
  return (
    <>
      <g
        className="malfeld stroke-tinte"
        strokeWidth={(STRICH[stufe] * 1.3) / gross.s}
        strokeLinejoin="round"
        style={{ '--malfarbe': 'var(--color-kobalt)' } as CSSProperties}
      >
        <Zeichen slug={slug} transform={gross.transform} />
      </g>
      <text x={14} y={250} fontSize={17} className="fill-tinte font-display font-bold">
        {name}
      </text>
      <g className="stroke-tinte" fill="none" strokeLinecap="round">
        {[0, 1, 2, 3].map((i) => {
          const klein = lage(slug, 184 - i * 27, 244, 20, 24);
          return (
            <g key={i} strokeWidth={0.45 / klein.s} strokeDasharray={`${1.1 / klein.s} ${1.2 / klein.s}`}>
              <Zeichen slug={slug} transform={klein.transform} />
            </g>
          );
        })}
      </g>
      <path d="M84 262H196" strokeWidth={0.4} className="stroke-tinte" />
    </>
  );
}

/** Der Stapel wächst mit jedem Blatt, höchstens sieben liegen sichtbar übereinander. */
function Stapel({ zahl }: { zahl: number }) {
  return (
    <span aria-hidden className="malstapel">
      {Array.from({ length: 7 }, (_, i) => (
        <span key={i} data-da={i < zahl ? '' : undefined} style={{ rotate: `${((i * 47) % 17) - 8}deg` }} />
      ))}
    </span>
  );
}
