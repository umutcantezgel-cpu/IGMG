import { describe, expect, it } from 'vitest';
import { type BlattPaket, lektionsblatt } from '@/lib/lernapp/gruppe/lektionsblatt';

const paket: BlattPaket = {
  ausgangssprache: 'de',
  eintraege: {
    'tr.x.ev': { text: 'ev' },
    'tr.x.ev@de': { text: 'Haus' },
    'tr.x.ev@ar': { text: '…' },
    'tr.x.su': { text: 'su' },
    'tr.x.ev2': { text: 'ev' },
  },
  lektionen: [
    {
      schluessel: 'l1',
      titel: 'Zu Hause',
      aufgaben: [
        { typ: 'paare', paare: [{ karte: 'tr-aus-de:tr.x.su' }, { karte: 'tr-aus-de:tr.x.ev' }] },
        { typ: 'auswahl', karten: ['tr-aus-de:tr.x.ev', 'tr-aus-de:tr.x.ev2', 'tr-aus-de:tr.x.fehlt'] },
      ],
    },
    { schluessel: 'l2', aufgaben: [{ typ: 'schrift_tr' }] },
  ],
};

describe('Lektionsblatt für die Lehrkraft', () => {
  it('nennt Wörter in der Reihenfolge der Aufgaben, jedes einmal, mit Übersetzung in die Ausgangssprache', () => {
    expect(lektionsblatt(paket, 'l1')).toEqual({
      titel: 'Zu Hause',
      worte: [
        { ziel: 'su', ausgang: null },
        { ziel: 'ev', ausgang: 'Haus' },
      ],
    });
  });

  it('bleibt leer ohne Karten, ohne Titel und bei unbekannter Lektion', () => {
    expect(lektionsblatt(paket, 'l2')).toEqual({ titel: null, worte: [] });
    expect(lektionsblatt(paket, 'l9')).toEqual({ titel: null, worte: [] });
  });
});
