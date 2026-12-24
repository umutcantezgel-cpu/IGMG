import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { wissenAnzeige } from '@/components/website/wissen/anzeige';
import { baueMenues } from '@/components/website/navigation';
import { DINGNAMEN } from '@/components/website/ornament/Dinge';
import { hatText } from '@/components/website/wissen/fertig';
import { wissenInhalt } from '@/components/website/wissen/inhalt';
import { themaWeiter } from '@/components/website/wissen/ThemaWeiter';
import { einbandFuerThema, wegeFuerThema } from '@/components/website/wissen/themenwege';
import type { WissenTexte } from '@/components/website/wissen/typen';
import { WissenInhalte } from '@/components/website/wissen/WissenInhalte';
import { pfadFuer } from '@/i18n/navigation';
import { NETZWERK_SCHLUESSEL } from '@/lib/dachverband/netzwerk';
import type { WissensThema } from '@/server/queries/wissen';

/**
 * Islamisches Wissen ohne Platzhalter der Gemeinde (Vorstellung 23.11.2026): Autorzeile nur mit gepflegtem Namen, Videos
 * nur mit YouTube-ID (sonst gäbe es nichts anzusehen), Experten nur mit gepflegtem Namen – ihre übrigen Angaben leer,
 * solange sie Platzhalter sind. Nichts wird erfunden; die Daten bleiben, wie sie sind.
 */
const INHALT = wissenInhalt.parse({
  artikel: [
    {
      schluessel: 'a1',
      thema: 'allah',
      titel: { de: 'Erster Artikel', tr: 'İlk makale' },
      autor: '[Name – Autor/in 1]',
      lesezeit: '5 min',
      datum: '2024-01-15',
      text: { de: 'Beispieltext eins.' },
    },
    {
      schluessel: 'a2',
      thema: 'quran',
      titel: { de: 'Zweiter Artikel' },
      autor: 'Testperson Eins',
      lesezeit: '8 min',
      text: { de: 'Beispieltext zwei.' },
    },
    { schluessel: 'a3', thema: 'mosque', titel: { de: 'Artikel ohne Text' }, autor: 'Testperson Eins', lesezeit: '6 min' },
  ],
  videos: [
    { schluessel: 'v1', thema: 'islam', titel: { de: 'Ohne Quelle' }, dauer: '5 min', beschreibung: { de: 'Beschreibung eins.' } },
    {
      schluessel: 'v2',
      thema: 'fivestoesarz',
      titel: { de: 'Mit Quelle', en: 'With source' },
      dauer: '',
      beschreibung: { de: 'Ein Film. Gezeigt am [Datum – von der Gemeinde].' },
      youtubeId: 'ytTuELK2slU',
    },
  ],
  experten: [
    {
      schluessel: 'e1',
      name: '[Name – Gelehrte/r 1]',
      fachgebiet: { de: '[Fachgebiet]' },
      institution: '[Institution]',
      bio: { de: '[Bio]' },
      anzahlArtikel: '[Anzahl]',
    },
    {
      schluessel: 'e2',
      name: 'Testperson Zwei',
      fachgebiet: { de: 'Koranwissenschaft' },
      institution: '[Institution]',
      bio: { de: '[Bio]' },
      anzahlArtikel: '3',
    },
  ],
});
const TEXTE = { vorschau: (titel: string) => `Vorschaubild: ${titel}`, youtube: 'Auf YouTube ansehen' };

describe('wissenAnzeige', () => {
  it('Artikel ohne Text entfallen; ein Autorenname als Platzhalter ergibt null, ein gepflegter Name bleibt (in tr/en mit lang="de")', () => {
    const de = wissenAnzeige(INHALT, 'de', TEXTE).artikel;
    expect(de.map((a) => a.schluessel)).toEqual(['a1', 'a2']);
    expect(de[0].autor).toBeNull();
    expect(de[1].autor).toEqual({ text: 'Testperson Eins', lang: undefined });
    expect(de[1].datum).toBe('');
    const tr = wissenAnzeige(INHALT, 'tr', TEXTE).artikel;
    expect(tr[0].titel).toEqual({ text: 'İlk makale', lang: undefined });
    expect(tr[1].autor).toEqual({ text: 'Testperson Eins', lang: 'de' });
  });

  it('Videos nur mit YouTube-ID: Link fertig vom Server, Beschreibung ohne den Satz mit Platzhalter', () => {
    const videos = wissenAnzeige(INHALT, 'de', TEXTE).videos;
    expect(videos.map((v) => v.schluessel)).toEqual(['v2']);
    expect(videos[0].vorschau).toBe('Vorschaubild: Mit Quelle');
    expect(videos[0].beschreibung.text).toBe('Ein Film.');
    const link = renderToStaticMarkup(<>{videos[0].link}</>);
    expect(link).toContain('href="https://www.youtube.com/watch?v=ytTuELK2slU"');
    expect(link).toContain('aria-label="Auf YouTube ansehen: Mit Quelle"');
  });

  it('Experten nur mit gepflegtem Namen; Angaben, die noch Platzhalter sind, kommen leer an', () => {
    const experten = wissenAnzeige(INHALT, 'en', TEXTE).experten;
    expect(experten).toEqual([
      {
        schluessel: 'e2',
        name: { text: 'Testperson Zwei', lang: 'de' },
        fachgebiet: { text: 'Koranwissenschaft', lang: 'de' },
        institution: { text: '', lang: 'de' },
        bio: { text: '', lang: 'de' },
        anzahlArtikel: { text: '3', lang: 'de' },
      },
    ]);
  });

  it('nirgends bleibt ein Platzhalter in eckigen Klammern', () => {
    for (const sprache of ['de', 'tr', 'en'] as const) {
      const { artikel, videos, experten } = wissenAnzeige(INHALT, sprache, TEXTE);
      // Alle Zeichenketten der Anzeige-Daten (ohne das fertige Link-Element der Videos)
      const texte = JSON.stringify({ artikel, videos: videos.map((v) => ({ ...v, link: null })), experten }, (_k, wert: unknown) =>
        typeof wert === 'string' ? wert.replace(/[[\]]/g, (z) => (z === '[' ? '⟦' : '⟧')) : wert,
      );
      expect(texte).not.toMatch(/⟦[^⟧]*⟧/);
    }
  });
});

