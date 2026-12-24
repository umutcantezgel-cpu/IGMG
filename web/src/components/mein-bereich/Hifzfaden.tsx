import '@/app/gestaltung/hifzband.css';
import type { CSSProperties } from 'react';
import { eingetragen, istEingetragen, type Versspanne } from '@/lib/lernen/hifz';
import { klassen } from '@/lib/klassen';

/** Bis zu dieser Länge hat jeder Vers seinen Stern; darüber wären sie am Telefon nur noch Punkte */
const STERNE_BIS = 20;

/**
 * Eine Sure als Faden zum Ansehen, von rechts nach links wie der Text: je Vers ein Stern, golden heißt eingetragen. Lange Suren sind ein
 * Lineal mit Zehnerzahlen. Schmuck neben dem Satz, der dasselbe sagt; kein Korantext.
 */
export function Hifzfaden({
  verse,
  stuecke,
  heute,
  className,
}: {
  verse: number;
  stuecke: readonly Versspanne[];
  /** Das gerade markierte Stück (nur im Überblick der Lehrkraft) */
  heute?: Versspanne | null;
  className?: string;
}) {
  const teile = eingetragen(stuecke);
  const stil = { '--n': verse } as CSSProperties;
  if (verse <= STERNE_BIS)
    return (
      <span aria-hidden dir="rtl" style={stil} className={klassen('hifz-faden', className)}>
        {Array.from({ length: verse }, (_, i) => (
          <span key={i} data-voll={istEingetragen(teile, i + 1) ? '' : undefined} className="hifz-stern" />
        ))}
      </span>
    );
  const schritt = verse <= 100 ? 10 : 50;
  return (
    <span aria-hidden dir="rtl" style={stil} className={klassen('hifz-lineal', className)}>
      {teile.map((s) => (
        <i key={s.von} style={{ '--von': s.von - 1, '--bis': s.bis } as CSSProperties} />
      ))}
      {heute ? <i data-heute="" style={{ '--von': heute.von - 1, '--bis': heute.bis } as CSSProperties} /> : null}
      {Array.from({ length: Math.floor(verse / schritt) }, (_, i) => (i + 1) * schritt)
        // Am Ende bleibt Platz für die Zahl
        .filter((nr) => verse - nr > verse / 24)
        .map((nr) => (
          <b key={nr} style={{ '--bis': nr } as CSSProperties}>
            {nr}
          </b>
        ))}
    </span>
  );
}
