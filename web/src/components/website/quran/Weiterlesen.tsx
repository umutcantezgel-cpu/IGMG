'use client';

import { ArrowRight, Bookmark } from 'lucide-react';
import Link from 'next/link';
import { useSyncExternalStore, type ReactNode } from 'react';
import { fuelle, SPEICHER, type Stelle } from './leser-typen';

/** Beide Stellen als ein stabiler Text (Weiterlesen, Lesezeichen); ohne Speicher leer. */
function liesBeide(): string {
  try {
    return `${window.localStorage.getItem(SPEICHER.weiterlesen) ?? ''}\n${window.localStorage.getItem(SPEICHER.lesezeichen) ?? ''}`;
  } catch {
    return '\n';
  }
}

function abonniere(neu: () => void) {
  window.addEventListener('storage', neu);
  return () => window.removeEventListener('storage', neu);
}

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
  'inline-flex min-h-14 druck items-center gap-3 justify-between self-stretch rounded-pill bg-gold px-7 text-20 leading-tight font-bold text-tinte no-underline outline-weiss transition md:justify-start md:self-start duration-(--dauer-rueckmeldung) hover:bg-weiss hover:text-tinte';

/**
 * „Weiterlesen“ der Übersicht (O-Q01): letzte Lesestelle und Lesezeichen aus dem Gerät (localStorage). Vom Server
 * kommt die Platte des ersten Besuchs mit dem Weg zur ersten Sure; im Browser erscheinen die gespeicherten Stellen. Adressen als Muster vom Server (`__s__`,
 * `__n__`), Surennamen als Liste (Umschrift aus der Quelle).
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
  // Gespeicherte Stellen als Text (Server und Hydrierung: keine), danach aus dem Gerät
  const roh = useSyncExternalStore(abonniere, liesBeide, () => null);
  const stelle = (text: string | undefined): Stelle | null => {
    try {
      const s = text ? (JSON.parse(text) as Stelle) : null;
      return s && s.sure >= 1 && s.sure <= namen.length && s.vers >= 1 ? s : null;
    } catch {
      return null;
    }
  };
  const [weiterRoh, zeichenRoh] = roh?.split('\n') ?? [];
  const stellen = roh === null ? null : { weiter: stelle(weiterRoh), zeichen: stelle(zeichenRoh) };

  const ziel = (s: Stelle) =>
    s.cuz ? `${pfadCuz.replace('__n__', String(s.cuz))}#v${s.sure}-${s.vers}` : `${pfadSure.replace('__s__', String(s.sure))}#v${s.vers}`;
  const zeile = (s: Stelle) =>
    s.cuz ? fuelle(texte.stelleCuz, { cuz: s.cuz, sure: s.sure, vers: s.vers }) : fuelle(texte.stelle, { sure: s.sure, vers: s.vers });
  return (
    <section
      aria-labelledby="weiterlesen-titel"
      className="relative isolate flex flex-1 flex-col gap-3 overflow-clip bg-zypresse p-4 pt-5 text-weiss max-md:-mx-4 md:min-h-72 md:gap-5 md:rounded-lg md:p-9"
    >
      {zierde}
      <h2 id="weiterlesen-titel" className="text-20 font-bold md:text-24">
        {texte.titel}
      </h2>
      {stellen?.weiter ? (
        <div className="flex flex-col gap-3 md:gap-5">
          <p className="flex flex-col gap-1">
            <span className="font-display text-display-2 font-bold tracking-titel">{namen[stellen.weiter.sure - 1]}</span>
            <span className="zeit text-20">{zeile(stellen.weiter)}</span>
          </p>
          <Link href={ziel(stellen.weiter)} prefetch={false} className={KNOPF}>
            {texte.link}
            <ArrowRight aria-hidden className="size-5" />
          </Link>
        </div>
      ) : (
        <div className="flex flex-1 flex-col gap-3 md:gap-5">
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
          <p className="mt-auto max-w-text text-16 leading-snug text-pretty max-md:pt-1 md:text-20">{texte.leer}</p>
        </div>
      )}
      {stellen?.zeichen ? (
        <p className="flex flex-wrap items-center gap-x-2 border-t border-weiss/40 pt-3 text-18">
          <Bookmark aria-hidden className="size-5" />
          <span className="font-bold">{texte.lesezeichenTitel}:</span>
          <Link
            href={ziel(stellen.zeichen)}
            prefetch={false}
            className="inline-flex min-h-12 items-center font-bold text-weiss underline decoration-gold decoration-2 outline-weiss hover:text-weiss hover:decoration-weiss"
          >
            {`${namen[stellen.zeichen.sure - 1]} · ${zeile(stellen.zeichen)}`}
          </Link>
        </p>
      ) : null}
      {/* Erst wenn etwas gemerkt ist; vorher sagt es der Satz unter dem Knopf */}
      {stellen?.weiter || stellen?.zeichen ? <p className="text-16 max-md:leading-snug">{texte.geraet}</p> : null}
    </section>
  );
}
