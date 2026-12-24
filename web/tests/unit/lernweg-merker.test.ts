import { afterEach, expect, it, vi } from 'vitest';
import { lernwegGemerkt, merkeLernweg } from '@/components/mein-bereich/lernweg-merker';

/** Rückweg „Mein Lernweg“ über der Übung (Welle 21, D6): gilt nur im Tab und endet mit dem Abmelden. */
afterEach(() => vi.unstubAllGlobals());

it('merkt sich den Lernweg im Tab und vergisst ihn wieder', () => {
  const speicher = new Map<string, string>();
  vi.stubGlobal('sessionStorage', {
    getItem: (k: string) => speicher.get(k) ?? null,
    setItem: (k: string, v: string) => void speicher.set(k, v),
    removeItem: (k: string) => void speicher.delete(k),
  });
  expect(lernwegGemerkt()).toBe(false);
  merkeLernweg(true);
  expect(lernwegGemerkt()).toBe(true);
  merkeLernweg(false);
  expect(lernwegGemerkt()).toBe(false);
  expect(speicher.size).toBe(0);
});

it('ohne Gerätespeicher fehlt nur der Rückweg', () => {
  const gesperrt = () => {
    throw new Error('gesperrt');
  };
  vi.stubGlobal('sessionStorage', { getItem: gesperrt, setItem: gesperrt, removeItem: gesperrt });
  expect(() => merkeLernweg(true)).not.toThrow();
  expect(lernwegGemerkt()).toBe(false);
});
