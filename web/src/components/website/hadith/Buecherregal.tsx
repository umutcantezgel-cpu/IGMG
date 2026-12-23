import type { CSSProperties } from 'react';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { zufall } from '@/lib/ornament/geometrie';
import type { HadithBuchKurz } from '@/server/queries/hadith';
import './regal.css';

/** Glasuren auf Tiefgrün, dazu die Farbe der beiden Bünde */
const GLASUREN = [
  ['kobalt', 'gold'],
  ['papier', 'kobalt'],
  ['koralle', 'gold'],
  ['tuerkis', 'gold'],
  ['gold', 'kobalt'],
  ['tuerkis-hell', 'kobalt'],
] as const;

/** Glasur und Höhe je Buch: fest aus der Nummer gewürfelt, nie zwei gleiche Glasuren nebeneinander. */
function einband(buecher: readonly HadithBuchKurz[]) {
  let vorige = -1;
  return buecher.map((b) => {
    const z = zufall(`einband-${b.nr}`);
    let g = Math.floor(z() * GLASUREN.length);
    if (g === vorige) g = (g + 1) % GLASUREN.length;
    vorige = g;
    return { glasur: GLASUREN[g][0], bund: GLASUREN[g][1], hoehe: 74 + Math.round(z() * 26) };
  });
}

/** Breite eines Rückens: Wurzel der Anzahl, damit auch Bücher mit einem Hadith sichtbar bleiben. */
const breite = (b: HadithBuchKurz) => Math.sqrt(b.anzahl) + 2.5;

/**
 * Bücherregal (ADR 0055): der Bestand als Kopfbild wie die Suren-Skyline des Koran. Jeder Rücken ist ein Buch der
 * Sammlung, die Breite folgt der Zahl seiner Hadithe, die Reihe läuft wie die arabische Ausgabe von rechts nach links; am
 * Telefon stehen vier Böden statt zwei. Bild und Abkürzung für den Zeiger: Alle Wege trägt das Register darunter, deshalb
 * ist das Regal für Tastatur und Screenreader verborgen (die Aussage steht als Satz daneben).
 */
export function Buecherregal({ buecher, sprache }: { buecher: HadithBuchKurz[]; sprache: Locale }) {
  const summe = buecher.reduce((n, b) => n + breite(b), 0);
  const muster = pfadFuer({ pathname: '/hadith/bukhari/[buch]', params: { buch: '__b__' } }, sprache);
  const einbaende = einband(buecher);
  return (
    <div aria-hidden dir="rtl" className="regal pointer-events-none mx-auto max-w-(--container-inhalt) px-4 md:px-8">
      {buecher.map((b, i) => (
        <a
          key={b.nr}
          href={muster.replace('__b__', String(b.nr))}
          tabIndex={-1}
          style={
            {
              '--breit': (breite(b) / summe).toFixed(5),
              '--hoch': `${einbaende[i].hoehe}%`,
              '--glasur': `var(--color-${einbaende[i].glasur})`,
              '--bund': `var(--color-${einbaende[i].bund})`,
            } as CSSProperties
          }
        >
          <i />
          <span dir="ltr" lang="en">
            {b.nr} {b.titelEn}
          </span>
        </a>
      ))}
    </div>
  );
}

/** Dasselbe Regal als schmaler Streifen (Kopf der Buchseite): Wo steht dieses Buch? Es ist halb aus der Reihe gezogen. */
export function BuecherregalKlein({ buecher, nr, className }: { buecher: HadithBuchKurz[]; nr: number; className?: string }) {
  const einbaende = einband(buecher);
  // Das eigene Buch ist nie schmaler als ein Fünfzigstel der Reihe, sonst wäre es nicht zu finden
  const summe = buecher.reduce((n, b) => n + breite(b), 0);
  const mass = (b: HadithBuchKurz) => (b.nr === nr ? Math.max(breite(b), summe / 50) : breite(b));
  const ganz = buecher.reduce((n, b) => n + mass(b), 0);
  // Rechts beginnt Buch 1: linke Kante je Rücken aus der Summe bis dahin
  const links = buecher.map((_, i) => 1000 - (buecher.slice(0, i + 1).reduce((n, b) => n + mass(b), 0) / ganz) * 1000);
  return (
    <svg viewBox="0 0 1000 60" preserveAspectRatio="none" aria-hidden="true" className={className}>
      {buecher.map((b, i) => {
        const w = (mass(b) / ganz) * 1000;
        const eigen = b.nr === nr;
        const h = (einbaende[i].hoehe / 100) * 38;
        return (
          <rect
            key={b.nr}
            x={links[i].toFixed(1)}
            y={(eigen ? 2 : 56 - h).toFixed(1)}
            width={Math.max(1.5, w - 1.2).toFixed(1)}
            height={(eigen ? 40 : h).toFixed(1)}
            fill={eigen ? 'var(--licht-knopf)' : `var(--color-${einbaende[i].glasur})`}
            opacity={eigen ? 1 : 0.6}
          />
        );
      })}
      <path d="M0 58h1000" stroke="var(--licht-knopf)" strokeWidth={4} />
    </svg>
  );
}
