import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ENTWURF,
  GESEHEN,
  gueltigeEntwuerfe,
  istNeu,
  ladeEntwurf,
  loescheEntwuerfe,
  merkeEntwurf,
  merkeGesehen,
  raeumeEntwuerfe,
} from '@/components/chat/entwurf';

/** Gerätespeicher des Elternkanals (Welle 20, B1): gesehen und vorgeschrieben, nur im Browser. */
const TAG = 86_400_000;
const jetzt = Date.parse('2026-12-23T20:00:00+01:00');
const speicher = new Map<string, string>();
beforeEach(() => {
  speicher.clear();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => speicher.get(k) ?? null,
    setItem: (k: string, v: string) => void speicher.set(k, v),
    removeItem: (k: string) => void speicher.delete(k),
  });
});
afterEach(() => vi.unstubAllGlobals());

describe('Elternkanal im Gerätespeicher', () => {
  it('neu ist, was nach dem letzten Öffnen kam; auf einem neuen Gerät nur die letzte Woche', () => {
    expect(istNeu('{"a":100}', 'a', 101, jetzt)).toBe(true);
    expect(istNeu('{"a":100}', 'a', 100, jetzt)).toBe(false);
    expect(istNeu('', 'a', jetzt - 6 * TAG, jetzt)).toBe(true);
    expect(istNeu('kaputt', 'a', jetzt - 8 * TAG, jetzt)).toBe(false);
  });

  it('merkt je Kanal nur den Zeitpunkt und vergisst alte', () => {
    merkeGesehen('alt', jetzt - 91 * TAG, jetzt);
    merkeGesehen('a', jetzt - TAG, jetzt);
    merkeGesehen('b', jetzt, jetzt);
    expect(JSON.parse(speicher.get(GESEHEN)!)).toEqual({ a: jetzt - TAG, b: jetzt });
  });

  it('Entwurf bleibt zwei Tage, verschwindet leer und beim Abmelden', () => {
    merkeEntwurf('a', 'Beispiel', jetzt);
    expect(ladeEntwurf('a', jetzt + TAG)).toBe('Beispiel');
    expect(ladeEntwurf('b', jetzt)).toBe('');
    expect(ladeEntwurf('a', jetzt + 2 * TAG)).toBe('');
    raeumeEntwuerfe(jetzt + 2 * TAG);
    expect(speicher.has(ENTWURF)).toBe(false);
    merkeEntwurf('a', 'Beispiel', jetzt);
    merkeEntwurf('a', '   ', jetzt);
    expect(speicher.has(ENTWURF)).toBe(false);
    merkeEntwurf('a', 'Beispiel', jetzt);
    loescheEntwuerfe();
    expect(speicher.has(ENTWURF)).toBe(false);
  });

  it('liest nur, was wie ein Entwurf aussieht', () => {
    const roh = JSON.stringify({ a: { text: 'x', am: jetzt }, b: { text: 'x' }, c: 'x', d: null, e: { text: 'x', am: jetzt + 1 } });
    expect(Object.keys(gueltigeEntwuerfe(roh, jetzt))).toEqual(['a']);
    expect(gueltigeEntwuerfe('[1]', jetzt)).toEqual({});
  });
});