/** Welle 25: Suche und Reiter gibt es erst, wenn es etwas zu suchen gibt */
describe('WissenInhalte', () => {
  const eintrag = (i: number) => ({ schluessel: `n${i}`, thema: 'allah', titel: { de: `Eintrag ${i}` }, text: { de: 'Beispieltext.' } });
  const html = (artikel: number) => {
    const inhalt = wissenInhalt.parse({
      artikel: Array.from({ length: artikel }, (_, i) => ({ ...eintrag(i), autor: 'Testperson Eins', lesezeit: '5 min' })),
      videos: [
        { schluessel: 'v', thema: 'allah', titel: { de: 'Film' }, dauer: '', beschreibung: { de: 'Ein Film.' }, youtubeId: 'ytTuELK2slU' },
      ],
    });
    const texte = new Proxy({}, { get: (_, k) => String(k) }) as WissenTexte;
    return renderToStaticMarkup(
      <WissenInhalte sprache="de-DE" texte={texte} themen={[]} {...wissenAnzeige(inhalt, 'de', TEXTE)} uebersicht />,
    );
  };
  it('unter fünf Einträgen: ein offenes Buch und die Videos, kein Suchfeld, kein Reiter, nichts verborgen', () => {
    const wenig = html(1);
    expect(wenig).toContain('class="aufschlag');
    expect(wenig).toContain('Film');
    for (const weg of ['type="search"', 'role="tab', 'hidden=""']) expect(wenig).not.toContain(weg);
  });
  it('ab fünf Einträgen: Suche und Reiter kommen von selbst wieder', () => {
    const viel = html(4);
    expect(viel).toContain('type="search"');
    expect(viel.match(/role="tab"/g)).toHaveLength(2);
    expect(viel.match(/role="tabpanel"/g)).toHaveLength(2);
  });
});

/** Welle 21: An der Wand steht nur, was einen Text hat */
describe('hatText', () => {
  const thema = (slug: string, inhalt: WissensThema['inhalt'] = null) => ({ slug, inhalt }) as WissensThema;
  it('Erklärtext oder ausgeschriebener Artikel zählen, ein bloßer Titel nicht', () => {
    expect(hatText(thema('hajj-umrah', { de: { type: 'doc' } }), INHALT)).toBe(true);
    expect(hatText(thema('allah'), INHALT)).toBe(true);
    expect(hatText(thema('mosque'), INHALT)).toBe(false);
    expect(hatText(thema('ummah'), INHALT)).toBe(false);
  });
});

/** Welle 20: Kein Thema endet leer, und das Buch am Seitenende führt durch die Themen statt durchs Menü */
describe('Wege eines Themas', () => {
  const THEMEN = [
    ...['allah', 'fivestoesarz', 'mosque', 'jihad', 'worship', 'faith', 'islam', 'quran', 'prophet', 'sunnah', 'community', 'ummah'],
    ...['hajj-umrah', 'islamic-calendar', 'zakat-fitra-qurban', 'friday-prayer', 'neues-thema'],
  ];
  const menue = baueMenues(
    (s) => s,
    (z) => pfadFuer(z, 'de'),
  )
    .flatMap((m) => m.punkte)
    .map((p) => p.schluessel);

  it.each(THEMEN)('%s: mindestens drei Wege mit „Fragen Sie uns“, jeder zu einer vorhandenen Seite, keiner doppelt', (slug) => {
    const { haus, verband } = wegeFuerThema(slug);
    expect(haus.length + verband.length + 1).toBeGreaterThanOrEqual(3);
    for (const k of haus) expect(menue).toContain(k);
    for (const k of verband) expect(NETZWERK_SCHLUESSEL).toContain(k);
    expect(new Set([...haus, ...verband]).size).toBe(haus.length + verband.length);
    // Ohne eigenen Gegenstand („Allah“, neue Themen) reine Geometrie
    expect([...DINGNAMEN, 'sternfliese']).toContain(einbandFuerThema(slug).ding);
  });

  it('der Einband trägt das nächste Thema, nach dem letzten und bei einem unbekannten die Übersicht', () => {
    const themen = ['allah', 'quran'].map((schluessel) => ({ schluessel, label: { text: schluessel } }));
    const nach = (slug: string) =>
      themaWeiter(themen, slug, (z) => pfadFuer(z, 'de'), { naechster: 'Nächstes Thema', uebersicht: 'Übersicht', themen: 'Themen' });
    expect(nach('allah')).toMatchObject({ label: 'quran', href: '/islamisches-wissen/quran', rel: 'next', einband: { ding: 'buch' } });
    for (const slug of ['quran', 'fehlt'])
      expect(nach(slug)).toMatchObject({ label: 'Übersicht', href: '/islamisches-wissen', einband: { ding: 'regal' } });
  });
});
