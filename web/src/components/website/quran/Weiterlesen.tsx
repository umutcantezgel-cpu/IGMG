'use client';

import { ArrowRight, Bookmark } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { useStellen } from './stellen';

type Texte = {
  titel: string;
  stelle: string;
  stelleCuz: string;
  link: string;
  lesezeichenTitel: string;
  lesezeichenLink: string;
  leer: string;
  geraet: string;
  beginn: string;
};

const KNOPF =
  'inline-flex min-h-14 druck items-center gap-3 self-start rounded-pill bg-gold px-7 text-20 leading-tight font-bold text-tinte no-underline outline-weiss transition duration-(--dauer-rueckmeldung) hover:bg-weiss hover:text-tinte';

/**
 * „Weiterlesen“ der Übersicht (O-Q01) ab 48rem: letzte Lesestelle und Lesezeichen aus dem Gerät (`useStellen`). Vom Server kommt
 * die Platte des ersten Besuchs mit dem Weg zur ersten Sure; im Browser erscheinen die gespeicherten Stellen. Am Telefon steht
 * dafür die flache Karte im Seitenkopf (`WeiterlesenZeile`).
 */
export function Weiterlesen({
  texte,
  namen,
  pfadSure,
  pfadCuz,
  zierde,
  anfang,
}: {
  texte: Texte;
  /** Beim ersten Besuch: die erste Sure (Name in arabischer Schrift aus der Quelle) als Weg zum Lesen. */
  anfang: { nr: number; nameAr: string };
  namen: string[];
  pfadSure: string;
  pfadCuz: string;
  /** Gitter der Platte (vom Server gerechnet) */
  zierde?: ReactNode;
}) {
  const { weiter, zeichen } = useStellen({ namen, pfadSure, pfadCuz, texte });
  return (
    <section
      aria-labelledby="weiterlesen-titel"
      className="relative isolate flex min-h-72 flex-1 flex-col gap-5 overflow-clip rounded-lg bg-zypresse p-9 text-weiss max-md:hidden"
    >
      {zierde}
      <h2 id="weiterlesen-titel" className="text-24 font-bold">
        {texte.titel}
      </h2>
      {weiter ? (
        <div className="flex flex-col gap-5">
          <p className="flex flex-col gap-1">
            <span className="font-display text-display-2 font-bold tracking-titel">{weiter.name}</span>
            <span className="zeit text-20">{weiter.zeile}</span>
          </p>
          <Link href={weiter.ziel} prefetch={false} className={KNOPF}>
            {texte.link}
            <ArrowRight aria-hidden className="size-5" />
          </Link>
        </div>
      ) : (
        <div className="flex flex-1 flex-col gap-5">
          <p className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
            <span className="font-display text-display-2 font-bold tracking-titel">{namen[anfang.nr - 1]}</span>
            <span lang="ar" dir="rtl" className="font-kufi text-display-2 leading-tight font-semibold text-gold">
              {anfang.nameAr}
            </span>
          </p>
          <Link href={pfadSure.replace('__s__', String(anfang.nr))} prefetch={false} className={KNOPF}>
            {texte.beginn}
            <ArrowRight aria-hidden className="size-5" />
          </Link>
          <p className="mt-auto max-w-text text-20 leading-snug text-pretty">{texte.leer}</p>
        </div>
      )}
      {zeichen ? (
        <p className="flex flex-wrap items-center gap-x-2 border-t border-weiss/40 pt-3 text-18">
          <Bookmark aria-hidden className="size-5" />
          <span className="font-bold">{texte.lesezeichenTitel}:</span>
          <Link
            href={zeichen.ziel}
            prefetch={false}
            className="inline-flex min-h-12 items-center font-bold text-weiss underline decoration-gold decoration-2 outline-weiss hover:text-weiss hover:decoration-weiss"
          >
            {`${zeichen.name} · ${zeichen.zeile}`}
          </Link>
        </p>
      ) : null}
      {/* Erst wenn etwas gemerkt ist; vorher sagt es der Satz unter dem Knopf */}
      {weiter || zeichen ? <p className="text-16">{texte.geraet}</p> : null}
    </section>
  );
}
