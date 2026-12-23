import type { ComponentType } from 'react';
import { abzeichenArt } from '@/lib/lernapp/ereignisse/abzeichen';
import type { AbschlussStand } from '@/lib/lernapp/ereignisse/ableiten';
import { formatiere, type Ziffern } from '@/lib/lernapp/format';
import type { Oberflaeche } from '@/lib/lernapp/kurse';
import { type AbschlussTexte, ZielRing } from './Abschluss';
import { Abzeichen, abzeichenText } from './Abzeichen';
import { Serie } from './Serie';
import { Knuepfmoment, type KursStand } from './teppich/Knuepfmoment';

export type AbschlussInhaltProps = { stand: AbschlussStand; texte: AbschlussTexte; ui: Oberflaeche; ziffern: Ziffern; kurs?: KursStand };

/** Stand nach der Lektion mit seiner Anzeige (eigener Chunk, von der Insel geladen; Muster `MeldenDialog`). */
export type AbschlussAnzeige = { stand: AbschlussStand; kurs?: KursStand; Anzeige: ComponentType<AbschlussInhaltProps> };

/**
 * Was nach einer Lektion dazukommt (ADR 0043, PLAN §8): das neue Stück am Teppich des Kurses und
 * die neue Fliese im Feld der Einheit (`Knuepfmoment`), die neu erhaltenen Abzeichen (B-34: Das Siegel setzt sich in seine
 * Nische, `stein-setzt`), Tagesziel als Achtstern mit Text und die Serie als Wochenband (B-33: Danach füllt sich einmal am Tag
 * das Licht der heutigen Ampel). Alles aus dem Ereignisprotokoll des
 * Geräts (`leiteAbNachLektion`), ohne Konto voll nutzbar. Alle Zahlen stehen sofort mit ihrem Endwert da; ein verfehltes
 * Ziel hat keine Folge und keinen Vorwurf. Ohne Tagesziel („kein Ziel“) nur die XP des Tages.
 */
export function AbschlussInhalt({ stand, texte, ui, ziffern, kurs }: AbschlussInhaltProps) {
  const f = (vorlage: string, werte: Record<string, number>) => formatiere(vorlage, werte, ui, ziffern);
  const { tag, serie, neu } = stand;
  const ziel = tag.ziel;
  const wert = ziel.art === 'xp' ? tag.xp : ziel.art === 'lektionen' ? tag.lektionen : 0;
  const anteil = ziel.art === 'kein' ? 0 : wert / ziel.wert;
  const t = texte.abschluss;
  const abzeichen = neu.flatMap((id) => {
    const art = abzeichenArt(id);
    return art ? [{ art, ...abzeichenText(art, texte.abzeichen, ui, ziffern) }] : [];
  });

  return (
    <div className="contents" data-abschluss>
      {kurs && texte.teppich ? <Knuepfmoment stand={kurs} texte={texte.teppich} ui={ui} ziffern={ziffern} /> : null}
      {abzeichen.length ? (
        <section aria-labelledby="abschluss-abzeichen" className="fertig-abzeichen">
          <h3 id="abschluss-abzeichen" className="text-24 leading-tight font-bold md:text-36">
            {f(t.neueAbzeichen, { n: abzeichen.length })}
          </h3>
          <ul className="siegelwand">
            {abzeichen.map((a) => (
              <li key={a.art.id}>
                <span aria-hidden className="siegelnische bogenform" />
                <Abzeichen art={a.art} name={a.name} text={a.text} neu />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <div className="fertig-ziel">
        {ziel.art === 'kein' ? null : <ZielRing anteil={anteil} />}
        <div className="flex flex-col gap-1">
          <p className="text-18 font-bold text-gruen-100">{t.tagesziel}</p>
          <p className="font-display text-30 leading-ueberschrift font-bold text-balance tabular-nums md:text-48">
            {ziel.art === 'kein'
              ? f(t.keinZiel, { xp: tag.xp })
              : tag.erreicht
                ? t.zielErreicht
                : f(ziel.art === 'xp' ? t.zielXp : t.zielLektionen, { erreicht: wert, ziel: ziel.wert })}
          </p>
        </div>
      </div>
      <div className="fertig-serie">
        <Serie
          laenge={serie.laenge}
          woche={serie.woche}
          heute={serie.heute}
          texte={texte.serie}
          ui={ui}
          ziffern={ziffern}
          wiedereinstieg={serie.wiedereinstieg}
          pausetage={serie.pausetage}
        />
      </div>
    </div>
  );
}
