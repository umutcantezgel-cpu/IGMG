import { Check } from 'lucide-react';
import type { CSSProperties } from 'react';
import { formatiere, zahl, type Ziffern } from '@/lib/lernapp/format';
import type { Verzeichnis } from '@/lib/lernapp/paket/typen';
import { type Oberflaeche, richtung } from '@/lib/lernapp/kurse';
import { abschnitte, einheitDerLektion, themaVon } from '@/lib/lernapp/oberflaeche/kursverzeichnis';
import { Knuepfbild, Mittelteppich } from './Knuepfbild';
import { feldSpalten, geknuepft } from './muster';

/** Stand des Kurses rund um die gerade geschaffte Lektion */
export type KursStand = {
  verzeichnis: Verzeichnis;
  einheit: string;
  /** Einheit mit einer oder zwei Lektionen: ein ganzer Teppich statt weniger großer Fliesen */
  kurz: boolean;
  vorher: ReadonlySet<string>;
  nachher: ReadonlySet<string>;
};
export type KnuepfmomentTexte = { einheit: string; fortschritt: string };

/**
 * Nach der Lektion in der Werkstatt (ADR 0055, B-30), im Großen und im Kleinen: oben der Teppich des Kurses an der
 * Arbeitskante; was die Lektion dazugibt, setzt sich Reihe für Reihe, Knoten für Knoten (`reihe-knuepft`, zusammen
 * `--dauer-moment`). Darunter das Feld der Einheit: Die Fliese dieser Lektion setzt sich an ihren Platz (`fliese-setzt-sich`),
 * und mit der letzten schließt sich der Rahmen und ein Glanz läuft einmal darüber (`feld-glanz`). War die Lektion schon
 * geschafft, oder bei reduzierter Bewegung, steht alles fertig da. Kurze Einheiten (Vorkurs) bekommen statt Band und Fliesen einen
 * Teppich aus ihrem Motiv, der sich von der Mitte nach außen knüpft (`Mittelteppich`). Die Bilder sind Schmuck, der Stand steht als Text am Feld.
 */
export function Knuepfmoment({
  stand: { verzeichnis: v, einheit, kurz, vorher, nachher },
  texte,
  ui,
  ziffern,
}: {
  stand: KursStand;
  texte: KnuepfmomentTexte;
  ui: Oberflaeche;
  ziffern: Ziffern;
}) {
  const alt = new Map(abschnitte(v, vorher, new Map()).flatMap((a) => a.stationen.map((s) => [s.einheit.schluessel, s.erledigt])));
  const stufe = abschnitte(v, nachher, new Map()).find((a) => a.stationen.some((s) => s.einheit.schluessel === einheit));
  const hier = stufe?.stationen.findIndex((s) => s.einheit.schluessel === einheit) ?? -1;
  const station = stufe?.stationen[hier];
  if (!stufe || !station) return null;
  // acht Felder davor und neun danach füllen auch einen breiten, niedrigen Bildschirm (schmalere Felder, `--k`)
  const nah = stufe.stationen.slice(Math.max(0, hier - 8), hier + 10);
  const neu = nah.map((s) => ({ nr: s.nummer, gesamt: s.einheit.lektionen, fertig: s.erledigt }));
  const bisher = neu.map((b, i) => ({ ...b, fertig: alt.get(nah[i]!.einheit.schluessel) ?? 0 }));
  const feld = nah.indexOf(station);
  const anfang = feld * 17;
  const von = anfang + geknuepft(bisher[feld]!);
  const bis = anfang + geknuepft(neu[feld]!) + (station.erledigt >= station.einheit.lektionen ? 1 : 0);
  const reihen = Array.from({ length: Math.max(0, bis - von) }, (_, i) => von + i);
  const thema = themaVon(station.einheit, ui, v.ausgangssprache);
  // Fliesen der Einheit: Die Nummer einer Lektion steht am Ende ihres Schlüssels (`….l03`)
  const n = station.einheit.lektionen;
  const nummern = (menge: ReadonlySet<string>) =>
    new Set([...menge].filter((l) => einheitDerLektion(v, l) === einheit).map((l) => Number(l.slice(-2))));
  const [lagen, liegen] = [nummern(vorher), nummern(nachher)];
  const gerade = station.erledigt >= n && lagen.size < n;
  const anteil = (menge: ReadonlySet<number>) => Math.min(1, menge.size / n);
  return (
    <>
      {kurz ? (
        <figure aria-hidden className="teppich-nah teppich-ganz">
          <Mittelteppich nr={station.nummer} von={anteil(lagen)} bis={anteil(liegen)} />
        </figure>
      ) : (
        <figure aria-hidden className="teppich-nah" style={{ '--ab': bis } as CSSProperties}>
          <div className="teppich-nah-bild">
            <Knuepfbild baender={bisher} vorlage fein={7} />
            <Knuepfbild baender={bisher} fein={10} className="absolute start-0 top-0" />
            {reihen.map((x, i) => (
              <span key={x} className="reihe-knuepft" style={{ '--x': x, '--i': i, '--n': reihen.length } as CSSProperties}>
                <Knuepfbild baender={neu} spalte={x} fein={10} />
              </span>
            ))}
            {reihen.length ? <span className="arbeitskante" /> : null}
          </div>
        </figure>
      )}
      <figure className={`feld-nah glasur-feld-${(station.nummer - 1) % 5}`}>
        {kurz ? null : (
          <div aria-hidden className="feld-rahmen">
            <div
              className={`feld feld-klein ${station.erledigt >= n ? 'feld-fertig' : ''} ${gerade ? 'feld-gerade' : ''}`}
              style={{ '--spalten': feldSpalten(n), '--n': n } as CSSProperties}
            >
              {Array.from({ length: n }, (_, i) => (
                <span key={i} className={`fliese ${liegen.has(i + 1) ? `fliese-gesetzt ${lagen.has(i + 1) ? '' : 'fliese-neu'}` : ''}`}>
                  <span className="fliese-zeichen sternform">
                    {liegen.has(i + 1) ? <Check className="size-1/2" strokeWidth={3} /> : zahl(i + 1, ui, ziffern)}
                  </span>
                </span>
              ))}
            </div>
          </div>
        )}
        <figcaption className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-18 text-weiss">
          <span className="font-bold">{formatiere(texte.einheit, { n: station.nummer }, ui, ziffern)}</span>
          <span className="text-gruen-100">{formatiere(texte.fortschritt, { erledigt: station.erledigt, gesamt: n }, ui, ziffern)}</span>
          {thema ? (
            <span
              lang={thema.sprache}
              dir={richtung(thema.sprache)}
              className="basis-full text-20 leading-tight font-bold text-balance md:text-30"
            >
              {thema.text}
            </span>
          ) : null}
        </figcaption>
      </figure>
    </>
  );
}
