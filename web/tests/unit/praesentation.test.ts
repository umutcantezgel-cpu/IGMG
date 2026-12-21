import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { gleicherPfad, scrollZiel, sichtbarerKasten } from '@/components/praesentation/geometrie';
import { startpunkt } from '@/components/praesentation/regie';
import {
  ablauf,
  drehbuch,
  geschaetzteDauer,
  minuten,
  PRAESENTATION_SPRACHEN,
  PRAESENTATION_ZUGAENGE,
  tonspur,
} from '@/lib/praesentation/drehbuch';
import { kontoZuSchluessel } from '@/lib/vorfuehrung/konten';

const alleSchritte = drehbuch.szenen.flatMap((s) => s.schritte);
const textSha = (text: string) => createHash('sha256').update(text, 'utf8').digest('hex').slice(0, 16);

describe('Drehbuch der Selbstpräsentation (ADR 0053)', () => {
  it('jeder Schritt hat eine eindeutige Kennung und Text in beiden Sprachen', () => {
    const ids = alleSchritte.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of alleSchritte) {
      expect(s.id).toMatch(/^[a-z0-9-]+$/);
      for (const sprache of PRAESENTATION_SPRACHEN) {
        expect(s.text[sprache]?.trim(), `${s.id} ${sprache}`).toBeTruthy();
        if (s.sprechtext?.[sprache] !== undefined) expect(s.sprechtext[sprache]?.trim()).toBeTruthy();
      }
    }
  });

  it('Seiten sind Pfade der eigenen Website, Anmeldungen nur mit Testzugängen und nur in Vorführungs-Szenen', () => {
    for (const szene of drehbuch.szenen) {
      for (const s of szene.schritte) {
        for (const sprache of PRAESENTATION_SPRACHEN) {
          if (s.seite) expect(s.seite[sprache], `${s.id} ${sprache}`).toMatch(/^\/(?!\/)/);
        }
        if (s.anmelden) {
          expect(PRAESENTATION_ZUGAENGE).toContain(s.anmelden);
          expect(szene.nurVorfuehrung, s.id).toBe(true);
        }
      }
    }
  });

  it('türkische Seiten liegen unter /tr (außer der nur deutschen Verwaltung und der Lern-App)', () => {
    for (const s of alleSchritte) {
      const tr = s.seite?.tr;
      if (!tr) continue;
      expect(tr === '/tr' || tr.startsWith('/tr/') || tr.startsWith('/verwaltung') || tr.startsWith('/lern-app/tr'), `${s.id}: ${tr}`).toBe(
        true,
      );
    }
  });

  it('der Ablauf ohne Vorführung zeigt nur öffentliche Seiten und meldet sich nie an', () => {
    for (const sprache of PRAESENTATION_SPRACHEN) {
      const ohne = ablauf(sprache, { vorfuehrung: false });
      const mit = ablauf(sprache, { vorfuehrung: true });
      expect(ohne.length).toBeLessThan(mit.length);
      expect(ohne.every((s) => s.anmelden === null)).toBe(true);
      expect(ohne.some((s) => s.seite?.includes('verwaltung') || s.seite?.includes('mein-bereich') || s.seite?.includes('hesabim'))).toBe(
        false,
      );
      expect(mit.some((s) => s.anmelden?.als === 'admin')).toBe(true);
      // Kapitel lückenlos ab 0
      const kapitel = [...new Set(ohne.map((s) => s.kapitel))];
      expect(kapitel).toEqual(kapitel.map((_, i) => i));
    }
  });

  it('jede Anmeldung kennt die Seite, auf die der Server danach weiterleitet (Ziel des Testkontos)', () => {
    for (const zugang of PRAESENTATION_ZUGAENGE) expect(kontoZuSchluessel(zugang), zugang).not.toBeNull();
    for (const sprache of PRAESENTATION_SPRACHEN) {
      const anmeldungen = ablauf(sprache, { vorfuehrung: true }).flatMap((s) => (s.anmelden ? [s.anmelden] : []));
      expect(anmeldungen.length).toBeGreaterThan(0);
      for (const a of anmeldungen) expect(a.ziel, a.als).toBe(kontoZuSchluessel(a.als)?.ziel);
    }
  });

  it('Schritte „nur Vorführung“ entfallen ohne Vorführung; Testversion und Beispieldaten nennt nur die Vorführung', () => {
    for (const sprache of PRAESENTATION_SPRACHEN) {
      const ohne = new Set(ablauf(sprache, { vorfuehrung: false }).map((s) => s.id));
      const mit = new Set(ablauf(sprache, { vorfuehrung: true }).map((s) => s.id));
      for (const szene of drehbuch.szenen) {
        for (const s of szene.schritte) {
          const nurVorfuehrung = Boolean(szene.nurVorfuehrung || s.nurVorfuehrung);
          expect(ohne.has(s.id), `${s.id} ohne Vorführung`).toBe(!nurVorfuehrung);
          expect(mit.has(s.id), `${s.id} in der Vorführung`).toBe(true);
          // Auf der echten Website (mit Datenbank) wäre der Satz falsch.
          const text = `${s.text[sprache]} ${s.sprechtext?.[sprache] ?? ''}`;
          if (/Testversion|Beispieldaten|test sürüm|örnek veri/i.test(text)) expect(nurVorfuehrung, s.id).toBe(true);
        }
      }
    }
  });

  it('der erste Schritt lädt eine Seite (die Präsentation beginnt nie im leeren Rahmen)', () => {
    for (const sprache of PRAESENTATION_SPRACHEN) {
      expect(ablauf(sprache, { vorfuehrung: false })[0].seite).toBeTruthy();
      expect(ablauf(sprache, { vorfuehrung: true })[0].seite).toBeTruthy();
    }
  });

  it('Dauer: Schätzung je Satz und Gesamtdauer in Minuten', () => {
    expect(geschaetzteDauer('eins')).toBe(3);
    expect(geschaetzteDauer(Array.from({ length: 24 }, () => 'wort').join(' '))).toBe(10);
    const schritte = ablauf('de', { vorfuehrung: true });
    expect(minuten(schritte)).toBeGreaterThanOrEqual(3);
    expect(minuten(schritte)).toBeLessThanOrEqual(15);
  });
});

