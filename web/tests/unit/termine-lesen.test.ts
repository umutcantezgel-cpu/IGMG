import { describe, expect, it } from 'vitest';
import { liesTermin, tagePlus, wochentagVon, type Kontext, type Lesung, type Wahl } from '@/lib/termine/lesen';
import { liesNachricht } from '@/lib/termine/nachricht';

/** Mittwoch, 23.12.2026, 14:30 Uhr; Gebetszeiten wie im echten Fenster von gestern bis in 45 Tagen, erfunden und jeden Tag gleich */
const HEUTE = '2026-12-23';
const zeiten = { imsak: '06:28', gunes: '08:12', ogle: '12:24', ikindi: '14:02', aksam: '16:28', yatsi: '18:12' };
const fenster = (heute: string, z = zeiten) =>
  Array.from({ length: 47 }, (_, i) => ({ datum: tagePlus(heute, i - 1), ...z, quelle: 'berechnet' as const, vorlaeufig: true }));
const K: Kontext = { heute: HEUTE, jetzt: '14:30', gebete: fenster(HEUTE) };
const lies = (satz: string, wahl?: Wahl, k: Kontext = K) => liesTermin(satz, k, wahl);
const kurz = (l: Lesung) =>
  [l.datum ?? '?', l.ganztaegig ? 'ganztägig' : l.beginn ? `${l.beginn}${l.ende ? `–${l.ende}` : ''}` : '?'].join(' ');

describe('Sätze, die eindeutig sind', () => {
  it.each([
    // Gebetszeiten, Deutsch
    ['Fr nach Asr', '2026-12-25 14:02'],
    ['fr nach asr', '2026-12-25 14:02'],
    ['nach dem Asr-Gebet am Samstag', '2026-12-26 14:02'],
    ['Samstag 30 Min. vor Maghrib', '2026-12-26 15:58'],
    ['eine halbe Stunde nach dem Maghrib-Gebet am Sa', '2026-12-26 16:58'],
    ['Do zwischen Maghrib und Isha', '2026-12-24 16:28–18:12'],
    ['31.12. nach Isha', '2026-12-31 18:12'],
    ['Sa 14 Uhr bis Maghrib', '2026-12-26 14:00–16:28'],
    // Gebetszeiten, Türkisch
    ['Cuma ikindiden sonra', '2026-12-25 14:02'],
    ['cumaya ikindiden sonra', '2026-12-25 14:02'],
    ['CUMA İKİNDİDEN SONRA', '2026-12-25 14:02'],
    ['yarın akşam yatsıdan sonra', '2026-12-24 18:12'],
    ['bugün ikindiden yarım saat sonra', '2026-12-23 14:32'],
    ['bu akşam namazından sonra', '2026-12-23 16:28'],
    ['yatsıdan 15 dk önce cuma', '2026-12-25 17:57'],
    ['akşamla yatsı arası perşembe', '2026-12-24 16:28–18:12'],
    ['31 Aralık 2026 yatsıdan sonra', '2026-12-31 18:12'],
    ['haftaya cuma yatsıdan sonra', '2027-01-01 18:12'],
    // Uhrzeiten, Deutsch
    ['Sa 10–12', '2026-12-26 10:00–12:00'],
    ['Samstag von 10 bis 12', '2026-12-26 10:00–12:00'],
    ['Sa 11-1', '2026-12-26 11:00–13:00'],
    ['Sa abends 7-9', '2026-12-26 19:00–21:00'],
    ['Samstag Morgen um 9', '2026-12-26 09:00'],
    ['Freitagabend 8 Uhr', '2026-12-25 20:00'],
    ['heute Abend um 7', '2026-12-23 19:00'],
    ['morgen um 18 Uhr', '2026-12-24 18:00'],
    ['übermorgen 18.30 Uhr', '2026-12-25 18:30'],
    ['Sa halb acht abends', '2026-12-26 19:30'],
    ['Sa 14h30', '2026-12-26 14:30'],
    ['Samstag 10.30', '2026-12-26 10:30'],
    ['Fr 18:00 Uhr – Ende 21 Uhr', '2026-12-25 18:00–21:00'],
    ['Fr nach Asr 16:30', '2026-12-25 16:30'],
    ['Sa ganztägig', '2026-12-26 ganztägig'],
    ['in 2 Wochen am Samstag 14 Uhr', '2027-01-09 14:00'],
    ['Freitag in einer Woche 18 Uhr', '2027-01-01 18:00'],
    ['nächste Woche Freitag 19 Uhr', '2027-01-01 19:00'],
    // Uhrzeiten, Türkisch
    ["Cumartesi akşam 7'de", '2026-12-26 19:00'],
    ["Pazar 14'ten 17'ye kadar", '2026-12-27 14:00–17:00'],
    ['Pazar 14-17 arası', '2026-12-27 14:00–17:00'],
    ["salı günü 17.30'da", '2026-12-29 17:30'],
    ['cuma akşamı 8', '2026-12-25 20:00'],
    ["bu cumartesi öğleden sonra 3'te", '2026-12-26 15:00'],
    ["pazar sabahı kahvaltı 10'da", '2026-12-27 10:00'],
    ['pazar bütün gün', '2026-12-27 ganztägig'],
    ['Pzt 18:00', '2026-12-28 18:00'],
    // Daten; ohne Jahr gilt der nächste solche Tag, auch über Neujahr
    ['Sa 2.1. 18 Uhr', '2027-01-02 18:00'],
    ['am 10. Januar um 14 Uhr', '2027-01-10 14:00'],
    ['10 Ocak Pazar 13:00', '2027-01-10 13:00'],
    ['10.1.27 14-16 Uhr', '2027-01-10 14:00–16:00'],
    ['ab 18 Uhr am 5.1', '2027-01-05 18:00'],
    ['Sonntag, den 10. um 14 Uhr', '2027-01-10 14:00'],
    // Was dazwischensteht, stört nicht
    ['Kinder von 7 bis 12 Jahren Sa 14 Uhr', '2026-12-26 14:00'],
    ['Anmeldung bis Freitag, Beginn Sonntag 14 Uhr', '2026-12-27 14:00'],
    ["5 Ocak'a kadar kayıt, kermes 9 Ocak 12:00", '2027-01-09 12:00'],
  ])('%s', (satz, soll) => {
    const l = lies(satz);
    expect(kurz(l)).toBe(soll);
    expect(l.fragen).toEqual([]);
  });
});

