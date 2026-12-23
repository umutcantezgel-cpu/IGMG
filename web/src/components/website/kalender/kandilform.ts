import { pfad, type Punkt } from '@/lib/ornament/stern';

/**
 * Geometrie der Kandil-Lampen (`Kandil.tsx`): gelochtes Messing. Die Löcher sitzen auf einem runden Körper, werden also zum Rand hin
 * schmaler, und die Reihen wölben sich nach oben – die Lampe hängt über den Augen. Ein Muster je Tag: Acht-, Zehn-, Zwölfstern
 * oder Raute; die Kadir-Nacht ist am dichtesten gelocht.
 */
type Umriss = 'ei' | 'birne' | 'kugel';
/** `zacken` 4 = Raute; `rund` = Löcher einmal um die Lampe, bestimmt die Dichte */
export type Lochung = { zacken: 4 | 8 | 10 | 12; rund: number; umriss: Umriss };

const JE_TAG: Record<string, Lochung> = {
  hicriNeujahr: { zacken: 10, rund: 13, umriss: 'kugel' },
  asure: { zacken: 8, rund: 13, umriss: 'birne' },
  mevlid: { zacken: 12, rund: 14, umriss: 'ei' },
  regaib: { zacken: 8, rund: 13, umriss: 'ei' },
  mirac: { zacken: 10, rund: 13, umriss: 'birne' },
  berat: { zacken: 8, rund: 14, umriss: 'ei' },
  ramadanBeginn: { zacken: 4, rund: 15, umriss: 'kugel' },
  kadir: { zacken: 12, rund: 18, umriss: 'birne' },
  ramazanBayrami: { zacken: 10, rund: 14, umriss: 'ei' },
  arefe: { zacken: 4, rund: 14, umriss: 'ei' },
  kurbanBayrami: { zacken: 12, rund: 13, umriss: 'kugel' },
};
/** Bestätigte Tage aus der Verwaltung tragen keinen Schlüssel, nur ihre Art */
const JE_ART: Record<string, Lochung> = {
  kandil: JE_TAG.berat!,
  bayram: JE_TAG.ramazanBayrami!,
  ramadan_beginn: JE_TAG.ramadanBeginn!,
  asure: JE_TAG.asure!,
  hicri_neujahr: JE_TAG.hicriNeujahr!,
};

export function lochungFuer(tag: { schluessel: string | null; art: string }): Lochung {
  return JE_TAG[tag.schluessel ?? ''] ?? JE_ART[tag.art] ?? JE_TAG.regaib!;
}

/** Oberkante des Körpers im Bild; darüber Ring und Haube, darunter Fuß und Stern */
export const OBEN = 46;
const HOCH: Record<Umriss, number> = { ei: 80, birne: 80, kugel: 66 };
/** Halbe Breite des Körpers bei `t` (-1 oben, 1 unten) */
function halbeBreite(u: Umriss, t: number): number {
  const rund = Math.sqrt(1 - (0.93 * t) ** 2);
  return u === 'birne' ? 60 * rund * (1 + 0.24 * t) : u === 'kugel' ? 66 * rund : 60 * rund;
}

/** Sternloch oder Raute um (x, y), waagrecht um `q` gestaucht */
function loch(zacken: number, x: number, y: number, r: number, q = 1, h = 1): string {
  const [n, innen, hoch] = zacken === 4 ? [2, 0.78, 1.3] : [zacken, zacken === 8 ? 0.7 : zacken === 10 ? 0.66 : 0.72, 1];
  return pfad(
    Array.from({ length: 2 * n }, (_, i): Punkt => {
      const w = ((-90 + (180 * i) / n) * Math.PI) / 180;
      const l = i % 2 ? r * innen : r * hoch;
      return [x + l * Math.cos(w) * q, y + l * Math.sin(w) * h];
    }),
  );
}

export type Lampe = { koerper: string; loecher: string; punkte: string; ringe: string; mitte: number; unten: number };

