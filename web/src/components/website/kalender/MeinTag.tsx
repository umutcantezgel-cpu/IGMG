'use client';

import '@/app/gestaltung/jahr.css';
import { CalendarPlus, RotateCcw } from 'lucide-react';
import { type ReactNode, useEffect, useEffectEvent, useId, useRef, useState } from 'react';
import { ruhig } from '@/lib/gestaltung/takt';
import { beleuchtet, mondAmAbend, mondstand, mondUmriss } from '@/lib/kalender/mond';
import type { MeinTagAntwort } from '@/lib/kalender/wiederkehr';

type Texte = Record<'frage' | 'text' | 'datum' | 'wieder' | 'laden' | 'zurueck' | 'rechnung' | 'seitdem' | 'licht', string> & {
  stand: Record<ReturnType<typeof mondstand>, string>;
};

/** So weit reicht der Umm-al-Qura-Kalender der Browser verlässlich (1300 bis 1600 nach der Hidschra), gerundet auf ein Menschenleben */
const AB = '1900-01-01';
const BIS = '2076-12-31';
/** wie `--dauer-moment` */
const DREHUNG = 1200;
/** Der Rechner mit dem islamischen Kalender kommt erst, wenn jemand das Feld benutzt (H-L01) */
const ladeRechner = () => import('@/lib/kalender/wiederkehr').catch(() => null);

/**
 * „Und Ihr Tag?“: Ein eigenes Datum dreht den großen Mond des Abschnitts in seine Phase und sagt, wann der Tag im Mondjahr wiederkehrt.
 * Der Mond selbst kommt vom Server (`#mond-form` in `Mondjahr`), hier dreht sich nur sein Umriss. Wo er über dem Feld aus dem Bild
 * gerollt ist (Telefon, Tablet), dreht sich neben der Antwort ein kleiner mit. Nichts wird gespeichert oder gesendet.
 */
