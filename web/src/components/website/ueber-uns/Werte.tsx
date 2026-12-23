import '@/app/gestaltung/werte.css';
import type { CSSProperties } from 'react';
import { Text } from '@/components/website/Text';
import type { Sprache } from '@/lib/i18n/inhalt';
import type { UeberUnsInhalt } from '@/lib/validierung/seiteninhalte/ueber-uns';
import { SYMBOL } from './symbole';

type Wert = UeberUnsInhalt['werte'][number];

/** Maße eines Jochs (viewBox 240 × 332): Säule in der Mitte, die Bögen laufen über den Rand ins nächste Joch */
const KAEMPFER = 176;
const MITTE = 260;
const INNEN = 118;
const AUSSEN = 140;
const STEINE = 7;

const punkt = (r: number, grad: number) =>
  `${(MITTE - r * Math.cos((grad * Math.PI) / 180)).toFixed(1)} ${(KAEMPFER - r * Math.sin((grad * Math.PI) / 180)).toFixed(1)}`;
/** Winkel, unter dem der Kreis den Scheitel (Rand des Jochs) schneidet */
const scheitel = (r: number) => (Math.acos((MITTE - 240) / r) * 180) / Math.PI;
/** Keilsteine der rechten Bogenhälfte, abwechselnd rot und hell wie in osmanischen Höfen; der letzte reicht über den Scheitel */
const KEILE = Array.from({ length: STEINE }, (_, i) => {
  const [a, b] = [(i * 80) / STEINE, i === STEINE - 1 ? 86 : ((i + 1) * 80) / STEINE];
  return `M${punkt(INNEN, a)}A${INNEN} ${INNEN} 0 0 1 ${punkt(INNEN, b)}L${punkt(AUSSEN, b)}A${AUSSEN} ${AUSSEN} 0 0 0 ${punkt(AUSSEN, a)}z`;
});
/** Mauer über den Bögen: vom Kämpfer den äußeren Kreis hinauf bis zum Rand, oben herum zurück */
const HALBE_MAUER = `M120 0V${KAEMPFER}H${MITTE - AUSSEN + 0.5}A${AUSSEN} ${AUSSEN} 0 0 1 ${punkt(AUSSEN, scheitel(AUSSEN))}V0z`;
const SPIEGEL = 'translate(240) scale(-1 1)';
/** Die andere Seite des Hofs: niedrige Bogenreihe in der Ferne, fünf Öffnungen je Joch */
const FERNE = `M0 246H240V296H0z${Array.from({ length: 5 }, (_, i) => `M${i * 48 + 8} 296V272C${i * 48 + 8} 264 ${i * 48 + 16} 260 ${i * 48 + 24} 254C${i * 48 + 32} 260 ${i * 48 + 40} 264 ${i * 48 + 40} 272V296z`).join('')}`;

/**
 * Werte als Säulengang (ADR 0055, Welle 16): „Die Grundpfeiler unserer Gemeinschaft“ sind hier Pfeiler. Jeder Wert ist der
 * Sockelstein einer Säule, darüber spannen sich rot-weiße Bögen von Säule zu Säule, dahinter steht der Himmel der laufenden
 * Gebetszeit. Beim Rollen wachsen die Säulen aus ihren Steinen, dann setzt sich die Mauer darauf (`werte.css`). Säule und
 * Mauer sind eigene Ebenen, bewegt wird nur `translate`; Text und Steine stehen immer.
 *
 * Sätze mit Platzhaltern der Gemeinde „[…]“ erscheinen nicht; Werte ohne Titel gibt die Seite nicht herein. Am Telefon geht man den
 * Gang seitlich entlang; ohne Links darin, darum ist die Reihe selbst mit der Tastatur erreichbar.
 */
export function Werte({ eintraege, sprache, titelId }: { eintraege: Wert[]; sprache: Sprache; titelId: string }) {
  return (
    <ul tabIndex={0} aria-labelledby={titelId} data-rand="voll" className="werte haus-wisch outline-weiss [--karte:76vw]">
      {eintraege.map((w, i) => {
        const Icon = SYMBOL[w.symbol];
        return (
          <li key={i} style={{ '--i': i % 4 } as CSSProperties}>
            <div aria-hidden className="werte-joch">
              <svg viewBox="0 0 240 332" className="werte-ferne">
                <path d={FERNE} fillRule="evenodd" />
                <path d="M0 242H240V247H0z" />
              </svg>
              <svg viewBox="0 0 240 332" className="werte-saeule">
                <linearGradient id={`werte-schaft-${i}`}>
                  <stop offset="0" stopColor="#fff" />
                  <stop offset="0.55" stopColor="#edf4f0" />
                  <stop offset="1" stopColor="#c7d4cd" />
                </linearGradient>
                <rect x="105" y="210" width="30" height="110" fill={`url(#werte-schaft-${i})`} />
                {/* Rautenkapitell */}
                <path d="M94 183H146L136 206H104z" className="fill-minze" />
                <path
                  d="M94 183L99.200 195L104.400 183zM104.400 183L109.600 195L114.800 183zM114.800 183L120 195L125.200 183zM125.200 183L130.400 195L135.600 183zM135.600 183L140.800 195L146 183zM99.200 195L104 206L109.600 195zM109.600 195L114.800 206L120 195zM120 195L125.200 206L130.400 195zM130.400 195L136 206L140.800 195z"
                  className="fill-salbei"
                />
                <rect x="91" y="176" width="58" height="7" fill="#fff" />
                <rect x="102" y="205" width="36" height="6" rx="2" className="fill-gold" />
                <rect x="102" y="309" width="36" height="6" rx="2" className="fill-gold" />
                <path d="M99 322q0-7 6-7h30q6 0 6 7z" fill="#fff" />
                <rect x="94" y="322" width="52" height="10" className="fill-salbei" />
              </svg>
              <div className="werte-mauer">
                <svg viewBox="0 0 240 332">
                  {[undefined, SPIEGEL].map((t) => (
                    <g key={t ?? ''} transform={t}>
                      <path d={HALBE_MAUER} className="fill-salbei" />
                      {KEILE.map((d, k) => (
                        <path key={k} d={d} className={k % 2 ? 'fill-koralle' : 'fill-lampe'} />
                      ))}
                    </g>
                  ))}
                  <rect width="240" height="12" className="fill-gold" />
                  <circle cx="120" cy="70" r="29" className="fill-zypresse stroke-gold" strokeWidth="3" />
                </svg>
                <Icon className="werte-zeichen" />
              </div>
            </div>
            <article className="werte-stein">
              <h3 className="text-30 leading-tight font-bold lg:max-xl:text-24 2xl:text-36">
                <Text feld={w.titel} sprache={sprache} platzhalter />
              </h3>
              <Text
                feld={w.beschreibung}
                sprache={sprache}
                als="p"
                platzhalter
                className="max-w-text text-18 leading-normal text-pretty 2xl:text-20"
              />
            </article>
          </li>
        );
      })}
    </ul>
  );
}
