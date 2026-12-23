import type { CSSProperties } from 'react';
import { formatiere, type Ziffern } from '@/lib/lernapp/format';
import type { Verzeichnis } from '@/lib/lernapp/paket/typen';
import { type Oberflaeche, richtung } from '@/lib/lernapp/kurse';
import { abschnitte, themaVon } from '@/lib/lernapp/oberflaeche/kursverzeichnis';
import { Knuepfbild } from './Knuepfbild';
import { geknuepft } from './muster';

/** Stand des Kurses rund um die gerade geschaffte Lektion */
export type KursStand = { verzeichnis: Verzeichnis; einheit: string; vorher: ReadonlySet<string>; nachher: ReadonlySet<string> };
export type KnuepfmomentTexte = { einheit: string; fortschritt: string };

/**
 * Nach der Lektion ganz nah am Knüpfstuhl (ADR 0055, B-30): Der Teppich des Kurses an der Arbeitskante; was die Lektion
 * dazugibt, setzt sich Reihe für Reihe, Knoten für Knoten (`reihe-knuepft`, zusammen `--dauer-moment`). War die Lektion schon
 * geschafft, oder bei reduzierter Bewegung, steht das Stück fertig da. Das Bild ist Schmuck, der Stand steht darunter.
 */
export function Knuepfmoment({
  stand: { verzeichnis: v, einheit, vorher, nachher },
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
  // acht Felder davor und fünf danach füllen auch den breitesten Bildschirm
  const nah = stufe.stationen.slice(Math.max(0, hier - 8), hier + 6);
  const neu = nah.map((s) => ({ nr: s.nummer, gesamt: s.einheit.lektionen, fertig: s.erledigt }));
  const bisher = neu.map((b, i) => ({ ...b, fertig: alt.get(nah[i]!.einheit.schluessel) ?? 0 }));
  const feld = nah.indexOf(station);
  const anfang = feld * 17;
  const von = anfang + geknuepft(bisher[feld]!);
  const bis = anfang + geknuepft(neu[feld]!) + (station.erledigt >= station.einheit.lektionen ? 1 : 0);
  const reihen = Array.from({ length: Math.max(0, bis - von) }, (_, i) => von + i);
  const thema = themaVon(station.einheit, ui, v.ausgangssprache);
  return (
    <figure className="teppich-nah" style={{ '--ab': bis } as CSSProperties}>
      <div aria-hidden className="teppich-nah-bild">
        <Knuepfbild baender={bisher} vorlage fein={7} />
        <Knuepfbild baender={bisher} fein={10} className="absolute start-0 top-0" />
        {reihen.map((x, i) => (
          <span key={x} className="reihe-knuepft" style={{ '--x': x, '--i': i, '--n': reihen.length } as CSSProperties}>
            <Knuepfbild baender={neu} spalte={x} fein={10} />
          </span>
        ))}
        {reihen.length ? <span className="arbeitskante" /> : null}
      </div>
      <figcaption className="mt-5 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-18 text-weiss">
        <span className="font-bold">{formatiere(texte.einheit, { n: station.nummer }, ui, ziffern)}</span>
        <span className="text-gruen-100">
          {formatiere(texte.fortschritt, { erledigt: station.erledigt, gesamt: station.einheit.lektionen }, ui, ziffern)}
        </span>
        {thema ? (
          <span lang={thema.sprache} dir={richtung(thema.sprache)} className="font-bold">
            {thema.text}
          </span>
        ) : null}
      </figcaption>
    </figure>
  );
}