describe('Tonspur der Selbstpräsentation', () => {
  it('ist als künstlich erzeugt gekennzeichnet', () => {
    expect(tonspur.stimme.ki_erzeugt).toBe(true);
  });

  for (const sprache of PRAESENTATION_SPRACHEN) {
    const spur = tonspur.sprachen[sprache];
    it.runIf(Boolean(spur))(`${sprache}: jeder Schritt hat eine Tondatei, die zum aktuellen Sprechtext passt`, () => {
      for (const s of alleSchritte) {
        const eintrag = spur!.schritte[s.id];
        expect(eintrag, `${sprache} ${s.id}: Tondatei fehlt – vertonen.py erzeugen/pruefen/ausgeben`).toBeTruthy();
        const gesprochen = s.sprechtext?.[sprache] ?? s.text[sprache];
        expect(eintrag.text_sha, `${sprache} ${s.id}: Text geändert – neu vertonen`).toBe(textSha(gesprochen));
        expect(eintrag.datei).toBe(`/praesentation/${sprache}/${s.id}.mp3`);
        const datei = join(process.cwd(), 'public', eintrag.datei);
        expect(existsSync(datei), datei).toBe(true);
        const inhalt = readFileSync(datei);
        expect(inhalt.length).toBe(eintrag.bytes);
        expect(createHash('sha256').update(inhalt).digest('hex')).toBe(eintrag.sha256);
        expect(eintrag.dauer_s).toBeGreaterThan(0.5);
        // Rückerkennung (Whisper) der gewählten Fassung: Zeichenfehler ohne Leerzeichen, Zahlen als Wort (vertonen.py)
        expect(eintrag.rueck_cer, `${sprache} ${s.id}: ${eintrag.erkannt}`).toBeLessThanOrEqual(0.05);
      }
    });
  }
});

