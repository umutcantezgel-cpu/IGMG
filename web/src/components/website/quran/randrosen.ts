import type { SatzVers } from '@/lib/quran/satz';

/** Zeichen „Place of Sajdah“ im Text der Quelle (Tanzil) */
const SECDE = '\u06e9';

/** Marke am Vers: Beginn eines Cüz (mit Nummer und Weg dorthin) oder Secde – immer mit Wort, nie nur ein Zeichen. */
export type Randrose = { vers: number; text: string; nr?: number; ziel?: string };

/** Verse, in denen die Quelle eine Secde anzeigt. */
export function secdeVerse(verse: readonly SatzVers[]): number[] {
  return verse.filter((v) => v.teile.some((t) => t.text.includes(SECDE))).map((v) => v.nr);
}

const maskiere = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/**
 * Randrosen in die fertige Versliste setzen (Musterkatalog Nr. 16): ein `<p class=randrose-vers>` am Anfang des Verses, ab lg
 * steht es im Rand links (quran.css). Der Vers selbst bleibt unberührt, daneben steht nie ein Muster.
 */
export function mitRandrosen(html: string, rosen: readonly Randrose[], sprache: string): string {
  let aus = html;
  for (const r of rosen) {
    const marke = ` data-v=${r.vers}>`;
    const text = r.ziel ? `<a href="${maskiere(r.ziel)}">${maskiere(r.text)}</a>` : `<span>${maskiere(r.text)}</span>`;
    aus = aus.replace(
      marke,
      () => `${marke}<p class=randrose-vers lang=${sprache}><b class=sternform aria-hidden=true>${r.nr ?? ''}</b>${text}</p>`,
    );
  }
  // Ab Vers 100 kleinere Ziffern in der Rose am Versende (quran-satz.css): Die Stellenzahl kann CSS nicht zählen
  return aus.replace(/ data-v=(\d{3})>/g, ' data-v=$1 data-dreistellig>');
}