describe('Unklares wird gefragt, nie geraten', () => {
  it.each([
    ['Sa um 7', 'zeit', ['07:00', '19:00']],
    ['Sa 7 Uhr', 'zeit', ['07:00', '19:00']],
    ['Cumartesi yedi buçukta', 'zeit', ['07:30', '19:30']],
    ['Mittwoch 18 Uhr', 'tag', ['2026-12-23', '2026-12-30']],
    ['nächsten Freitag 19 Uhr', 'tag', ['2026-12-25', '2027-01-01']],
    ['gelecek cuma 19:00', 'tag', ['2026-12-25', '2027-01-01']],
    ['Fr 2.1. 18 Uhr', 'tag', ['2027-01-01', '2027-01-02']],
    ['20.12. 18 Uhr', 'tag', ['2026-12-20', '2027-12-20']],
    ['Sa oder So 14 Uhr', 'tag', ['2026-12-26', '2026-12-27']],
    ['10./11. Januar ab 10 Uhr', 'tag', ['2027-01-10', '2027-01-11']],
    ['Fr 1', 'tag', ['2026-12-25', '2027-01-01']],
    ['Fr nach Asr 13:00', 'zeit', ['13:00', '14:02']],
    ['Fr nach dem Gebet', 'gebet', ['imsak', 'ogle', 'ikindi', 'aksam', 'yatsi']],
    ['Cuma namazından sonra', 'cuma', [30, 45, 60]],
    ['jeden zweiten Samstag 10 Uhr', 'serie', ['zweiwoechig', 'monatlich']],
  ])('%s', (satz, art, antworten) => {
    const l = lies(satz);
    expect(l.fragen).toHaveLength(1);
    expect(l.fragen[0]).toMatchObject({ art, antworten });
    if (art === 'tag') expect(l.datum).toBeNull();
    if (art !== 'tag' && art !== 'serie') expect(l.beginn).toBeNull();
  });

  it('die Antwort schließt die Frage', () => {
    expect(kurz(lies('Sa um 7', { beginn: '19:00' }))).toBe('2026-12-26 19:00');
    expect(kurz(lies('Mittwoch 18 Uhr', { datum: '2026-12-30' }))).toBe('2026-12-30 18:00');
    expect(kurz(lies('Fr nach dem Gebet', { gebet: 'aksam' }))).toBe('2026-12-25 16:28');
    expect(kurz(lies('Cuma namazından sonra', { versatz: 45 }))).toBe('2026-12-25 13:09');
    expect(kurz(lies('Sa', { gebet: 'yatsi' }))).toBe('2026-12-26 18:12');
    expect(kurz(lies('19:00', { datum: '2026-12-26' }))).toBe('2026-12-26 19:00');
    expect(lies('jeden zweiten Samstag 10 Uhr', { serie: 'zweiwoechig' }).serie).toMatchObject({ art: 'woechentlich', intervall: 2 });
    // Eine Antwort, die nicht zur Auswahl steht, zählt nicht
    expect(lies('Sa um 7', { beginn: '11:00' }).beginn).toBeNull();
  });

  it('„nach Asr“ lässt sich um +10 und +20 schieben, ein genannter Abstand bleibt', () => {
    expect(lies('Fr nach Asr').gebet).toMatchObject({ name: 'ikindi', versatz: 0, genau: false, uhr: '14:02', vorlaeufig: true });
    expect(lies('Fr nach Asr', { versatz: 20 }).beginn).toBe('14:22');
    expect(lies('Sa 30 Min. vor Maghrib', { versatz: 20 }).beginn).toBe('15:58');
  });

  it('„vor Asr“ ist nicht „um Asr“: Wie lange davor, wird gefragt', () => {
    for (const satz of ['Sa vor Asr', 'cumartesi ikindiden önce'])
      expect(lies(satz)).toMatchObject({ beginn: null, fehlt: [], fragen: [{ art: 'vor', grund: 'abstand', antworten: [-30, -20, -10] }] });
    expect(kurz(lies('Sa vor Asr', { versatz: -20 }))).toBe('2026-12-26 13:42');
    // Eine Uhrzeit oder ein Abstand im Satz beantwortet die Frage
    expect(kurz(lies('Sa vor Asr, 13:30'))).toBe('2026-12-26 13:30');
    expect(lies('Sa 30 Min. vor Maghrib').fragen).toEqual([]);
  });

  it('was fehlt, wird benannt', () => {
    expect(lies('Sa').fehlt).toEqual(['zeit']);
    expect(lies('19:00').fehlt).toEqual(['tag']);
    expect(lies('30 Min. vor Maghrib').fehlt).toEqual(['tag']);
    expect(lies('pazar öğleden sonra')).toMatchObject({ datum: '2026-12-27', beginn: null, fehlt: ['zeit'] });
  });
});

