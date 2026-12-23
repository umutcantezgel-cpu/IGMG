/**
 * Lauf der Kette (ADR 0055): eine Schlinge aus zwei geraden Strängen und einem Halbkreis. Rechts hängen die Perlen, die noch
 * kommen, links die gezählten, unten bleibt eine Lücke, durch die jede Perle rutscht. Aufbau nach der gebräuchlichen Form: Bei
 * 33 Perlen sitzt nach je 11 eine flache Scheibe (pul), bei 99 nach je 33; die Scheiben zählen nicht mit. Wo die Runde schließt,
 * sitzt die Imame. Reine Rechnung ohne React.
 */
export const ZIELE = [33, 99] as const;
export type Ziel = (typeof ZIELE)[number];

export const BILD = { b: 480, h: 610, oben: 60 } as const;
export const MITTE = { x: 240, y: 330, r: 176 } as const;
const SCHRITT = 68;
const PUL = 24;
const IMAME = 46;
const LUECKE = 160;
/** So weit rückt die Imame am geraden Strang nach außen: Sie hängt neben den Perlen, nicht quer aus dem Bild */
const ABSTAND = 46;

export type Teil = {
  art: 'perle' | 'pul' | 'imame';
  nr: number;
  schluessel: string;
  transform: string;
  /** Dreht zurück: Licht und Schatten bleiben oben links, wo immer die Perle liegt */
  gegen: string;
  /** Die Imame hängt im Lot, am Strang ein Stück außerhalb */
  lot: string;
  /** Faden, der vom Strang zur Imame abzweigt; rechts gespiegelt, unten ganz flach */
  faden: string;
};

/** Weg vom Anfang der Kette bis zur Mitte der Perle `n` (ab 0), Scheiben und Imamen eingerechnet */
const weg = (n: number, ziel: Ziel) => {
  const runden = Math.floor(n / ziel);
  return n * SCHRITT + runden * IMAME + (Math.floor(n / (ziel / 3)) - runden) * PUL;
};
/** Was vor der Perle `n` sitzt */
const davor = (n: number, ziel: Ziel): 'pul' | 'imame' | null => (n <= 0 || n % (ziel / 3) ? null : n % ziel ? 'pul' : 'imame');
const wegDavor = (n: number, ziel: Ziel) => (weg(n - 1, ziel) + weg(n, ziel)) / 2;

/** Lage auf der Schlinge: `s` = Weg vom tiefsten Punkt, links negativ. Immer dieselben Schritte, damit Übergänge dem Bogen folgen. */
function lage(s: number): Omit<Teil, 'art' | 'nr' | 'schluessel'> {
  const viertel = (MITTE.r * Math.PI) / 2;
  const grad = (Math.max(-viertel, Math.min(viertel, s)) / MITTE.r) * (180 / Math.PI);
  const hoch = Math.max(0, Math.abs(s) - viertel);
  const seite = Math.abs(grad) / 90;
  return {
    transform: `translate(${MITTE.x}px, ${(MITTE.y - hoch).toFixed(1)}px) rotate(${(-grad).toFixed(2)}deg) translate(0, ${MITTE.r}px)`,
    gegen: `rotate(${grad.toFixed(2)}deg)`,
    lot: `translate(0, ${(seite * ABSTAND).toFixed(1)}px) rotate(${grad.toFixed(2)}deg) translate(0, ${(seite * 20).toFixed(1)}px)`,
    faden: `scale(${s < 0 ? 1 : -1}, ${seite.toFixed(3)})`,
  };
}

/** Alle Teile, die gerade im Bild sind; `gezaehlt` = Zahl der Perlen, die schon links hängen. Die Imame zuletzt: Sie liegt obenauf. */
export function teile(gezaehlt: number, ziel: Ziel): Teil[] {
  const letzte = davor(gezaehlt, ziel) ? wegDavor(gezaehlt, ziel) : weg(gezaehlt - 1, ziel);
  const erste = weg(gezaehlt, ziel);
  const ort = (w: number, links: boolean) => (links ? -LUECKE / 2 - (letzte - w) : LUECKE / 2 + (w - erste));
  const aus: Teil[] = [];
  for (let n = Math.max(0, gezaehlt - 11); n < gezaehlt + 11; n++) {
    const scheibe = davor(n, ziel);
    if (scheibe) aus.push({ art: scheibe, nr: n, schluessel: `s${n}`, ...lage(ort(wegDavor(n, ziel), n <= gezaehlt)) });
    aus.push({ art: 'perle', nr: n, schluessel: `p${n}`, ...lage(ort(weg(n, ziel), n < gezaehlt)) });
  }
  return [...aus.filter((t) => t.art !== 'imame'), ...aus.filter((t) => t.art === 'imame')];
}

/** Zahl in der Runde (1 bis Ziel, 0 nur ganz am Anfang) und die wievielte Runde */
export const stelle = (gezaehlt: number, ziel: Ziel) => ({
  zahl: gezaehlt ? ((gezaehlt - 1) % ziel) + 1 : 0,
  runde: gezaehlt ? Math.floor((gezaehlt - 1) / ziel) + 1 : 1,
});