describe('Geometrie der Präsentation', () => {
  const basis = { fensterHoehe: 800, seitenHoehe: 4000, kopf: 80, unten: 120 };

  it('zentriert ein kleines Element im freien Bereich zwischen Kopf und Leiste', () => {
    // frei = 800 − 80 − 120 = 600; Element 200 hoch → 200 Rand oben → Element beginnt 280 px unter dem Fensterrand
    expect(scrollZiel({ ...basis, elementOben: 1500, elementHoehe: 200 })).toBe(1500 - 80 - 200);
  });

  it('setzt ein hohes Element knapp unter den Kopf', () => {
    expect(scrollZiel({ ...basis, elementOben: 1500, elementHoehe: 900 })).toBe(1500 - 80 - 16);
  });

  it('lässt die Seite stehen, wenn das Element schon ganz im freien Bereich steht', () => {
    expect(scrollZiel({ ...basis, elementOben: 300, elementHoehe: 200, aktuell: 0 })).toBe(0);
    expect(scrollZiel({ ...basis, elementOben: 1300, elementHoehe: 200, aktuell: 1000 })).toBe(1000);
    // unten von der Leiste verdeckt → scrollen
    expect(scrollZiel({ ...basis, elementOben: 600, elementHoehe: 200, aktuell: 0 })).toBe(600 - 80 - 200);
    // oben unter dem Kopf → scrollen
    expect(scrollZiel({ ...basis, elementOben: 1050, elementHoehe: 200, aktuell: 1000 })).toBe(1050 - 80 - 200);
  });

  it('scrollt nie über Seitenanfang und Seitenende hinaus', () => {
    expect(scrollZiel({ ...basis, elementOben: 50, elementHoehe: 100 })).toBe(0);
    expect(scrollZiel({ ...basis, elementOben: 3950, elementHoehe: 40 })).toBe(3200);
    expect(scrollZiel({ ...basis, seitenHoehe: 600, elementOben: 400, elementHoehe: 40 })).toBe(0);
  });

  it('sichtbarer Kasten: mit Rand, auf den Rahmen beschnitten, null wenn außerhalb', () => {
    const rahmen = { links: 0, oben: 0, breite: 1000, hoehe: 700 };
    expect(sichtbarerKasten({ links: 100, oben: 100, breite: 200, hoehe: 50 }, rahmen)).toEqual({
      links: 92,
      oben: 92,
      breite: 216,
      hoehe: 66,
    });
    expect(sichtbarerKasten({ links: 100, oben: 650, breite: 200, hoehe: 400 }, rahmen)?.hoehe).toBe(700 - 2 - 642);
    expect(sichtbarerKasten({ links: 100, oben: 900, breite: 200, hoehe: 50 }, rahmen)).toBeNull();
  });

  it('gleicher Pfad ohne Schrägstrich am Ende', () => {
    expect(gleicherPfad('/tr/', '/tr')).toBe(true);
    expect(gleicherPfad('/', '/')).toBe(true);
    expect(gleicherPfad('/quran/1', '/quran')).toBe(false);
  });
});

describe('Einstieg mitten in der Präsentation (Zurück, Weiter)', () => {
  const s = (kapitel: number, seite: string | null, als: 'admin' | 'lehrkraft' | null = null) => ({
    kapitel,
    seite,
    anmelden: als ? { als, ziel: als === 'admin' ? '/verwaltung' : '/mein-bereich' } : null,
  });

  it('spult vom letzten Schritt mit Seite vor', () => {
    const schritte = [s(0, '/'), s(0, null), s(0, null), s(1, '/quran'), s(1, null)];
    expect(startpunkt(schritte, 2)).toBe(0);
    expect(startpunkt(schritte, 3)).toBe(3);
    expect(startpunkt(schritte, 4)).toBe(3);
  });

  it('meldet sich in derselben Szene vorher wieder an', () => {
    const schritte = [
      s(0, '/'),
      s(1, '/verwaltung', 'admin'),
      s(1, '/verwaltung/benutzer'),
      s(2, '/mein-bereich', 'lehrkraft'),
      s(2, null),
    ];
    expect(startpunkt(schritte, 2)).toBe(1);
    expect(startpunkt(schritte, 4)).toBe(3);
    expect(startpunkt(schritte, 0)).toBe(0);
  });

  it('jeder Schritt des echten Ablaufs hat einen Startpunkt mit Seite', () => {
    for (const sprache of PRAESENTATION_SPRACHEN) {
      const schritte = ablauf(sprache, { vorfuehrung: true });
      schritte.forEach((_, i) => expect(schritte[startpunkt(schritte, i)].seite, `${sprache} ${i}`).toBeTruthy());
    }
  });
});