describe('Serien', () => {
  it.each([
    ['jeden Freitag nach Maghrib', '2026-12-25 16:28', { art: 'woechentlich', intervall: 1, tage: ['FR'] }],
    ['freitags 18 Uhr', '2026-12-25 18:00', { art: 'woechentlich', intervall: 1, tage: ['FR'] }],
    ['her cuma akşam namazından sonra', '2026-12-25 16:28', { art: 'woechentlich', intervall: 1, tage: ['FR'] }],
    ['alle zwei Wochen samstags 10-12', '2026-12-26 10:00–12:00', { art: 'woechentlich', intervall: 2, tage: ['SA'] }],
    ['iki haftada bir cumartesi 10:00', '2026-12-26 10:00', { art: 'woechentlich', intervall: 2, tage: ['SA'] }],
    ['her ayın ilk cuması yatsıdan sonra', '2027-01-01 18:12', { art: 'monatlich_wochentag', position: 1 }],
    ['jeden 1. Freitag im Monat 19 Uhr', '2027-01-01 19:00', { art: 'monatlich_wochentag', position: 1 }],
    ['her ayın son pazarı 14:00', '2026-12-27 14:00', { art: 'monatlich_wochentag', position: -1 }],
  ])('%s', (satz, soll, serie) => {
    const l = lies(satz);
    expect(kurz(l)).toBe(soll);
    expect(l.serie).toMatchObject(serie);
  });
  it('„montags bis freitags“ meint alle fünf Tage', () => {
    expect(lies('montags bis freitags 17-19 Uhr').serie?.tage).toEqual(['MO', 'TU', 'WE', 'TH', 'FR']);
  });
});

