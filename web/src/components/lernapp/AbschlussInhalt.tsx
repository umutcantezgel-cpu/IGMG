import type { ComponentType } from 'react';
import { lernAdresse } from '@/lib/lernapp/adressen';
import { abzeichenArt } from '@/lib/lernapp/ereignisse/abzeichen';
import type { AbschlussStand } from '@/lib/lernapp/ereignisse/ableiten';
import { formatiere, type Ziffern } from '@/lib/lernapp/format';
import type { Oberflaeche } from '@/lib/lernapp/kurse';
import { type AbschlussTexte, ZielRing } from './Abschluss';
import { Abzeichen, abzeichenText } from './Abzeichen';
import { EntwurfHinweis } from './EntwurfHinweis';
import { type Gespielt, lektionsSchilder } from './lektionswoerter';
import { Serie } from './Serie';
import { Knuepfmoment, type KursStand } from './teppich/Knuepfmoment';

/** Stand nach der Lektion; `zielNeu`: Das Tagesziel ist mit dieser Lektion erreicht worden */
export type AbschlussStandNeu = AbschlussStand & { zielNeu?: boolean };
/** Nach einer Lektion eines Kurses: ihre Einheit für den Teppich, was gespielt wurde für die Wörter, der Hinweis „Entwurf“ */
export type AbschlussKurs = KursStand & { gespielt?: Gespielt; entwurf?: { titel: string; text: string } };
export type AbschlussInhaltProps = {
  stand: AbschlussStandNeu;
  texte: AbschlussTexte;
  ui: Oberflaeche;
  ziffern: Ziffern;
  kurs?: AbschlussKurs;
};

/** Stand nach der Lektion mit seiner Anzeige (eigener Chunk, von der Insel geladen; Muster `MeldenDialog`). */
export type AbschlussAnzeige = { stand: AbschlussStandNeu; kurs?: AbschlussKurs; Anzeige: ComponentType<AbschlussInhaltProps> };

/** So viele Wörter der Lektion stehen am Ende da, der Rest im Wortschatz */
const SCHILDER = 8;

/**
 * Was nach einer Lektion dazukommt (ADR 0043, PLAN §8): das eigene Band und das neue Stück Motiv im Teppich der Einheit
 * (`Knuepfmoment`), die Wörter der Lektion auf kleinen Schildern, die neu erhaltenen Abzeichen (B-34: Das Siegel setzt sich in
 * seine Nische, `stein-setzt`), Tagesziel und Serie als Wochenband (B-33: Danach füllt sich einmal am Tag das Licht der heutigen
 * Ampel). Groß steht das Tagesziel nur, wenn es gerade erreicht wurde, sonst als eine Zeile (Welle 23). Alles aus dem
 * Ereignisprotokoll des Geräts (`leiteAbNachLektion`), ohne Konto voll nutzbar. Alle Zahlen stehen sofort mit ihrem Endwert da;
 * ein verfehltes Ziel hat keine Folge und keinen Vorwurf. Ohne Tagesziel („kein Ziel“) nur die XP des Tages.
 */
export function AbschlussInhalt({ stand, texte, ui, ziffern, kurs }: AbschlussInhaltProps) {
  const f = (vorlage: string, werte: Record<string, number>) => formatiere(vorlage, werte, ui, ziffern);
  const { tag, serie, neu, zielNeu = false } = stand;
  const ziel = tag.ziel;
  const wert = ziel.art === 'xp' ? tag.xp : ziel.art === 'lektionen' ? tag.lektionen : 0;
  const anteil = ziel.art === 'kein' ? 0 : wert / ziel.wert;
  const t = texte.abschluss;
  const abzeichen = neu.flatMap((id) => {
    const art = abzeichenArt(id);
    return art ? [{ art, ...abzeichenText(art, texte.abzeichen, ui, ziffern) }] : [];
  });
  const gross = zielNeu && tag.erreicht === true;
  const schilder = kurs?.gespielt ? lektionsSchilder(kurs.gespielt) : [];

  return (
    <div className="contents" data-abschluss>
      {kurs && texte.teppich ? <Knuepfmoment stand={kurs} texte={texte.teppich} ui={ui} ziffern={ziffern} /> : null}
      {kurs?.entwurf ? (
        <div className="fertig-entwurf">
          <EntwurfHinweis {...kurs.entwurf} kennung="abschluss" />
        </div>
      ) : null}
      {kurs?.gespielt && schilder.length ? (
        <section aria-labelledby="abschluss-woerter" className="fertig-woerter">
          <h3 id="abschluss-woerter" className="text-20 leading-tight font-bold md:text-24">
            {t.woerter}
          </h3>
          <ul className="wortschilder">
            {schilder.slice(0, SCHILDER).map((s) => (
              <li key={s.id} className={`wortschild ${s.buchstabe ? 'wortschild-buchstabe' : ''}`}>
                <span
                  lang={kurs.gespielt!.ziel}
                  dir="auto"
                  className={kurs.gespielt!.ziel === 'ar' ? 'wortschild-wort font-arabic' : 'wortschild-wort font-display font-bold'}
                >
                  {s.artikel ? <span className="font-normal">{s.artikel} </span> : null}
                  {s.text}
                </span>
                {s.sagt ? (
                  <span lang={s.sagtSprache} dir="auto" className="text-16 leading-snug text-gruen-100">
                    {s.sagt}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
          {schilder.length > SCHILDER ? (
            <a
              href={lernAdresse(ui, 'wortschatz')}
              className="inline-flex min-h-12 items-center self-start text-18 text-weiss underline decoration-gold decoration-2 underline-offset-6 outline-weiss hover:text-gold"
            >
              {t.alleWoerter}
            </a>
          ) : null}
        </section>
      ) : null}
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
      <div className={`fertig-ziel ${gross ? '' : 'fertig-ziel-zeile'}`}>
        {ziel.art === 'kein' ? null : <ZielRing anteil={anteil} klein={!gross} />}
        <div className="flex flex-col gap-1">
          <p className={gross ? 'text-18 font-bold text-gruen-100' : 'sr-only'}>{t.tagesziel}</p>
          <p
            className={
              gross ? 'font-display text-30 leading-ueberschrift font-bold text-balance tabular-nums md:text-48' : 'text-18 tabular-nums'
            }
          >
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
