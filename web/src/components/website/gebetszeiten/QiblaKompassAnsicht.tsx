import '@/app/gestaltung/kompass.css';
import type { ReactNode } from 'react';
import { Achtstern } from '@/components/website/Icons';
import { klassen } from '@/lib/klassen';

/** Texte kommen als Props aus der Server-Komponente QiblaPanel (K-12: kein next-intl im Browser). */
export type QiblaKompassTexte = {
  dialAria: string;
  dialNord: string;
  winkelKurz: string;
  aktivieren: string;
  beenden: string;
  hinweis: string;
  startet: string;
  aktiv: string;
  verweigert: string;
  fehlt: string;
};

/** Teilstriche alle 15°; die vier Himmelsrichtungen sind lang und kräftig. */
const STRICHE = Array.from({ length: 24 }, (_, i) => i * 15);

/**
 * Zifferblatt der Qibla-Richtung (Sichtabnahme Z-04, G-2; gemeinsam für Tab „Qibla“ und „Mein Ort“): ein Ring aus
 * Teilstrichen, „N“ oben, die Gradzahl groß in der Mitte; der Zeiger läuft vom Rand der Zahl nach außen und endet im
 * Achtstern als Zielmarke. `kurs` dreht das Blatt nach Norden (Kompass aktiv); `nadelWinkel` ist die gezeigte Richtung
 * (Mein Ort lässt den Zeiger einmal von Norden zur Richtung drehen, B-21). Ohne Zustand, Server und Browser.
 */
export function QiblaZifferblatt({
  nadelWinkel,
  nord,
  grad,
  aria,
  kurs = null,
  nadelDreht = false,
  klein = false,
  scheibe,
}: {
  nadelWinkel: number;
  /** Beschriftung oben („N“, tr „K“) */
  nord: string;
  /** Gradzahl im Kreis, fertig formatiert („128°“) */
  grad: string;
  aria: string;
  kurs?: number | null;
  /** Zeiger dreht sanft zum neuen Winkel (Mein Ort, B-21) */
  nadelDreht?: boolean;
  /** Schmaler (Mein Ort neben der Tabelle) */
  klein?: boolean;
  /** Fertige Scheibe vom Server (Kıblenümâ, `QiblaScheibe`): ersetzt Teilstriche und Zeiger, die Zahl steht auf ihrem Stern */
  scheibe?: ReactNode;
}) {
  const drehung = kurs === null ? undefined : { transform: `rotate(${-kurs}deg)` };
  return (
    <div
      role="img"
      data-taglicht
      aria-label={aria}
      className={klassen(
        'relative aspect-square w-full shrink-0 overflow-hidden rounded-full bg-weiss text-tinte',
        scheibe ? 'max-w-[36rem]' : klein ? 'max-w-72 border-6 border-gold' : 'max-w-[26rem]',
      )}
    >
      <div aria-hidden className="absolute inset-0 transition-transform duration-(--dauer-rueckmeldung)" style={drehung}>
        {scheibe ? <div className="kompass-scheibe">{scheibe}</div> : null}
        {scheibe ? null : (
          <svg viewBox="0 0 240 240" className="absolute inset-0 size-full">
            {STRICHE.map((w) => (
              <line
                key={w}
                x1="120"
                y1="8"
                x2="120"
                y2={w % 90 === 0 ? 24 : w % 45 === 0 ? 18 : 13}
                transform={`rotate(${w} 120 120)`}
                strokeWidth={w % 90 === 0 ? 4 : 1.5}
                className={w % 90 === 0 ? 'stroke-tinte' : 'stroke-tinte-3'}
              />
            ))}
            <text x="120" y="46" textAnchor="middle" fontSize="20" fontWeight="700" className="fill-tinte font-display">
              {nord}
            </text>
          </svg>
        )}
        {scheibe ? null : (
          <div
            className={klassen(
              'absolute inset-0',
              nadelDreht && 'transition-transform duration-(--dauer-moment) ease-(--ease-eintritt) motion-reduce:transition-none',
            )}
            style={{ transform: `rotate(${nadelWinkel}deg)` }}
          >
            <svg viewBox="0 0 240 240" className="absolute inset-0 size-full text-kobalt">
              <line x1="120" y1="66" x2="120" y2="44" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
              <circle cx="120" cy="25" r="23" className="fill-weiss" />
              <Achtstern x="98" y="3" width="44" height="44" viewBox="3.5 3.5 17 17" />
            </svg>
          </div>
        )}
      </div>
      <svg aria-hidden="true" viewBox="0 0 240 240" className="absolute inset-0 size-full">
        <text
          x={scheibe ? 121.5 : 124}
          y={scheibe ? 127 : 137}
          textAnchor="middle"
          fontSize={scheibe ? 20 : grad.length > 4 ? 34 : 46}
          fontWeight="800"
          className={klassen('font-display', scheibe ? 'fill-weiss' : 'fill-tinte')}
        >
          {grad}
        </text>
      </svg>
    </div>
  );
}