describe('Kalender: Zeitumstellung, Schalttag, Grenzen der Tabelle', () => {
  const maerz: Kontext = {
    heute: '2027-03-24',
    gebete: fenster('2027-03-24').map((t) => (t.datum >= '2027-03-28' ? { ...t, ikindi: '17:08' } : t)),
  };
  it('der Sonntag der Umstellung nimmt die Zeit seines Tages', () => {
    expect(kurz(lies('So nach Asr', undefined, maerz))).toBe('2027-03-28 17:08');
    expect(kurz(lies('Sa nach Asr', undefined, maerz))).toBe('2027-03-27 14:02');
  });
  it('02:30 Uhr gibt es an diesem Tag nicht', () => {
    const l = lies('So 02:30 Uhr', undefined, maerz);
    expect(l.beginn).toBeNull();
    expect(l.hinweise).toContain('umstellung');
    expect(lies('Sa 02:30 Uhr', undefined, maerz).beginn).toBe('02:30');
  });
  it('Tage rechnen sich ohne Sommerzeit', () => {
    expect(wochentagVon(tagePlus('2027-03-27', 1))).toBe(0);
    expect(tagePlus('2026-10-24', 7)).toBe('2026-10-31');
    expect(tagePlus('2026-12-31', 1)).toBe('2027-01-01');
  });
  it('29. Februar: das nächste Schaltjahr; 31. Februar gibt es nicht', () => {
    expect(lies('29.2. 18 Uhr', undefined, { heute: '2027-03-24', gebete: [] }).datum).toBe('2028-02-29');
    const l = lies('31.2. 10 Uhr');
    expect(l).toMatchObject({ datum: null, beginn: '10:00', fehlt: ['tag'] });
    expect(l.hinweise).toContain('gibtEsNicht');
  });
  it('nach dem letzten bekannten Tag bleibt die Uhrzeit leer', () => {
    const l = lies('3. März nach Maghrib');
    expect(l).toMatchObject({ datum: '2027-03-03', beginn: null });
    expect(l.gebet?.uhr).toBeNull();
    expect(l.hinweise).toContain('gebetUnbekannt');
  });
  it('was vorbei ist oder über Mitternacht geht, wird gesagt', () => {
    expect(lies('heute 10 Uhr').hinweise).toContain('vergangen');
    expect(lies('Fr 20–1 Uhr')).toMatchObject({ beginn: '20:00', ende: null, hinweise: ['mitternacht'] });
  });
});

describe('Unsinn bleibt leer', () => {
  it.each([
    '',
    'hallo wie geht es',
    'Kermes',
    'So viele Leute',
    'Hayırlı cumalar',
    'hayırlı akşamlar',
    'guten Morgen',
    'abc 123',
    '???',
    'ab 7 Jahren',
    '5 € Eintritt',
    'Die Mi-Gruppe',
  ])('„%s“', (satz) => {
    const l = lies(satz);
    expect(l).toMatchObject({ datum: null, beginn: null, ende: null, ganztaegig: false, gebet: null, serie: null, fragen: [], fehlt: [] });
  });
  it('unmögliche Uhrzeiten werden nicht verbogen', () => {
    for (const satz of ['Sa 25 Uhr', 'Sa 14:75']) expect(lies(satz)).toMatchObject({ datum: '2026-12-26', beginn: null, fehlt: ['zeit'] });
  });
});

