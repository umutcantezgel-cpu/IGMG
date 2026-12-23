import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import raum from '../../messages/bereiche/raum.json';
import de from '../../messages/de.json';
import tr from '../../messages/tr.json';
import texte from '../../messages/verwaltung/druckwerkstatt.json';
import { GLASUREN, QR_ZIELE } from '@/lib/druckwerkstatt/angaben';
import {
  AUSSEN,
  BLATT,
  FALT_ZIELE,
  falze,
  FALZ,
  FARBWELT,
  grundschrift,
  INNEN,
  kontaktVorgabe,
  listenzeilen,
  mitteVorgabe,
  PUNKTE,
  titelmass,
  zeilenzahl,
  zungen,
  zweitfarbe,
} from '@/lib/druckwerkstatt/faltblatt';

const t = texte.druckwerkstatt.faltblatt;

describe('Faltblatt: Falz und Druck', () => {
  it('drei Blätter füllen A4 quer, die eingeklappte Seite ist schmaler als der Titel', () => {
    for (const reihe of [AUSSEN, INNEN]) expect(reihe.reduce((s, f) => s + f.b, 0)).toBe(BLATT.b);
    expect(FALZ.klappe).toBeLessThan(FALZ.titel);
    expect(falze(AUSSEN)).toEqual([97, 197]);
    expect(falze(INNEN)).toEqual([100, 200]);
  });

  it('über die kurze Kante gewendet liegt jede Innenseite genau hinter ihrer Außenseite', () => {
    for (const innen of INNEN) {
      const aussen = AUSSEN.find((f) => f.blatt === innen.blatt)!;
      expect(innen.x).toBe(BLATT.b - aussen.x - aussen.b);
    }
  });
});

