import { describe, expect, it } from 'vitest';
import { leseBegrenzt } from '@/lib/validierung/koerper';
import { anfrageInStuecken } from '../hilfen/strom';

/** Anfragekörper mit Obergrenze (S-L2 H-1): bricht beim Lesen ab, unabhängig von der Content-Length. */
const ADRESSE = 'https://example.test/api/probe';

describe('leseBegrenzt', () => {
  it('liest einen Körper in Stücken nur bis zur Grenze', async () => {
    const { anfrage, gezogen } = anfrageInStuecken(ADRESSE);
    expect(anfrage.headers.get('content-length')).toBeNull();
    expect(await leseBegrenzt(anfrage, 4096)).toBe('zuGross');
    expect(gezogen()).toBe(5);
  });

  it('genau an der Grenze gilt; gezählt werden Bytes, nicht Zeichen', async () => {
    const mit = (body: string) => new Request(ADRESSE, { method: 'POST', body });
    expect(await leseBegrenzt(mit('ü'.repeat(8)), 16)).toBe('ü'.repeat(8));
    expect(await leseBegrenzt(mit('ü'.repeat(8) + '.'), 16)).toBe('zuGross');
  });

  it('setzt ein über zwei Stücke verteiltes Zeichen richtig zusammen', async () => {
    const bytes = new TextEncoder().encode('ş');
    const body = new ReadableStream<Uint8Array>({
      start(c) {
        c.enqueue(bytes.slice(0, 1));
        c.enqueue(bytes.slice(1));
        c.close();
      },
    });
    expect(await leseBegrenzt(new Request(ADRESSE, { method: 'POST', body, duplex: 'half' } as RequestInit), 16)).toBe('ş');
  });

  it('ohne Körper: null', async () => {
    expect(await leseBegrenzt(new Request(ADRESSE, { method: 'DELETE' }), 16)).toBeNull();
  });
});
