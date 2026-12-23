import { kachelFelder, pfad, type Punkt } from '@/lib/ornament/geometrie';

/**
 * Türfeld für das Werkstück der Ana Teşkilatı (Kündekâri): dieselbe Teilung wie `Handwerk`, aber in einzelne Hölzer zerlegt.
 * Zwischen den Teilen bleibt eine Nut; darin liegt der Goldfaden der Vorzeichnung. Rechnet nur auf dem Server.
 */
export const FELD = { x: -280, y: -315, breite: 560, hoehe: 630 } as const;

type Art = 'stern' | 'schleife' | 'drachen' | 'fuenfeck' | 'gross';
type Teil = { art: Art; p: Punkt[]; x: number; y: number };

const NUT = 3.5;

/** Kanten um `d` nach innen rücken und neu schneiden (Umlauf wie aus `kachelFelder`) */
function einruecken(p: readonly Punkt[], d: number): Punkt[] {
  const kante = (i: number) => {
    const [a, b] = [p[(i + p.length) % p.length]!, p[(i + 1) % p.length]!];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const r: Punkt = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    return { r, a: [a[0] - r[1] * d, a[1] + r[0] * d] as Punkt };
  };
  return p.map((_, i) => {
    const [k, n] = [kante(i - 1), kante(i)];
    const q = k.r[0] * n.r[1] - k.r[1] * n.r[0];
    if (Math.abs(q) < 1e-3) return n.a;
    const t = ((n.a[0] - k.a[0]) * n.r[1] - (n.a[1] - k.a[1]) * n.r[0]) / q;
    return [k.a[0] + k.r[0] * t, k.a[1] + k.r[1] * t];
  });
}

function zerlege(): Teil[] {
  const k = kachelFelder('tuer72', 360);
  const teile: Teil[] = [];
  for (const f of k.felder)
    for (const dx of [-2, -1, 0, 1])
      for (const dy of [-1, 0]) {
        const p = f.p.map((q): Punkt => [q[0] + dx * k.breite, q[1] + dy * k.hoehe]);
        const [xs, ys] = [p.map((q) => q[0]), p.map((q) => q[1])];
        if (Math.max(...xs) < FELD.x || Math.min(...xs) > -FELD.x || Math.max(...ys) < FELD.y || Math.min(...ys) > -FELD.y) continue;
        const art: Art = f.haupt ? 'stern' : p.length === 12 ? 'schleife' : p.length === 8 ? 'gross' : f.stern ? 'drachen' : 'fuenfeck';
        teile.push({ art, p, x: xs.reduce((a, b) => a + b) / p.length, y: ys.reduce((a, b) => a + b) / p.length });
      }
  return teile;
}

/** Ein Stoß Hölzer: Umriss mit Kante, Fläche darin */
export type Holzlage = { umriss: string; flaeche: string };
const holzlage = (teile: Teil[]): Holzlage => ({
  umriss: teile.map((t) => pfad(einruecken(t.p, NUT))).join(''),
  flaeche: teile.map((t) => pfad(einruecken(t.p, NUT + 5))).join(''),
});

/** Perlmutt und Gold: vom Kern aus in Dreiecke geteilt, die das Licht verschieden fangen */
const facetten = (teile: Teil[], toene: number): string[] =>
  Array.from({ length: toene }, (_, ton) =>
    teile
      .flatMap((t) => {
        const p = einruecken(t.p, NUT + (t.art === 'stern' ? 7 : 2));
        return p.map((a, i) => (i % toene === ton ? pfad([[t.x, t.y], a, p[(i + 1) % p.length]!]) : ''));
      })
      .join(''),
  );

function tuerfeld() {
  const alle = zerlege();
  const nur = (art: Art, wo: (t: Teil) => boolean = () => true) => alle.filter((t) => t.art === art && wo(t));
  // Was genau auf der Mittelachse liegt, kommt oben von links und unten von rechts
  const links = (t: Teil) => (Math.abs(t.x) < 1 ? t.y < 0 : t.x < 0);
  const rechts = (t: Teil) => !links(t);
  const mitte = (t: Teil) => Math.abs(t.x) < 1;
  const gold = (teile: Teil[]) => ({ ...holzlage(teile), facetten: facetten(teile, 2) });
  return {
    riss: alle.map((t) => pfad(t.p)).join(''),
    gross: [holzlage(nur('gross', links)), holzlage(nur('gross', rechts))],
    fuenfeck: [holzlage(nur('fuenfeck', links)), holzlage(nur('fuenfeck', rechts))],
    schleife: { ...holzlage(nur('schleife')), facetten: facetten(nur('schleife'), 4) },
    drachen: holzlage(nur('drachen')),
    randstern: [gold(nur('stern', (t) => !mitte(t) && t.x < 0)), gold(nur('stern', (t) => !mitte(t) && t.x > 0))],
    stern: gold(nur('stern', mitte)),
  } as const;
}

export const TUERFELD = tuerfeld();
