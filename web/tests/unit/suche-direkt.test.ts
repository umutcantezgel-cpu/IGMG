import { describe, expect, it } from 'vitest';
import { direktZiele, type VerzeichnisEintrag } from '@/lib/suche/direkt';
import { SOFORT_MAX, sofortEintrag } from '@/lib/suche/sofort';
import { baueMenues } from '@/components/website/navigation';
import suche from '../../messages/bereiche/suche.json';
import de from '../../messages/de.json';
import en from '../../messages/en.json';
import tr from '../../messages/tr.json';

const seite = (schluessel: string, titel: string, text: string, stichworte = '') =>
  sofortEintrag({ art: 'seite', titel, text, href: `/${schluessel}`, stichworte, schluessel, bereich: 'islam' });
const sure = (nr: number, titel: string, ar: string, verse = 83) =>
  sofortEintrag({ art: 'sure', titel, text: `Sure ${nr}`, href: `/quran/${nr}`, nr, ar, verse });

const VERZEICHNIS: VerzeichnisEintrag[] = [
  seite('ramadan', 'Ramadan', 'Imsakiye, Teravih und Fastenzeiten'),
  seite('spenden', 'Spenden', 'Bankverbindung und GiroCode'),
  seite('quran', 'Quran', 'Koran lesen und studieren'),
  sofortEintrag({ art: 'termin', titel: 'Jugendgruppe Treffen', text: 'Veranstaltung', href: '/veranstaltungen/jugendgruppe-treffen' }),
  sure(1, 'Al-Faatiha', 'الفاتحة'),
  sure(36, 'Yaseen', 'يس'),
  sure(55, 'Ar-Rahmaan', 'الرحمن'),
];
const namen = (q: string, alles?: boolean) => direktZiele(VERZEICHNIS, q, alles).map((z) => z.nr ?? z.href);

describe('direkte Ziele der Suche', () => {
  it('springt zu einem Vers, den es gibt', () => {
    expect(direktZiele(VERZEICHNIS, '36:12')).toMatchObject([{ art: 'sure', nr: 36, titel: 'Yaseen 36:12', href: '/quran/36#v12' }]);
    expect(direktZiele(VERZEICHNIS, 'fatiha 5')).toMatchObject([{ nr: 1, href: '/quran/1#v5' }]);
    expect(direktZiele(VERZEICHNIS, '36:99')).toEqual([]);
  });

  it('findet Seiten über Titel und Beschreibung, Suren über Umschrift und arabischen Namen', () => {
    expect(namen('ramadan')).toEqual(['/ramadan']);
    expect(namen('Teravih')).toEqual(['/ramadan']);
    expect(namen('Koran lesen')).toEqual(['/quran']);
    expect(namen('Fatiha')).toEqual([1]);
    expect(namen('Yasin')).toEqual([36]);
    expect(namen('الرحمن')).toEqual([55]);
  });

  it('bleibt bei fremden Begriffen leer und zeigt höchstens sechs', () => {
    expect(namen('xyzunbekannt')).toEqual([]);
    const viele = Array.from({ length: 20 }, (_, i) => sure(i + 1, `Test ${i}`, ''));
    expect(direktZiele(viele, 'test')).toHaveLength(SOFORT_MAX);
  });

  it('Termine, Neuigkeiten und Themen nur, wenn der Volltext nichts gefunden hat; jedes Ziel einmal', () => {
    expect(namen('jugendgruppe')).toEqual([]);
    expect(namen('jugendgruppe', true)).toEqual(['/veranstaltungen/jugendgruppe-treffen']);
    expect(direktZiele([VERZEICHNIS[0], VERZEICHNIS[0]], 'ramadan')).toHaveLength(1);
  });
});

