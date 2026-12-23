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
 * Was nach einer Lektion dazukommt (ADR 0043, PLAN §8): das neue Stück am Teppich des Kurses (`Knuepfmoment`), Tagesziel als Ring mit Text, die Serie als Wochenband (B-33: der
 * heutige Stern füllt sich einmal am Tag) und die neu erhaltenen Abzeichen (B-34). Alles aus dem Ereignisprotokoll des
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
      <div className="flex items-center gap-5 pt-10 [grid-area:ziel] md:gap-8 md:pt-14">
        {ziel.art === 'kein' ? null : <ZielRing anteil={anteil} />}
        <div className="flex flex-col gap-1">
          <p className="text-18 font-bold">{t.tagesziel}</p>
          <p className="font-display text-30 leading-ueberschrift font-bold tabular-nums md:text-48">
            {ziel.art === 'kein'
              ? f(t.keinZiel, { xp: tag.xp })
              : tag.erreicht
                ? t.zielErreicht
                : f(ziel.art === 'xp' ? t.zielXp : t.zielLektionen, { erreicht: wert, ziel: ziel.wert })}
          </p>
        </div>
      </div>
      <div className="[grid-area:serie]">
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
      {abzeichen.length ? (
        <section
          aria-labelledby="abschluss-abzeichen"
          className="mt-10 flex flex-col gap-6 border-t-2 border-tinte pt-6 [grid-area:abzeichen]"
        >
          <h3 id="abschluss-abzeichen" className="text-30 font-bold">
            {f(t.neueAbzeichen, { n: abzeichen.length })}
          </h3>
          <ul className="flex flex-wrap gap-x-10 gap-y-8">
            {abzeichen.map((a) => (
              <li key={a.art.id}>
                <Abzeichen art={a.art} name={a.name} text={a.text} neu />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
