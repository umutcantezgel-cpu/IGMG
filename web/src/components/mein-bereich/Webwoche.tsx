import '@/app/gestaltung/heft.css';
import { Pause } from 'lucide-react';
import type { CSSProperties } from 'react';

/** `kurz`: „Mo“, `lang`: „Mo., 21.12.“ */
export type Webtag = { tag: string; kurz: string; lang: string; lektionen: number; xp: number; pause: boolean; heute: boolean };

/**
 * Die Lernwoche als gewebter Streifen: je Tag ein Feld, jede Lektion eine Reihe Knoten. Tage ohne Lektion zeigen die blanken Kettfäden.
 * Dieselben Zahlen stehen als Tabelle für Hilfstechnik darunter.
 */
export function Webwoche({
  tage,
  texte,
}: {
  tage: readonly Webtag[];
  texte: { tabelle: string; tag: string; lektionen: string; xp: string; pause: string };
}) {
  // Eine Woche mit wenigen Lektionen soll nicht aussehen wie eine volle: mindestens vier Reihen. An fleißigen Tagen wird das Gewebe
  // dichter; gekappt wird erst, wo Reihen nicht mehr zu unterscheiden wären
  const reihen = Math.min(24, Math.max(4, ...tage.map((t) => t.lektionen)));
  return (
    <>
      <div aria-hidden className="webwoche" style={{ '--reihen': reihen } as CSSProperties}>
        {tage.map((t) => (
          <div key={t.tag} data-heute={t.heute || undefined}>
            <div className="webfeld">
              {Array.from({ length: Math.min(reihen, t.lektionen) }, (_, i) => (
                <span key={i} style={{ '--i': reihen > 8 ? (i * 8) / reihen : i } as CSSProperties} />
              ))}
              {t.pause && !t.lektionen ? <Pause className="m-auto size-5" /> : null}
            </div>
            <span>{t.kurz}</span>
          </div>
        ))}
      </div>
      <table className="sr-only">
        <caption>{texte.tabelle}</caption>
        <thead>
          <tr>
            <th scope="col">{texte.tag}</th>
            <th scope="col">{texte.lektionen}</th>
            <th scope="col">{texte.xp}</th>
          </tr>
        </thead>
        <tbody>
          {tage.map((t) => (
            <tr key={t.tag}>
              <th scope="row">
                {t.lang}
                {t.pause ? ` (${texte.pause})` : null}
              </th>
              <td>{t.lektionen}</td>
              <td>{t.xp}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
