import '@/app/gestaltung/fertigband.css';
import { type CSSProperties, useLayoutEffect, useRef } from 'react';
import { formatiere, type Ziffern } from '@/lib/lernapp/format';
import { type Oberflaeche, richtung } from '@/lib/lernapp/kurse';
import { abschnitte, themaVon } from '@/lib/lernapp/oberflaeche/kursverzeichnis';
import type { Verzeichnis } from '@/lib/lernapp/paket/typen';
import { WOLLE } from '../Fortschrittsleiste';
import { motivKachel } from './Knuepfbild';
import { BAND, reihenJeLektion } from './muster';

/** Stand der Einheit rund um die gerade geschaffte Lektion */
export type KursStand = {
  verzeichnis: Verzeichnis;
  einheit: string;
  /** die gerade gespielte Lektion */
  lektion: string;
  /** Lektionen der Einheit der Reihe nach, mit der Zahl ihrer Aufgaben: So viele Stücke hat der Streifen */
  lektionen: readonly { schluessel: string; stuecke: number }[];
  vorher: ReadonlySet<string>;
  nachher: ReadonlySet<string>;
};
export type KnuepfmomentTexte = { einheit: string; fortschritt: string };

/** So lange wächst das Band zum Webstuhl (`band-wird-tuch`, `--dauer-auftritt`); vorher legt es sich nicht */
const WACHSEN = 640;

/**
 * Teppich der Einheit auf dem aufrechten Webstuhl (ADR 0055, Welle 23): je Lektion ein glatt gewebter Streifen – ihr eigenes Band,
 * je Aufgabe ein Stück – und darüber ein Stück Motiv, von unten nach oben. Frühere Lektionen liegen schon, künftige stehen als
 * Vorlage auf den Kettfäden. Das Band der gerade geschafften kommt vom Webstuhl herunter (`Fertigband`), dann knüpft sich ihr
 * Motiv Reihe für Reihe, und der Kamm bleibt an der Arbeitskante. Mit der letzten Lektion ist der Teppich fertig und der Kamm
 * weg. War die Lektion schon geschafft, liegt ihr Motiv gleich da, und das Band legt sich trotzdem an seinen Platz. Bei
 * reduzierter Bewegung steht alles fertig da. Das Bild ist Schmuck, der Stand steht als Text darunter.
 */
export function Knuepfmoment({
  stand: { verzeichnis: v, einheit, lektion, lektionen, vorher, nachher },
  texte,
  ui,
  ziffern,
}: {
  stand: KursStand;
  texte: KnuepfmomentTexte;
  ui: Oberflaeche;
  ziffern: Ziffern;
}) {
  const stuhl = useRef<HTMLDivElement>(null);
  const station = abschnitte(v, nachher, new Map())
    .flatMap((a) => a.stationen)
    .find((s) => s.einheit.schluessel === einheit);
  const nr = station?.nummer;

  // Vor dem ersten Bild: Motiv knüpfen und dem Band sagen, wohin es sich legt – nie, bevor es ganz aufgerollt ist
  useLayoutEffect(() => {
    const el = stuhl.current;
    const ganz = el?.closest<HTMLElement>('.fertig');
    const platz = el?.querySelector<HTMLElement>('[data-lage="hier"] > .lage-streifen');
    if (!el || !nr || !ganz || !platz) return;
    el.style.setProperty('--motiv', motivKachel(nr, false));
    el.style.setProperty('--vorlage', motivKachel(nr, true));
    const [aussen, innen] = [el.getBoundingClientRect(), platz.getBoundingClientRect()];
    const lauf = ganz.querySelector('.fertigband-tuch')?.getAnimations()[0];
    ganz.style.setProperty('--y', `${innen.top - aussen.top}px`);
    ganz.style.setProperty('--s', String(innen.height / aussen.height));
    ganz.style.setProperty('--warte', `${lauf ? Math.max(0, WACHSEN - Number(lauf.currentTime ?? 0)) : 0}ms`);
    ganz.dataset.gewebt = '';
  }, [nr]);

  if (!station) return null;
  const n = lektionen.length;
  const m = reihenJeLektion(n);
  const thema = themaVon(station.einheit, ui, v.ausgangssprache);
  const fertig = lektionen.every((l) => nachher.has(l.schluessel));
  const neu = !vorher.has(lektion);
  /** Arbeitskante: über der neuen Lektion, sonst über der letzten, die liegt */
  const kante = neu ? lektion : lektionen.findLast((l) => nachher.has(l.schluessel))?.schluessel;
  return (
    <>
      <div ref={stuhl} aria-hidden className="einheitsteppich" data-fertig={fertig || undefined} style={{ '--m': m } as CSSProperties}>
        {lektionen.map(({ schluessel, stuecke }, i) => {
          const hier = schluessel === lektion;
          const liegt = hier || nachher.has(schluessel);
          const versatz = (i * m) % BAND;
          return (
            <span key={schluessel} className="lage" data-lage={hier ? 'hier' : liegt ? 'liegt' : 'vorlage'}>
              <span className="lage-streifen">
                {liegt
                  ? Array.from({ length: stuecke }, (_, j) => <span key={j} className={`webband ${WOLLE[j % WOLLE.length]}`} />)
                  : null}
              </span>
              {/* Kachel eines Motivs: Jede Lektion knüpft da weiter, wo die vorige aufgehört hat */}
              <span className="lage-motiv" style={{ '--versatz': versatz ? 1 + versatz / (m - BAND) : 1 } as CSSProperties}>
                {liegt ? (
                  <span className={`lage-fenster ${hier && neu ? 'lage-neu' : ''}`}>
                    <span className="lage-wolle" />
                  </span>
                ) : null}
                {schluessel === kante && (hier || !fertig) ? (
                  <span className={`lage-kamm ${hier && neu ? 'lage-neu' : ''} ${fertig ? 'lage-kamm-geht' : ''}`}>
                    <span className="webkamm" />
                  </span>
                ) : null}
              </span>
            </span>
          );
        })}
      </div>
      <p className="fertig-einheit">
        <span className="font-bold">{formatiere(texte.einheit, { n: station.nummer }, ui, ziffern)}</span>
        <span className="text-gruen-100">
          {formatiere(texte.fortschritt, { erledigt: station.erledigt, gesamt: station.einheit.lektionen }, ui, ziffern)}
        </span>
        {thema ? (
          <span lang={thema.sprache} dir={richtung(thema.sprache)} className="fertig-thema">
            {thema.text}
          </span>
        ) : null}
      </p>
    </>
  );
}
