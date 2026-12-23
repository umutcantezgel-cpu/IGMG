import { describe, expect, it } from 'vitest';
import { alsSuche, ausSuche, groesse, tagUndMonat, type Angaben } from '@/lib/aushang/angaben';

const VOLL: Angaben = {
  format: 'story',
  vorlage: 'bogen',
  glasur: 'gold',
  sprache: 'tr',
  kennung: 'arabisch-sprachkurs',
  datum: '2026-12-26',
  pfad: '/veranstaltungen/arabisch-sprachkurs',
  titel: 'Arapça kursu',
  zweit: 'Arabisch Sprachkurs',
  tagzeile: 'Her Cumartesi',
  zeit: '18:30–20:00',
  ort: 'Derslik 1',
  zusatz: '',
};

describe('Aushang-Werkstatt: Angaben', () => {
  it('kommen durch die Adresse unverändert an', () => {
    expect(ausSuche(new URLSearchParams(alsSuche(VOLL)))).toEqual(VOLL);
  });
  it('fehlt der Titel, gibt es kein Bild; Unbekanntes fällt auf die Vorgabe zurück', () => {
    expect(ausSuche(new URLSearchParams('zeit=10'))).toBeNull();
    const a = ausSuche(new URLSearchParams('titel=X&format=a0&glasur=neon&pfad=https://boese.example&datum=gestern'));
    expect(a).toMatchObject({ format: 'beitrag', glasur: 'zypresse', pfad: '', datum: '' });
  });
  it('kürzt zu lange Texte', () => {
    expect(ausSuche(new URLSearchParams({ titel: 'ä'.repeat(500) }))?.titel).toHaveLength(90);
  });
  it('nennt Tag und Monat in der Sprache des Blattes', () => {
    expect(tagUndMonat('2026-12-26', 'tr')).toEqual({ tag: '26', monat: 'Aralık', wochentag: 'Cumartesi' });
    expect(tagUndMonat('', 'de')).toBeNull();
  });
  it('lange Wörter und viele Zeilen machen die Schrift kleiner', () => {
    const stufen = [116, 92, 70, 50, 42];
    expect(groesse('Iftar', 936, 2, stufen)).toBe(116);
    expect(groesse('Donaudampfschifffahrtsgesellschaft', 936, 2, stufen)).toBeLessThan(60);
  });
});
