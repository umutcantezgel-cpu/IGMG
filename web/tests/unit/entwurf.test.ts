import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BREITE, GERAETE, geraetVon } from '@/components/website/moschee-anfrage/rahmen';
import { adresse, alsAnker, ausAnker, NAME_LAENGE, TOENE, tonName } from '@/lib/ornament/entwurf';

describe('Entwurf der Modellwerkstatt (/webseite-fuer-moscheen)', () => {
  it('Link hin und zurück, auch mit Sonderzeichen im Namen', () => {
    for (const name of ['Beispiel-Moschee', 'Örnek Camii & Şube 2', 'a.b.c 100 %', ''])
      expect(ausAnker(alsAnker({ name, ton: 25, licht: 'aksam' }))).toEqual({ name, ton: 25, licht: 'aksam' });
  });
  it('kürzt und säubert fremde Links', () => {
    expect(ausAnker(`#entwurf=0.ogle.${'x'.repeat(200)}`)?.name).toHaveLength(NAME_LAENGE);
    expect(ausAnker('#entwurf=0.ogle.A%0A%09B%E2%80%AEC')?.name).toBe('A B C');
  });
  it.each(['', '#anfrage', '#entwurf=', '#entwurf=400.ogle.A', '#entwurf=10.mittag.A', '#entwurf=10.ogle.%E0%A4%A'])(
    'weist %j ab',
    (anker) => expect(ausAnker(anker)).toBeNull(),
  );
  it('benennt jeden Ton des Farbkreises', () => {
    const namen = new Set(Array.from({ length: 360 }, (_, i) => tonName(i)));
    expect(namen).toEqual(new Set(TOENE.map(([n]) => n)));
    expect(tonName(160)).toBe('gruen');
  });
  it('macht aus dem Namen eine lesbare Adresse', () => {
    expect(adresse('Örnek Camii (Şube 2)')).toBe('oernek-camii-sube-2');
    expect(adresse('—')).toBe('');
  });
  it('Griff und Gestaltung wechseln das Gerät bei derselben Breite', () => {
    for (const g of GERAETE) expect(geraetVon(BREITE[g])).toBe(g);
    const css = readFileSync(join(__dirname, '../../src/app/gestaltung/modell.css'), 'utf8');
    const hoehe = Number(/block-size: calc\(([\d.]+) \* var\(--modell-m\)\);\s*\/\* Die rechte Kante/.exec(css)?.[1]);
    const stufen = [...css.matchAll(/@container schirm \(aspect-ratio < (\d+) ?\/ ?1000\)/g)].map((m) => (Number(m[1]) / 1000) * hoehe);
    expect(stufen).toHaveLength(2);
    for (const b of stufen) expect(geraetVon(b + 0.1)).not.toBe(geraetVon(b - 0.1));
  });
});
