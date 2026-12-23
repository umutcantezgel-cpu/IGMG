import { describe, expect, it } from 'vitest';
import { beleuchtet, mondphase, mondUmriss } from '@/lib/kalender/mond';

describe('Mondphase', () => {
  it('trifft bekannte Neu- und Vollmonde', () => {
    // Vollmond 24.12.2026 01:28 UTC, Neumond 6.2.2027 15:56 UTC (Mondkalender)
    expect(mondphase(Date.parse('2026-12-24T01:28:00Z'))).toBeCloseTo(0.5, 2);
    const neu = mondphase(Date.parse('2027-02-06T15:56:00Z'));
    expect(Math.min(neu, 1 - neu)).toBeLessThan(0.005);
  });

  it('beleuchtet Neumond nicht und Vollmond ganz', () => {
    expect(beleuchtet(0)).toBe(0);
    expect(beleuchtet(0.25)).toBeCloseTo(0.5);
    expect(beleuchtet(0.5)).toBe(1);
  });

  it('zeichnet zunehmend den rechten, abnehmend den linken Rand', () => {
    expect(mondUmriss(0.1, 0, 0, 10)).toMatch(/^M0 -10A10 10 0 0 1 0 10A8\.09 10 0 0 0 /);
    expect(mondUmriss(0.4, 0, 0, 10)).toMatch(/A8\.09 10 0 0 1 0 -10Z$/);
    expect(mondUmriss(0.9, 0, 0, 10)).toMatch(/^M0 -10A10 10 0 0 0 0 10A8\.09 10 0 0 1 /);
  });
});