/**
 * Darstellung des Qibla-Kompasses ohne eigenen Zustand: Zifferblatt mit fester Richtung, Knopf, Hinweis und Status.
 * Der Server zeigt sie als Vorschau im Zustand „aus“ (ohne Browser-Code), der Kompass im Browser mit Zustand
 * (QiblaKompass), auf der grünen Platte des Tabs. Beide nutzen dieselbe Darstellung, deshalb springt beim Wechsel nichts.
 */
export function QiblaKompassAnsicht({
  winkel,
  texte,
  symbol,
  kurs = null,
  knopfText,
  knopfZeigen = true,
  knopfGesperrt = false,
  onKnopf,
  hinweisZeigen,
  statusText,
  fehler,
  scheibe,
}: {
  winkel: number;
  texte: QiblaKompassTexte;
  /** Symbol im Knopf, auf dem Server gerendert (lucide `Compass`). */
  symbol: ReactNode;
  /** Kurs des Geräts in Grad; dreht das Zifferblatt nach Norden. */
  kurs?: number | null;
  knopfText: string;
  knopfZeigen?: boolean;
  knopfGesperrt?: boolean;
  onKnopf?: () => void;
  hinweisZeigen: boolean;
  statusText: string;
  /** Zustandsgrafik im Fehlerfall. */
  fehler?: ReactNode;
  scheibe?: ReactNode;
}) {
  return (
    <div className="flex w-full flex-col items-center gap-6">
      <QiblaZifferblatt
        nadelWinkel={winkel}
        kurs={kurs}
        nord={texte.dialNord}
        grad={texte.winkelKurz}
        aria={texte.dialAria}
        scheibe={scheibe}
      />
      {knopfZeigen ? (
        // Ohne onKnopf (Vorschau vom Server, bis der Kompass geladen ist) ist der Knopf gesperrt: Ein Druck in dieser
        // Zeit ginge sonst ohne Wirkung verloren (P4, E2E „Qibla“ auf dem Telefon)
        <button
          type="button"
          onClick={onKnopf}
          disabled={knopfGesperrt || !onKnopf}
          className="inline-flex min-h-12 druck cursor-pointer items-center gap-2 rounded-pill bg-weiss px-6 text-18 font-bold text-gruen-700 outline-weiss transition duration-(--dauer-rueckmeldung) hover:bg-gold hover:text-tinte disabled:cursor-wait disabled:opacity-60"
        >
          {symbol}
          <span>{knopfText}</span>
        </button>
      ) : null}
      {hinweisZeigen ? <p className="max-w-text text-18 leading-normal text-weiss">{texte.hinweis}</p> : null}
      {fehler}
      <p role="status" className="min-h-12 max-w-text text-18 leading-normal font-bold text-weiss">
        {statusText}
      </p>
    </div>
  );
}