describe('Nachricht aus dem Chat', () => {
  const n = (text: string) => liesNachricht(text, K);

  it('deutsche Nachricht mit fetter Zeile, Ort und Telefonnummer', () => {
    const r = n(
      '*Großer Kermes am Samstag* 🎉\nEsselamu aleyküm liebe Geschwister,\nam Samstag, 9. Januar ab 14 Uhr findet unser Kermes statt.\n📍 Gemeindesaal\nBitte bringt Kuchen mit. Meldet euch bis Mittwoch bei der Küche, Tel. 0176 00000000.',
    );
    expect(r.titel.de).toBe('Großer Kermes');
    expect(r.ort).toBe('Gemeindesaal');
    expect(kurz(r.zeit)).toBe('2027-01-09 14:00');
    expect(r.beschreibung.de).toBe(
      'Am Samstag, 9. Januar ab 14 Uhr findet unser Kermes statt.\nBitte bringt Kuchen mit. Meldet euch bis Mittwoch bei der Küche.',
    );
    expect(r.weggelassen).toEqual({ telefon: 1, email: 0, iban: 0 });
  });

  it('türkische Nachricht: Text bleibt Türkisch, Endungen fallen nur im Titel weg', () => {
    const r = n(
      'Selamün aleyküm değerli kardeşlerimiz,\nCuma günü akşam namazından sonra camimizde gençlik sohbetimiz var. Hepiniz davetlisiniz.\nİrtibat: 0532 000 00 00',
    );
    expect(r.sprachen).toEqual(['tr']);
    expect(r.titel).toEqual({ de: '', tr: 'Gençlik sohbeti' });
    expect(kurz(r.zeit)).toBe('2026-12-25 16:28');
    expect(r.ort).toBe('Moschee');
    expect(r.beschreibung.tr).toBe('Cuma günü akşam namazından sonra camimizde gençlik sohbetimiz var. Hepiniz davetlisiniz.');
  });

  it('zweisprachige Nachricht: jede Sprache in ihr Feld', () => {
    const r = n(
      'Kadınlar Kahvaltısı\nTarih: 10 Ocak Pazar\nSaat: 10.00\nYer: Cami salonu\nHerkes bir şey getirsin.\n\nFrauenfrühstück\nSonntag, 10. Januar um 10 Uhr im Moscheesaal. Jeder bringt bitte eine Kleinigkeit mit.',
    );
    expect(r.sprachen).toEqual(['de', 'tr']);
    expect(r.titel).toEqual({ de: 'Frauenfrühstück', tr: 'Kadınlar Kahvaltısı' });
    expect(r.beschreibung.tr).toBe('Herkes bir şey getirsin.');
    expect(kurz(r.zeit)).toBe('2027-01-10 10:00');
  });

  it('„morgen“ zählt ab dem Datum der Nachricht; ohne Datum wird gefragt', () => {
    const mit = n('[22.12.26, 14:05] Name: Morgen um 19:30 Uhr Elternabend im Jugendraum.');
    expect(mit.zeit.datum).toBe('2026-12-23');
    expect(mit.titel.de).toBe('Elternabend');
    expect(mit.beschreibung.de).not.toMatch(/Name/);
    const ohne = n('Morgen um 19:30 Uhr Elternabend im Jugendraum.');
    expect(ohne.zeit).toMatchObject({ datum: null, fragen: [{ art: 'tag', grund: 'relativ', antworten: ['2026-12-23', '2026-12-24'] }] });
  });

  it('mit der Nummer geht der Name dazu, der Gruß am Ende steht nicht im Text', () => {
    const r = n('Elternabend am Samstag, 9. Januar um 15 Uhr im Gemeindesaal.\nAnmeldung bei Mustername 0176 00000000\nVesselam');
    expect(r.beschreibung.de).toBe('Elternabend am Samstag, 9. Januar um 15 Uhr im Gemeindesaal.');
    const kueche = n('Kermes am Samstag, 9. Januar um 15 Uhr.\nMeldet euch bei der Küche, Tel. 0176 00000000.');
    expect(kueche.beschreibung.de).toContain('Meldet euch bei der Küche.');
  });

  it('Nummern, Adressen und Konten kommen nirgends an; Datum und Uhrzeit bleiben stehen', () => {
    const r = n(
      'Turnier der Jugend, Sa 16.01.2027, Einlass 9:30, Beginn 10:00 Uhr. Fragen an kontakt@beispiel.example oder +49 176 0000000. Spenden: DE02 1203 0000 0000 2020 51. Anmeldung bei der Jugend (0641 000000).',
    );
    const alles = [r.titel.de, r.beschreibung.de, r.ort].join(' ');
    expect(alles).not.toMatch(/\d{6}|@|DE02|2020|\+49/);
    expect(alles).toContain('16.01.2027, Einlass 9:30, Beginn 10:00 Uhr');
    expect(r.weggelassen).toEqual({ telefon: 2, email: 1, iban: 1 });
    expect(kurz(r.zeit)).toBe('2027-01-16 10:00');
    expect(r.titel.de).toBe('Turnier der Jugend');
  });

  it.each([
    'https://wa.me/4917600000000',
    'https://api.whatsapp.com/send?phone=4917600000000&text=Hallo',
    'Tel: 176 0000000',
    'Tel.0176-00 00 00 0',
    '0176.000.0000',
    '0 532 000 00 00',
    '0 64 41 / 00 00 00',
    '5320000000',
    '+49 (0)176 0000000',
  ])('Telefonnummer in anderer Schreibweise: %s', (nummer) => {
    const r = n(
      `Unser Kermes ist am Samstag, 16.01.2027, um 14:00 Uhr im Gemeindesaal, bitte bringt Kuchen mit. ${nummer}\nEinlass ab 13:30 Uhr`,
    );
    expect(r.weggelassen.telefon).toBe(1);
    expect(`${r.titel.de} ${r.beschreibung.de}`).not.toMatch(/00 ?00|wa\.me|whatsapp|176|532/);
    // Die Zeile darunter bleibt ganz: Eine Nummer reicht nie über den Umbruch
    expect(r.beschreibung.de).toContain('16.01.2027, um 14:00 Uhr');
    expect(r.beschreibung.de).toContain('Einlass ab 13:30 Uhr');
  });

  it('ohne erkennbaren Titel bleibt er leer, eine Absage wird bemerkt', () => {
    const r = n('Morgen kein Unterricht, der Kurs fällt aus.');
    expect(r.titel).toEqual({ de: '', tr: '' });
    expect(r.zeit.hinweise).toContain('absage');
    expect(n('')).toMatchObject({ titel: { de: '', tr: '' }, ort: '', beschreibung: { de: '', tr: '' } });
  });
});
