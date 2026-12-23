'use client';

import '@/app/gestaltung/kacheln.css';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useSyncExternalStore, type ReactNode } from 'react';
import { fuelle, SPEICHER, type Stelle } from '@/components/website/quran/leser-typen';

const lies = () => {
  try {
    return window.localStorage.getItem(SPEICHER.weiterlesen);
  } catch {
    return null;
  }
};
const abonniere = (neu: () => void) => {
  window.addEventListener('storage', neu);
  return () => window.removeEventListener('storage', neu);
};

/**
 * Lesebändchen der Koran-Kachel: Hat dieses Gerät eine Lesestelle gemerkt, hängt ein goldenes Band herein, daneben der Weg zurück
 * an die Stelle – über dem Verweis der Kachel. Ohne Stelle (auch auf dem Server) steht nichts da; Band und Zeile liegen auf
 * einem freien Platz der Kachel, nichts verschiebt sich (`kacheln.css`). Texte, Namen und Adressmuster wie in `quran/Weiterlesen`.
 */
export function Leseband({
  texte,
  namen,
  pfadSure,
  pfadCuz,
  band,
}: {
  texte: { titel: string; stelle: string; stelleCuz: string };
  namen: string[];
  pfadSure: string;
  pfadCuz: string;
  /** Zeichnung des Bandes (vom Server) */
  band: ReactNode;
}) {
  const roh = useSyncExternalStore(abonniere, lies, () => null);
  // Es fällt einmal herein, sobald die Kachel ins Bild kommt; ohne Beobachter hängt es
  const huelle = useCallback((el: HTMLDivElement | null) => {
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const beobachter = new IntersectionObserver(
      ([e]) => {
        el.toggleAttribute('data-wartet', !e?.isIntersecting);
        if (e?.isIntersecting) beobachter.disconnect();
      },
      { threshold: 0.6 },
    );
    beobachter.observe(el);
    return () => beobachter.disconnect();
  }, []);

  let s: Stelle | null = null;
  try {
    s = roh ? (JSON.parse(roh) as Stelle) : null;
  } catch {
    // Unlesbarer Eintrag: wie ohne Stelle
  }
  const name = s ? namen[s.sure - 1] : undefined;
  if (!s || !name || !(s.vers >= 1)) return null;
  const { sure, vers, cuz } = s;
  return (
    <div ref={huelle} className="kachel-leseband">
      {band}
      <Link
        href={cuz ? `${pfadCuz.replace('__n__', String(cuz))}#v${sure}-${vers}` : `${pfadSure.replace('__s__', String(sure))}#v${vers}`}
        prefetch={false}
        className="text-weiss no-underline outline-weiss hover:text-gold"
      >
        <span className="text-18 leading-snug max-md:sr-only">{texte.titel}</span>
        <span className="font-display text-20 leading-tight font-bold md:text-36">{name}</span>
        <span className="inline-flex items-center gap-2 zeit text-16 leading-tight md:text-20">
          {cuz ? fuelle(texte.stelleCuz, { cuz, sure, vers }) : fuelle(texte.stelle, { sure, vers })}
          <ArrowRight aria-hidden className="size-4 shrink-0 md:size-5" />
        </span>
      </Link>
    </div>
  );
}
