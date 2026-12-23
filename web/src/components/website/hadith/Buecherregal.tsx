import { getTranslations } from 'next-intl/server';
import type { CSSProperties } from 'react';
import { Link } from '@/i18n/link';
import type { HadithBuchKurz } from '@/server/queries/hadith';
import { einbaende, einbandStil } from './einband';
import './regal.css';

/** Zeilen des Titels auf dem Rücken: Höhe abzüglich Stern, Bünden und Zahl, rund 0,6 rem je Zeichen, Reserve für lange Wörter */
const zeilen = (titel: string, hoehe: number) => Math.min(5, Math.ceil(titel.length / ((hoehe / 100) * 27 * 1.55 - 18)));

/**
 * Bücherregal (ADR 0055, Welle 6): Das Verzeichnis der Sammlung ist das Regal selbst. Jeder Rücken ist ein Link – oben die
 * Nummer im Achtstern, der Titel der Quelle (Englisch) den Rücken hinab, unten die Zahl der Hadithe; dicke Bücher sind
 * breiter. Die Reihe läuft wie die arabische Ausgabe von rechts nach links. Am Telefon liegen dieselben Bücher als Stapel
 * zu je zehn, die Titel stehen dann waagerecht. Nummer und Titel sind für den Seitenwechsel zum Buchdeckel markiert.
 */
export async function Buecherregal({ buecher }: { buecher: HadithBuchKurz[] }) {
  const t = await getTranslations('hadith.bukhari');
  const baende = einbaende(buecher);
  return (
    <>
      {/* Telefon: haftende Zählleiste, jeder Stapel hat zehn Bücher */}
      <ol className="wischreihe sticky top-0 z-2 bg-gruen-950 py-1 [--wischbreite:4.75rem] md:hidden">
        {buecher
          .filter((_, i) => i % 10 === 0)
          .map((b, i) => (
            <li key={b.nr}>
              <a
                href={`#regal-${b.nr}`}
                className="flex min-h-12 items-center border-b-4 border-gold zeit text-18 text-weiss no-underline -outline-offset-4 outline-weiss hover:text-gold"
              >
                {b.nr}–{buecher[Math.min(i * 10 + 9, buecher.length - 1)].nr}
              </a>
            </li>
          ))}
      </ol>
      <ul className="regal" data-taglicht>
        {buecher.map((b, i) => (
          <li
            key={b.nr}
            id={i % 10 === 0 ? `regal-${b.nr}` : undefined}
            data-buch={b.nr}
            style={
              {
                ...einbandStil(baende[i]),
                '--hoch': `${baende[i].hoehe}%`,
                '--zeilen': zeilen(b.titelEn, baende[i].hoehe),
                '--dick': `${(Math.sqrt(b.anzahl) * 0.055).toFixed(2)}rem`,
              } as CSSProperties
            }
          >
            <Link
              href={{ pathname: '/hadith/bukhari/[buch]', params: { buch: String(b.nr) } }}
              prefetch={false}
              data-morph-karte={`hb-${b.nr}`}
            >
              <b aria-hidden data-morph="bild" className="sternform">
                {b.nr}
              </b>
              <span className="sr-only">{t('buch', { nr: b.nr })}: </span>
              <span lang="en" data-morph="titel" className="regal-titel">
                {b.titelEn}
              </span>
              <span className="regal-zahl">
                <span aria-hidden>{b.anzahl}</span>
                <span className="sr-only">, {t('anzahl', { anzahl: b.anzahl })}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Dasselbe Regal als schmaler Streifen unter dem Buchdeckel: Wo steht dieses Buch? Es ist halb aus der Reihe gezogen. */
export function BuecherregalKlein({ buecher, nr, className }: { buecher: HadithBuchKurz[]; nr: number; className?: string }) {
  const baende = einbaende(buecher);
  // Breite nach Umfang (Wurzel); das eigene Buch ist nie schmaler als ein Vierzigstel der Reihe, sonst wäre es nicht zu finden
  const breite = (b: HadithBuchKurz) => Math.sqrt(b.anzahl) + 2.5;
  const summe = buecher.reduce((n, b) => n + breite(b), 0);
  const mass = (b: HadithBuchKurz) => (b.nr === nr ? Math.max(breite(b), summe / 40) : breite(b));
  const ganz = buecher.reduce((n, b) => n + mass(b), 0);
  // Rechts beginnt Buch 1: linke Kante je Rücken aus der Summe bis dahin
  const links = buecher.map((_, i) => 1000 - (buecher.slice(0, i + 1).reduce((n, b) => n + mass(b), 0) / ganz) * 1000);
  return (
    <svg viewBox="0 0 1000 60" preserveAspectRatio="none" aria-hidden="true" data-taglicht className={className}>
      {buecher.map((b, i) => {
        const w = (mass(b) / ganz) * 1000;
        const eigen = b.nr === nr;
        const h = (baende[i].hoehe / 100) * 40;
        return (
          <rect
            key={b.nr}
            x={links[i].toFixed(1)}
            y={(eigen ? 0 : 60 - h).toFixed(1)}
            width={Math.max(1.5, w - 1.2).toFixed(1)}
            height={(eigen ? 60 : h).toFixed(1)}
            fill={`var(--color-${baende[i].glasur})`}
            opacity={eigen ? 1 : 0.4}
          />
        );
      })}
    </svg>
  );
}

/**
 * Die ganze Sammlung auf einem Brett (Einstieg `/hadith`): alle Rücken über die volle Breite, Farbe, Höhe und Dicke wie im
 * Regal, Buch 1 rechts. Das Buch, aus dem die Tafel darüber stammt, ist halb herausgezogen. Am Telefon die ersten vierzig,
 * der Rest läuft aus dem Bild. Dekorativ; der Weg zu den Büchern steht als Link darunter.
 */
export function Regalreihe({ buecher, nr }: { buecher: HadithBuchKurz[]; nr?: number }) {
  const baende = einbaende(buecher);
  return (
    <div aria-hidden className="regalreihe" data-taglicht>
      {buecher.map((b, i) => (
        <i
          key={b.nr}
          data-buch={b.nr}
          className={b.nr === nr ? 'regalreihe-auf' : undefined}
          style={
            {
              '--glasur': `var(--color-${baende[i].glasur})`,
              '--bund': `var(--color-${baende[i].bund})`,
              '--hoch': `${baende[i].hoehe}%`,
              '--dick': (Math.sqrt(b.anzahl) + 4).toFixed(1),
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