export function MeinTag({ locale, heute, texte, children }: { locale: string; heute: string; texte: Texte; children: ReactNode }) {
  const feld = useId();
  const [antwort, setAntwort] = useState<MeinTagAntwort | null>(null);
  const wunsch = useRef<string | null>(null);
  const lauf = useRef(0);
  const klein = useRef<SVGPathElement>(null);
  const eingabe = useRef<HTMLInputElement>(null);

  const drehe = (datum: string) => {
    const form = document.getElementById('mond-form');
    if (!form) return;
    cancelAnimationFrame(lauf.current);
    const von = Number(form.dataset.phase);
    const nach = mondAmAbend(datum);
    // Immer vorwärts, wie der Mond; ein kurzer Weg nimmt die ganze Runde mit
    let weg = (nach - von + 1) % 1;
    if (weg < 0.25) weg += 1;
    const zeichne = (phase: number) => {
      form.dataset.phase = String(phase);
      for (const umriss of [form, klein.current]) umriss?.setAttribute('d', mondUmriss(phase, 0, 0, 100));
    };
    if (ruhig()) return zeichne(nach);
    const start = performance.now();
    const bild = (jetzt: number) => {
      const t = Math.min(1, (jetzt - start) / DREHUNG);
      zeichne(t === 1 ? nach : (von + weg * (1 - (1 - t) ** 3)) % 1);
      if (t < 1) lauf.current = requestAnimationFrame(bild);
    };
    lauf.current = requestAnimationFrame(bild);
  };
  const waehle = async (datum: string | null) => {
    wunsch.current = datum;
    drehe(datum ?? heute);
    if (datum === null) return setAntwort(null);
    const rechner = await ladeRechner();
    // Wer schnell blättert, bekommt nur die Antwort auf sein letztes Datum; ohne Netz dreht sich nur der Mond
    if (wunsch.current === datum) setAntwort(rechner?.meinTag(datum, heute, locale) ?? null);
  };

  // Ein Datum, das vor dem Skript gewählt oder vom Browser nach dem Neuladen wieder eingesetzt wurde, zählt auch
  const lies = useEffectEvent(() => {
    const el = eingabe.current;
    if (el?.value && el.validity.valid) void waehle(el.value);
  });
  useEffect(() => {
    const bild = requestAnimationFrame(() => lies());
    return () => cancelAnimationFrame(bild);
  }, []);

  const lade = async () => {
    if (!antwort) return;
    const rechner = await ladeRechner();
    if (!rechner) return;
    const adresse = URL.createObjectURL(
      new Blob([rechner.meinTagIcal(antwort, heute, texte.rechnung)], { type: 'text/calendar;charset=utf-8' }),
    );
    const a = Object.assign(document.createElement('a'), { href: adresse, download: `mondjahr-${antwort.tag}.ics` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(adresse), 10_000);
  };
  const phase = mondAmAbend(antwort?.tag ?? heute);

  return (
    <div className="relative flex flex-col gap-6 border-t-2 border-licht-text pt-5">
      <svg viewBox="-104 -104 208 208" aria-hidden data-da={antwort ? '' : undefined} className="mondtag-klein">
        <circle r="100" className="fill-licht-text/12" />
        <path ref={klein} className="fill-lampe" />
      </svg>
      <div role="status">
        {antwort === null ? (
          children
        ) : (
          <div key={antwort.tag} className="mondtag">
            <p className="text-18">
              <time dateTime={antwort.tag}>{antwort.datum}</time>
            </p>
            <p className="font-display text-30 leading-tight font-bold text-gold md:text-48">{antwort.hijri}</p>
            <p className="pt-2 zeit text-20">
              {texte.licht.replace('{prozent}', String(Math.round(beleuchtet(phase) * 100)))} · {texte.stand[mondstand(phase)]}
            </p>
            <p className="pt-5 text-18">{texte.wieder}</p>
            <p className="font-display text-24 leading-tight font-bold md:text-30">
              <time dateTime={antwort.wieder.tag}>{antwort.wieder.datum}</time>
            </p>
            {antwort.seit ? (
              <p className="pt-2 text-18">
                {texte.seitdem.replace('{sonne}', String(antwort.seit.sonne)).replace('{mond}', String(antwort.seit.mond))}
              </p>
            ) : null}
          </div>
        )}
      </div>
      {antwort === null ? null : (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <button
            type="button"
            onClick={() => void lade()}
            className="inline-flex min-h-14 druck items-center gap-2.5 rounded-pill bg-gold px-5 text-18 font-bold text-(--tag-tinte) md:px-6 md:text-20"
          >
            <CalendarPlus aria-hidden className="size-5" />
            {texte.laden}
          </button>
          <button
            type="button"
            onClick={() => {
              if (eingabe.current) eingabe.current.value = '';
              void waehle(null);
            }}
            className="inline-flex min-h-12 items-center gap-2 text-18 font-bold underline decoration-2 underline-offset-6"
          >
            <RotateCcw aria-hidden className="size-5" />
            {texte.zurueck}
          </button>
        </div>
      )}
      <div className="mondtag-frage pt-2 md:pt-4">
        <h3 id={`${feld}-frage`} className="font-display text-24 leading-tight font-bold md:text-30">
          {texte.frage}
        </h3>
        <p id={`${feld}-text`} className="max-w-text text-18">
          {texte.text}
        </p>
        <div className="pt-1">
          <label htmlFor={feld} className="text-18 font-bold">
            {texte.datum}
          </label>
          <input
            ref={eingabe}
            id={feld}
            type="date"
            min={AB}
            max={BIS}
            aria-describedby={`${feld}-text`}
            onChange={(e) => {
              if (e.target.value && e.target.validity.valid) void waehle(e.target.value);
            }}
            onFocus={() => void ladeRechner()}
            className="mondtag-feld"
          />
        </div>
      </div>
    </div>
  );
}
