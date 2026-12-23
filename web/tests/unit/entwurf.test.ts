import { describe, expect, it } from 'vitest';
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
});
