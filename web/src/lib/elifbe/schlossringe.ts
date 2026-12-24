import { BUCHSTABEN, buchstabeFuer, haraka, type HarakaSchluessel, type Sprache, zeichen } from './alphabet';
import { buchstabenDer, type Lektion } from './lektionen';
import type { RingBuchstabe, RingZeichen } from './schloss';
import { erlaubt, silbe, type SilbenArt } from './silben';

/** Tatweel als Träger der Zeichen im Ring (wie in der Formentafel), aus dem Codepunkt */
const TRAEGER = String.fromCodePoint(0x0640);

/**
 * Beide Ringe einer Lektion. Was ein Zeichen zur Silbe beiträgt, wird an Be abgelesen statt ein zweites Mal aufgeschrieben. Buchstaben,
 * die keines der Zeichen tragen (Elif und Hamza bei der Dehnung), stehen nicht im Ring; Elif und Hamza werden nie gefragt, ihre
 * Umschrift hilft beim Lesen nicht.
 */
export function schlossringe(l: Lektion, sprache: Sprache): { buchstaben: RingBuchstabe[]; zeichen: RingZeichen[] } {
  const be = buchstabeFuer('be')!;
  const name = (art: SilbenArt, nach: string) => {
    const n = haraka(art.replace('med-', '') as HarakaSchluessel).name[sprache];
    const dehnt = BUCHSTABEN.find((b) => b.codepunkt === nach.codePointAt(1));
    // Geschütztes Leerzeichen: Im schmalen Ring steht der zweite Teil als Ganzes in der zweiten Zeile
    return dehnt ? `${n} +\u00a0${dehnt.elifbe}` : n;
  };
  return {
    buchstaben: buchstabenDer(l)
      .filter((b) => l.arten.every((a) => erlaubt(b, a)))
      .map((b) => ({
        name: b.elifbe,
        zeichen: zeichen(b),
        laut: b.laut[sprache],
        ...(b.slug === 'elif' || b.slug === 'hemze' ? { frei: true as const } : {}),
      })),
    zeichen: l.arten.map((art) => {
      const s = silbe(be, art);
      const nach = s.text.slice(1);
      return {
        name: name(art, nach),
        bild: TRAEGER + nach,
        nach,
        lautNach: s.umschrift[sprache].slice(be.laut[sprache].length),
        ...(art.includes('kasra') ? { unten: true as const } : {}),
        ...(art.startsWith('med-') ? { dehnt: true as const } : {}),
      };
    }),
  };
}