/** Wörter, die Besucher eintippen und die keine Überschrift nennt: jedes führt zu der Seite, die etwas dazu sagt */
describe('Stichworte der Seiten', () => {
  const FAELLE = {
    de: {
      cuma: 'gebetszeiten',
      beten: 'gebetszeiten',
      heute: 'gebetszeiten',
      adresse: 'kontakt',
      Öffnungszeiten: 'kontakt',
      Parkplatz: 'kontakt',
      'deutsch lernen': 'lern-app',
      'kuran kursu': 'korankurse',
    },
    tr: {
      cuma: 'gebetszeiten',
      bugün: 'gebetszeiten',
      adres: 'kontakt',
      'açılış saatleri': 'kontakt',
      otopark: 'kontakt',
      'almanca öğrenmek': 'lern-app',
      'kuran kursu': 'korankurse',
    },
    en: {
      today: 'gebetszeiten',
      address: 'kontakt',
      'opening hours': 'kontakt',
      parking: 'kontakt',
      'learn german': 'lern-app',
      'kuran kursu': 'korankurse',
    },
  } as const;
  for (const sprache of ['de', 'tr', 'en'] as const)
    it(sprache, () => {
      const seiten = Object.entries(suche[sprache].suche.stichworte).map(([k, w]) => seite(k, k, '', w));
      for (const [wort, ziel] of Object.entries(FAELLE[sprache]))
        expect(
          direktZiele(seiten, wort).map((z) => z.schluessel),
          wort,
        ).toContain(ziel);
    });
});

/** Dieselben Seiten in derselben Reihenfolge wie im Verzeichnis (`verzeichnis.ts`): Die richtige steht oben, nicht irgendwo */
describe('Kosten, Trauerfall und Nikah: ein Wort, die richtige Seite zuerst', () => {
  const KOPF = { de: de.kopf, tr: tr.kopf, en: en.kopf } as Record<'de' | 'tr' | 'en', unknown>;
  const ZIEL = {
    korankurse: ['Kosten', 'Beitrag', 'Aidat', 'Kindergarten', 'Anasınıfı', 'anasinifi'],
    todesfall: ['Todesfall', 'Trauer', 'cenaze', 'vefat', 'taziye'],
    kontakt: ['Nikah', 'nikâh'],
  };
  const NUR_HIER = {
    de: { korankurse: ['was kostet der Kurs', 'Kursbeitrag'], todesfall: ['Beerdigung', 'gestorben'], kontakt: ['Hochzeit'] },
    tr: { korankurse: ['ücret', 'aidat ne kadar'], todesfall: ['cenaze için', 'başsağlığı'], kontakt: ['düğün'] },
    en: { korankurse: ['how much do the courses cost', 'fees'], todesfall: ['funeral', 'death'], kontakt: ['wedding'] },
  };
  /** Deutsche Wörter, die im englischen Verzeichnis nichts verloren haben („tod“ träfe „today“) */
  const NICHT_EN = new Set(['Kosten', 'Beitrag', 'Todesfall', 'Trauer']);
  for (const sprache of ['de', 'tr', 'en'] as const)
    it(sprache, () => {
      const kopf = KOPF[sprache] as Record<string, string>;
      const worte = suche[sprache].suche.stichworte as Record<string, string>;
      const verzeichnis = [
        seite('todesfall', suche[sprache].suche.todesfall, 'UKBA', worte.todesfall),
        ...baueMenues(
          (k) => kopf[k] ?? k,
          () => '/',
          { newsletter: true, hatim: true, lernApp: '/lern-app/de' },
        ).flatMap((m) => m.punkte.map((p) => seite(p.schluessel, p.label, p.beschreibung, worte[p.schluessel]))),
        seite('mitglied-werden', 'Mitglied', '', worte['mitglied-werden']),
      ];
      for (const [ziel, liste] of Object.entries(ZIEL))
        for (const wort of [...liste, ...NUR_HIER[sprache][ziel as keyof typeof ZIEL]])
          if (sprache !== 'en' || !NICHT_EN.has(wort)) expect(direktZiele(verzeichnis, wort)[0]?.schluessel, wort).toBe(ziel);
    });
});
