import { describe, expect, it } from 'vitest';
import texte from '../../messages/verwaltung/druckwerkstatt.json';
import {
  anzahl,
  blaetter,
  briefdatum,
  ERSTE_SPALTE,
  ersteSpalte,
  farbeVon,
  HOECHSTENS,
  nummern,
  personen,
  QR_ZIELE,
  qrInhalt,
  REGAL_MASSE,
  schriftImKasten,
  VORLAGEN,
  webadresse,
  wimpel,
  wlanText,
  type Zustand,
} from '@/lib/druckwerkstatt/angaben';

const QR: Zustand['qrschild'] = {
  ziel: 'website',
  adresse: '',
  netz: '',
  passwort: '',
  titel: '',
  zusatz: '',
  format: 'a4',
  glasur: 'nacht',
};

describe('Druckwerkstatt: Angaben', () => {
  it('liest Namen mit Aufgabe, auch aus Excel kopiert, und überspringt leere Zeilen', () => {
    expect(personen('Vorname Nachname; Küche\n\n  \r\nVorname\tEinlass\nNur Name\n; ohne Name')).toEqual([
      { name: 'Vorname Nachname', aufgabe: 'Küche' },
      { name: 'Vorname', aufgabe: 'Einlass' },
      { name: 'Nur Name', aufgabe: '' },
    ]);
    expect(personen('A\n'.repeat(500))).toHaveLength(HOECHSTENS.namen);
  });

  it('zählt von–bis in beiden Richtungen und nie endlos', () => {
    expect(nummern('8', '11')).toEqual([8, 9, 10, 11]);
    expect(nummern('11', '8')).toEqual([8, 9, 10, 11]);
    expect(nummern('5', '')).toEqual([5]);
    expect(nummern('1', '9999')).toHaveLength(HOECHSTENS.nummern);
    expect(anzahl('', 1, 40)).toBe(1);
    expect(anzahl('99', 1, 40)).toBe(40);
  });

  it('teilt auf Blätter; ein leeres Blatt bleibt ein Blatt', () => {
    expect(blaetter([1, 2, 3], 2)).toEqual([[1, 2], [3]]);
    expect(blaetter([], 10)).toEqual([[]]);
  });

  it('jede Regalgröße passt mit Rand für die Schnittmarken auf A4', () => {
    for (const m of Object.values(REGAL_MASSE)) {
      expect(m.mm * m.spalten).toBeLessThanOrEqual(190);
      expect(m.mm * m.reihen).toBeLessThanOrEqual(277);
    }
  });

  it('macht aus einem Gruß Wimpel: Wortabstand ganz aus Fliesen, Satzzeichen am Buchstaben davor', () => {
    expect(wimpel('  Hoş  da! ')).toEqual(['H', 'o', 'ş', '', 'd', 'a!']);
    expect(wimpel('s\u0327')).toEqual(['ş']);
    expect(wimpel('')).toEqual([]);
  });

  it('beginnt die Woche mit Montag und zählt Wochen ohne Zeitzonenfehler', () => {
    expect(ersteSpalte('tage', 8, '').at(0)).toBe('Montag');
    expect(ersteSpalte('tage', 8, '').at(7)).toBe('Montag');
    expect(ersteSpalte('wochen', 3, '2026-03-22')).toEqual(['So., 22.03.', 'So., 29.03.', 'So., 05.04.']);
    expect(ersteSpalte('wochen', 1, '')).toEqual(['']);
    expect(briefdatum('2026-12-23')).toBe('23. Dezember 2026');
    expect(briefdatum('')).toBe('');
  });

  it('QR: Seiten der Website, nur echte Webadressen, WLAN mit maskierten Sonderzeichen', () => {
    expect(qrInhalt({ ...QR, ziel: 'gebetszeiten' }, 'https://example.org')).toEqual({
      code: 'https://example.org/gebetszeiten',
      lesbar: 'example.org/gebetszeiten',
    });
    expect(webadresse('example.org/a')).toBe('https://example.org/a');
    for (const s of ['', 'kein link', 'javascript:alert(1)', 'https://name@example.org']) expect(webadresse(s)).toBeNull();
    expect(qrInhalt({ ...QR, ziel: 'eigen' }, 'https://example.org')).toBeNull();
    expect(wlanText('Gäste;1', 'a:b"c')).toBe('WIFI:T:WPA;S:Gäste\\;1;P:a\\:b\\"c;;');
    expect(wlanText('Offen', '')).toBe('WIFI:T:nopass;S:Offen;;');
  });

  it('Schrift bleibt im Kasten: nie höher als erlaubt, lange Texte kleiner', () => {
    const kurz = schriftImKasten('Büro', 170, 84, 62, 12);
    const lang = schriftImKasten('Mädchenklassenzimmer', 170, 84, 62, 12);
    const zwei = schriftImKasten('Gebetsraum Frauen', 170, 84, 62, 12);
    expect(kurz.mass).toBeLessThanOrEqual(62);
    expect(lang.mass).toBeLessThan(kurz.mass);
    expect(lang.zeilen).toBe(1);
    expect(zwei.mass * zwei.zeilen * 1.08).toBeLessThanOrEqual(84.01);
  });

  it('bunt wechselt durch alle Glasuren, eine gewählte bleibt', () => {
    expect(new Set([0, 1, 2, 3, 4, 5].map((i) => farbeVon('bunt', i))).size).toBe(6);
    expect(farbeVon('gold', 3)).toBe('gold');
  });
});

describe('Druckwerkstatt: Texte', () => {
  const t = texte.druckwerkstatt;
  it('jede Vorlage und jedes Ziel hat Namen', () => {
    for (const v of VORLAGEN) {
      expect(t.vorlagen[v]).toBeTruthy();
      expect(t.mass[v]).toBeTruthy();
    }
    for (const z of QR_ZIELE) {
      expect(t.qrschild.ziele[z]).toBeTruthy();
      expect(t.qrschild.titelLeer[z]).toBeTruthy();
    }
  });
  it('Listenmuster passen auf die Vorlage', () => {
    for (const m of t.liste.muster) {
      expect(ERSTE_SPALTE).toContain(m.erste);
      expect(m.spalten.length).toBeLessThanOrEqual(HOECHSTENS.spalten);
      expect(Number(m.zeilen)).toBeLessThanOrEqual(HOECHSTENS.zeilen);
    }
  });
});

describe('Druckwerkstatt: neue Vorlagen', () => {
  it('jeder Anlass einer Urkunde hat alle Texte, und jede Vorlage Name und Maß', () => {
    const t = texte.druckwerkstatt;
    for (const a of t.urkunde.anlaesse) expect([a.name, a.titel, a.zweit, a.text, a.textZweit].every(Boolean)).toBe(true);
    for (const v of VORLAGEN) expect([t.vorlagen[v], t.mass[v]].every(Boolean)).toBe(true);
  });
});
