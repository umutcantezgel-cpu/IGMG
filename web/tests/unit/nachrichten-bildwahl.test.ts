import { describe, expect, it } from 'vitest';
import { dingFuerNachricht, istTrauer } from '@/components/website/nachrichten/bildwahl';
import { dingFuerTermin } from '@/components/website/veranstaltungen/bildwahl';
import { DINGNAMEN } from '@/components/website/ornament/Dinge';
import { dingFuerThema } from '@/components/website/wissen/themenbild';

const ding = (titel: string, kategorie = 'gemeinde') => dingFuerNachricht({ titel, kategorie });

describe('Zeichnung für Beiträge ohne Foto (ADR 0055, Welle 13)', () => {
  it.each([
    ['Neue Gebetszeiten für den Winter', 'uhr'],
    ['Ramadan 2024: Programm und Zeiten', 'datteln'],
    ['Gemeinschaftsküche erweitert', 'kessel'],
    ['Gemeinschaftsküche: Hilfe für Bedürftige', 'sadakastein'],
    ['Neuer Imam stellt sich vor', 'kanzel'],
    ['Neue Korankurse für Erwachsene starten', 'buch'],
    ['Jugendcamp 2024 Anmeldungen offen', 'zelt'],
    ['Moscheeerweiterung genehmigt', 'plan'],
    ['Interreligiöser Dialog erfolgreich', 'tee'],
    ['Eröffnung der neuen Fatih-Moschee', 'tuer'],
    ['HADSCH-INFORMATIONSABEND', 'koffer'],
  ])('Stichwort im Titel: %s', (titel, erwartet) => {
    expect(ding(titel)).toBe(erwartet);
  });

  it('nimmt ohne Stichwort die Rubrik', () => {
    expect(ding('Neues aus der Gruppe', 'bildung')).toBe('tafel');
    expect(ding('Neues aus der Gruppe', 'soziales')).toBe('tee');
    expect(ding('Neues aus der Gruppe', 'veranstaltung')).toBe('kalender');
  });

  it('lässt sonst die Fliese stehen, auch bei Trauer', () => {
    expect(ding('Neues aus der Gruppe')).toBeNull();
    expect(ding('Neues aus der Gruppe', 'neuigkeiten')).toBeNull();
    expect(ding('Neues aus der Gruppe', 'unbekannt')).toBeNull();
    expect(ding('Trauer um den früheren Imam', 'religioes')).toBeNull();
    // Dieselbe Regel hält in der Verwaltung „Es hängt.“ zurück (neuigkeiten/[id])
    expect(istTrauer('CENAZE: Vefat haberi')).toBe(true);
    expect(istTrauer('Neue Gebetszeiten für den Winter')).toBe(false);
  });

  it('trifft nur ganze Wörter, wo ein Teilwort täuscht', () => {
    expect(ding('Danke für Ihr Interesse')).toBeNull();
    expect(ding('Neue Interessen, neue Gruppen')).toBeNull();
    expect(ding('Ein Rückblick mit Auswahl')).toBeNull();
    expect(ding('Tag der Umwelt und der Kursivschrift')).toBeNull();
  });
});

describe('Zeichnung eines Themas', () => {
  it('kennt die Themen; „Allah“ und neue Themen bleiben reine Geometrie', () => {
    expect(DINGNAMEN).toContain(dingFuerThema('mosque'));
    expect(DINGNAMEN).toContain(dingFuerThema('hajj-umrah'));
    expect(dingFuerThema('allah')).toBeNull();
    expect(dingFuerThema('neues-thema')).toBeNull();
  });
});

describe('Zeichnung für Termine ohne Foto (ADR 0055, Welle 16)', () => {
  const termin = (titel: string, kategorie = 'gemeinde') => dingFuerTermin({ titel, kategorie });

  it.each([
    ['Arabisch Sprachkurs', 'handschrift'],
    ["Wöchentlicher Qur'an Kurs", 'buch'],
    ['Frauenkreis - Islamische Erziehung', 'regal'],
    ['Junge Schwestern Kreis', 'laterne'],
    ['Islamisches Familienfest', 'zelt'],
    ['Freitagsgebet mit Khutba', 'kanzel'],
    ['Frauen-Kochkurs', 'kessel'],
  ])('Stichwort im Titel: %s', (titel, erwartet) => {
    expect(termin(titel)).toBe(erwartet);
  });

  it('nimmt sonst die Rubrik; Trauer und unbekannte Rubriken behalten die Fliese', () => {
    expect(termin('Offene Runde', 'gebet')).toBe('gebetsraum');
    expect(termin('Offene Runde', 'unbekannt')).toBeNull();
    expect(termin('Trauerfeier', 'gemeinde')).toBeNull();
  });
});