/** Zeichnung einer Lampe; `fein` = mit den kleinen Rauten zwischen den Sternen und den gelochten Bändern oben und unten */
export function lampe({ zacken, rund, umriss }: Lochung, fein: boolean): Lampe {
  const H = HOCH[umriss];
  const mitte = OBEN + H;
  const b = (t: number) => halbeBreite(umriss, t);
  const ort = (t: number, w: number): [number, number, number] => [b(t) * Math.sin(w), mitte + t * H - 5 * Math.cos(w), Math.cos(w)];
  const seite = Array.from({ length: 17 }, (_, i) => -1 + i / 8);
  const koerper = pfad([
    ...seite.map((t): Punkt => [b(t), mitte + t * H]),
    ...seite.toReversed().map((t): Punkt => [-b(t), mitte + t * H]),
  ]);
  const schritt = (2 * Math.PI) / rund;
  const weit = 62 * schritt;
  const r = weit * (zacken === 4 ? 0.34 : 0.37);
  // Reihenabstand so, dass die versetzten Reihen ineinandergreifen; `grenze` lässt oben und unten Platz für die Bänder
  const grenze = fein ? 0.7 : 0.78;
  const reihen = Math.floor((grenze * H) / (weit * 0.72));
  let loecher = '';
  let punkte = '';
  for (let j = -reihen; j <= reihen; j++) {
    const t = (j * grenze) / Math.max(reihen, 1);
    const eng = Math.sqrt(1 - (0.75 * t) ** 2);
    for (let k = -Math.ceil(rund / 4); k <= rund / 4 + 1; k++) {
      const w = (k + (Math.abs(j) % 2 ? 0.5 : 0)) * schritt;
      const [x, y, q] = ort(t, w);
      if (q > 0.34) loecher += loch(zacken, x, y, r * eng, q, 0.94);
      const [px, py, pq] = ort(t, w + schritt / 2);
      if (fein && pq > 0.4) punkte += loch(4, px, py, r * 0.24, pq);
    }
  }
  if (fein)
    for (const t of [-0.88, 0.88])
      for (let k = -4; k <= 4; k++) {
        const [x, y, q] = ort(t, (k * Math.PI) / 9.5);
        punkte += loch(4, x, y, 2.6, q);
      }
  const ring = (t: number) => {
    const y = mitte + t * H;
    return `M${-Math.round(b(t))} ${y.toFixed(1)}Q0 ${(y - 10).toFixed(1)} ${Math.round(b(t))} ${y.toFixed(1)}`;
  };
  return { koerper, loecher, punkte, ringe: [-0.94, -0.8, 0.8, 0.94].map(ring).join(''), mitte, unten: mitte + H };
}

/** Lichtscheibe: so viele Strahlen aus fünf Löchern, nach außen größer. Ein Strahl, der Rest sind Drehungen */
export function strahl({ zacken, rund }: Lochung): { anzahl: number; pfad: string } {
  const anzahl = Math.min(16, Math.max(12, rund));
  let r = 74;
  let d = '';
  for (let k = 0; k < 5; k++) {
    const g = r * Math.sin(Math.PI / anzahl) * 0.8;
    const w = ((k % 2 ? 0.5 : 0) * 2 * Math.PI) / anzahl;
    const art = k % 2 ? 4 : zacken;
    // Licht fällt schräg auf die Wand: nach außen gestreckt
    const [n, innen] = art === 4 ? [2, 0.6] : [art, 0.66];
    d += pfad(
      Array.from({ length: 2 * n }, (_, i): Punkt => {
        const a = (Math.PI * i) / n;
        const l = i % 2 ? g * innen : g;
        const x = r + l * Math.cos(a) * (1.05 + k * 0.08);
        const y = l * Math.sin(a);
        return [x * Math.cos(w) - y * Math.sin(w), x * Math.sin(w) + y * Math.cos(w)];
      }),
    );
    r *= 1 + 1.5 * Math.sin(Math.PI / anzahl);
  }
  return { anzahl, pfad: d };
}

/** Ein Loch des Kranzes (`Kandilkranz`) an der Stelle `i` von `n`, oben beginnend im Uhrzeigersinn */
export function kranzloch(i: number, n: number, abstand: number, r: number, zacken: 4 | 8 | 12): string {
  const w = (2 * Math.PI * i) / n;
  return loch(zacken, abstand * Math.sin(w), -abstand * Math.cos(w), r);
}
