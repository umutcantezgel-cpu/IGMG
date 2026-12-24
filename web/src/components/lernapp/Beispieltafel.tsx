import '@/app/gestaltung/aufgabe.css';
import { richtung, type Sprache } from '@/lib/lernapp/kurse';

export type Beispiel = { text: string; bedeutung?: string };

/**
 * Buchstaben, um die es im Tipp geht: die einzeln genannten im Titel („z ist ein weiches s …“), klein geschrieben. Nur im Vorkurs
 * Türkisch, wo jeder Buchstabe für einen Laut steht; sonst träfe die Farbe auch Buchstaben, die gar nicht gemeint sind.
 */
export function geuebteBuchstaben(schluessel: string, sprache: Sprache, titel = ''): string[] {
  if (sprache !== 'tr' || !/\.e00\b/.test(schluessel)) return [];
  return titel.split(/[^\p{Script=Latin}]+/u).flatMap((x) => ([...x].length === 1 ? [x.toLocaleLowerCase('tr')] : []));
}

/** Endet der Text mit einem Doppelpunkt („Die Form wechselt mit der Person:“), kündigt er die Tafel an: Dann steht er überall vor ihr. */
export const kuendigtTafelAn = (text = ''): boolean => /:\s*$/.test(text);

/** Wort mit den geübten Buchstaben in Gold; vorgelesen wird es am Stück */
function Wort({ text, buchstaben, dir }: { text: string; buchstaben: readonly string[]; dir: 'ltr' | 'rtl' }) {
  const zeichen = [...text];
  const gold = zeichen.map((z) => buchstaben.includes(z.toLocaleLowerCase('tr')));
  if (!gold.includes(true)) return <span dir={dir}>{text}</span>;
  return (
    <span dir={dir}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {zeichen.map((z, i) => (
          <span key={i} className={gold[i] ? 'text-gold' : undefined}>
            {z}
          </span>
        ))}
      </span>
    </span>
  );
}

/**
 * Beispiele eines Grammatik-Tipps auf der Tafel, in der Übung und auf der Seite „Grammatik-Tipps“ gleich (Welle 21): je Beispiel
 * eine Zeile in der Zielsprache, daneben – bei Sätzen darunter – die Bedeutung, wenn das Paket sie mitbringt. In der arabischen
 * Oberfläche beginnen beide an der rechten Kante.
 */
export function Beispieltafel({
  beispiele,
  sprache,
  ausgang,
  buchstaben = [],
}: {
  beispiele: readonly Beispiel[];
  /** Zielsprache */
  sprache: Sprache;
  /** Sprache der Bedeutungen */
  ausgang: Sprache;
  /** geübte Buchstaben (`geuebteBuchstaben`) */
  buchstaben?: readonly string[];
}) {
  return (
    <blockquote
      lang={sprache}
      dir={ausgang === 'ar' ? 'rtl' : richtung(sprache)}
      className={`lerntafel tipptafel ${sprache === 'ar' ? 'font-arabic text-arabisch-2 md:text-arabisch-1' : 'text-24 leading-snug md:text-30'}`}
    >
      {beispiele.map((b, i) => (
        <p key={i}>
          <Wort text={b.text} buchstaben={buchstaben} dir={richtung(sprache)} />
          {b.bedeutung ? (
            <span lang={ausgang} dir={richtung(ausgang)} className={ausgang === 'ar' ? 'font-arabic' : 'font-text'}>
              {b.bedeutung}
            </span>
          ) : null}
        </p>
      ))}
    </blockquote>
  );
}