describe('Faltblatt: Farben', () => {
  const css = readFileSync(join(import.meta.dirname, '..', '..', 'src', 'app', 'globals.css'), 'utf8');
  const helligkeit = (name: string) => {
    const hex = new RegExp(`--color-${name}: #([0-9a-f]{6});`).exec(css)![1]!;
    const [r, g, b] = [0, 2, 4].map((i) => {
      const w = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
      return w <= 0.04045 ? w / 12.92 : ((w + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  };
  const kontrast = (a: string, b: string) => {
    const [h, d] = [helligkeit(a), helligkeit(b)].sort((x, y) => y - x);
    return (h! + 0.05) / (d! + 0.05);
  };

  it('Schrift und zweite Sprache sind auf jeder Fläche lesbar (4,5:1)', () => {
    for (const welt of Object.values(FARBWELT))
      for (const glasur of [welt.titel, welt.klappe, welt.ruecken, ...welt.nischen]) {
        const { grund, schrift, akzent } = GLASUREN[glasur];
        expect(kontrast(schrift, grund), `${schrift} auf ${grund}`).toBeGreaterThanOrEqual(4.5);
        expect(kontrast(zweitfarbe(schrift), grund), `zweite Sprache auf ${grund}`).toBeGreaterThanOrEqual(4.5);
        // Der Akzent steht nur in Überschriften ab 6 mm
        expect(kontrast(akzent, grund), `${akzent} auf ${grund}`).toBeGreaterThanOrEqual(3);
      }
  });

  it('am Falz wechselt außen immer die Farbe, und die Teppichplätze heben sich vom Teppich ab', () => {
    for (const welt of Object.values(FARBWELT)) {
      expect(new Set([welt.klappe, welt.ruecken, welt.titel]).size).toBe(3);
      expect(welt.nischen).not.toContain(welt.teppich);
    }
  });
});

describe('Faltblatt: Texte', () => {
  it('Sätze über Haus und Raum stehen wörtlich schon auf der Website', () => {
    for (const [z, haupt] of [
      ['de', de],
      ['tr', tr],
    ] as const) {
      const quelle = [JSON.stringify(haupt), JSON.stringify(raum[z])].join('\n');
      for (const satz of [t[z].text, ...t[z].erst, t[z].schluss, t[z].hinweis]) expect(quelle).toContain(satz);
    }
  });

  it('kein Platzhalter kommt aufs Blatt, nur als Hinweis ins leere Feld', () => {
    expect(JSON.stringify([t.de, t.tr, t.mitte])).not.toMatch(/\[[^\]"{]+\]/);
    const kontakt = {
      adresse: '[Adresse]',
      telefon: '[Telefonnummer]',
      email: 'info@example.test',
      oeffnungszeiten: [{ tage: { de: 'Mo.–Fr.', tr: 'Pzt.–Cum.' }, zeiten: '09:00–22:00 Uhr', start: '09:00', ende: '22:00' }],
      angebote: [],
    };
    const v = kontaktVorgabe(kontakt);
    expect(v).toMatchObject({ adresse: '', telefon: '', email: 'info@example.test' });
    expect(v.de.zeiten).toMatch(/^Mo\.–Fr\.; 09:00–22:00/);
    expect(v.tr.zeiten).toMatch(/^Pzt\.–Cum\.; 09:00–22:00$/);
  });

  it('die Mitte bietet nur Listen mit Einträgen an und nie vergangene Termine', () => {
    const leer = mitteVorgabe({ angebote: [], kurse: [], termine: [] }, t.mitte);
    expect(leer).toEqual([]);
    const termin = { titel: { de: 'Fest; für alle', tr: 'Şenlik' }, beginn: '2026-12-26T15:00:00Z', ganztaegig: false };
    const listen = mitteVorgabe(
      {
        angebote: Array.from({ length: 9 }, (_, i) => ({ de: `Angebot ${i}` })),
        kurse: [{ titel: { de: '[Kurs]' }, zeiten: null }],
        termine: [
          { ...termin, vergangen: true },
          { ...termin, vergangen: false },
        ],
      },
      t.mitte,
    );
    expect(listen.map((l) => l.name)).toEqual(['Angebote', 'Nächste Termine']);
    expect(listen[0]!.de.mitte.split('\n')).toHaveLength(PUNKTE);
    // Der Strichpunkt trennt Namen und Uhrzeit, in Namen wird er zum Komma
    expect(listenzeilen(listen[1]!.de.mitte, PUNKTE)).toEqual([{ haupt: 'Fest, für alle', zusatz: 'Sa., 26. Dez., 16:00 Uhr' }]);
    expect(listenzeilen(listen[1]!.tr.mitte, PUNKTE)[0]!.haupt).toBe('Şenlik');
  });

  it('beide Sprachen stehen immer in derselben Reihenfolge; QR-Ziele sind Seiten der Website', () => {
    expect(zungen('beide')).toEqual(['de', 'tr']);
    expect(zungen('tr')).toEqual(['tr']);
    for (const z of FALT_ZIELE) expect(QR_ZIELE).toContain(z);
  });
});

describe('Faltblatt: Schriftgröße', () => {
  it('mehr Text wird kleiner, aber nie kleiner als lesbar', () => {
    const satz = 'Die Moschee steht allen Menschen offen. ';
    const mass = (n: number) => grundschrift([{ text: satz.repeat(n) }], 70, 50, 6, 2.9);
    expect(mass(1)).toBe(6);
    expect(mass(8)).toBeLessThan(mass(4));
    expect(mass(200)).toBe(2.9);
  });

  it('zählt Umbrüche und überlange Wörter', () => {
    expect(zeilenzahl('kurz', 70, 5)).toBe(1);
    expect(zeilenzahl('eins\nzwei', 70, 5)).toBe(2);
    expect(zeilenzahl('a'.repeat(60), 70, 5)).toBeGreaterThan(1);
  });

  it('der Titel füllt die Breite und bleibt im Kasten', () => {
    const eine = titelmass('Willkommen', 71, 22, 30, 5, 2);
    expect(eine).toBeGreaterThan(9);
    expect(titelmass('Offen für alle Menschen', 84, 50, 30, 7, 3)).toBeLessThanOrEqual(50 / 2);
  });
});
