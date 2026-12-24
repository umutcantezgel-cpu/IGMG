import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { type AbschlussTexte, ZielRing } from '@/components/lernapp/Abschluss';
import { type AbschlussKurs, AbschlussInhalt as Abschluss } from '@/components/lernapp/AbschlussInhalt';
import { Abzeichen } from '@/components/lernapp/Abzeichen';
import { FortschrittInsel } from '@/components/lernapp/inseln/FortschrittInsel';
import { type Gespielt, lektionsSchilder } from '@/components/lernapp/lektionswoerter';
import { buchstabeFuer, zeichen } from '@/lib/elifbe/alphabet';
import type { AbschlussStand } from '@/lib/lernapp/ereignisse/ableiten';
import { abzeichenArt } from '@/lib/lernapp/ereignisse/abzeichen';
import type { WochenTag } from '@/lib/lernapp/ereignisse/serie';
import { formatiere } from '@/lib/lernapp/format';
import ar from '../../../messages/lernapp/ar.json';
import de from '../../../messages/lernapp/de.json';

/**
 * Spielelemente (L7-01, ADR 0043, PLAN §8): Abschlussbildschirm mit Tagesziel-Ring, Serie und neuen Abzeichen; Formen der
 * Abzeichen je Rang; Fortschritt ohne Gerätestand. Zahlen stehen als Endwert im ersten Bild (kein Hochzählen), der Ring ist
 * statisch (ohne Übergang), Texte kommen aus den Nachrichtendateien.
 */
const HEUTE = '2026-10-21';
const WOCHE: WochenTag[] = [
  { tag: '2026-10-19', art: 'gelernt' },
  { tag: '2026-10-20', art: 'pause' },
  { tag: HEUTE, art: 'gelernt' },
  { tag: '2026-10-22', art: 'zukunft' },
  { tag: '2026-10-23', art: 'zukunft' },
  { tag: '2026-10-24', art: 'zukunft' },
  { tag: '2026-10-25', art: 'zukunft' },
];
const texte = (m: typeof de): AbschlussTexte => ({ abschluss: m.abschluss, serie: m.serie, abzeichen: m.abzeichen });
const stand = (teil: Partial<AbschlussStand['tag']> = {}, neu: string[] = []): AbschlussStand => ({
  tag: { tag: HEUTE, xp: 10, lektionen: 1, bewertungen: 3, ziel: { art: 'xp', wert: 20 }, erreicht: false, ...teil },
  serie: { laenge: 2, woche: WOCHE, heute: HEUTE, wiedereinstieg: false, pausetage: 2 },
  neu,
});

describe('Abschluss (B-30) mit Tagesziel, Serie und neuen Abzeichen', () => {
  it('Ziel offen: Endwert sofort als Text, Ring statisch zur Hälfte; Serie mit Pausetagen; keine Abzeichen-Liste', () => {
    const h = renderToStaticMarkup(<Abschluss stand={stand()} texte={texte(de)} ui="de" ziffern="oestlich" />);
    expect(h).toContain('Heute 10 von 20 XP');
    expect(h).toContain('stroke-dasharray="0.5 1"');
    expect(h).not.toMatch(/transition|animate-|linie-zeichnet/);
    expect(h).toContain('2 Lerntage in Folge');
    expect(h).toContain(formatiere(de.serie.pausetage, { n: 2 }));
    expect(h).not.toContain(de.serie.wiedereinstieg);
    expect(h).not.toContain('data-abzeichen');
  });

  it('Ziel erreicht, Wiedereinstieg, zwei neue Abzeichen mit Auftritt B-34 und Bedingung als Text', () => {
    const s = {
      ...stand({ xp: 20, erreicht: true }, ['lektionen-1', 'erstes-sprechen']),
      zielNeu: true,
      serie: { ...stand().serie, wiedereinstieg: true },
    };
    const h = renderToStaticMarkup(<Abschluss stand={s} texte={texte(de)} ui="de" ziffern="oestlich" />);
    expect(h).toContain(de.abschluss.zielErreicht);
    expect(h).toContain('stroke-dasharray="1 1"');
    expect(h).not.toContain('fertig-ziel-zeile');
    expect(h).toContain(de.serie.wiedereinstieg);
    expect(h).toContain('Neue Abzeichen');
    expect([...h.matchAll(/data-abzeichen="/g)]).toHaveLength(2);
    expect(h).toContain('Erste Lektion');
    expect(h).toContain('Die erste Sprechübung gemacht.');
    expect([...h.matchAll(/siegel-neu/g)]).toHaveLength(2);
  });

  it('Ziel schon vorher erreicht: nur noch eine Zeile mit kleinem Ring (Welle 23, D3)', () => {
    const h = renderToStaticMarkup(
      <Abschluss stand={{ ...stand({ xp: 30, erreicht: true }), zielNeu: false }} texte={texte(de)} ui="de" ziffern="oestlich" />,
    );
    expect(h).toContain(de.abschluss.zielErreicht);
    expect(h).toContain('fertig-ziel-zeile');
    expect(h).not.toMatch(/font-display text-30/);
  });

  it('kein Tagesziel: nur die XP des Tages, ohne Ring; unbekannte Abzeichen fallen weg', () => {
    const h = renderToStaticMarkup(
      <Abschluss
        stand={stand({ ziel: { art: 'kein' }, erreicht: null }, ['gibt-es-nicht'])}
        texte={texte(de)}
        ui="de"
        ziffern="oestlich"
      />,
    );
    expect(h).toContain('Heute 10 XP');
    expect(h).not.toContain('stroke-dasharray');
    expect(h).not.toContain('data-abzeichen');
  });

  it('arabische Oberfläche: östliche Ziffern, Ring gespiegelt; Lektionen als Ziel', () => {
    const h = renderToStaticMarkup(
      <Abschluss stand={stand({ ziel: { art: 'lektionen', wert: 2 } })} texte={texte(ar)} ui="ar" ziffern="oestlich" />,
    );
    expect(h).toContain('\u0661'); // östlich-arabische 1
    expect(h).toContain('rtl:-scale-x-100');
    expect(h).toContain('stroke-dasharray="0.5 1"');
  });

  it('Ring: Anteil begrenzt auf 0–1, leer ohne Bogen', () => {
    expect(renderToStaticMarkup(<ZielRing anteil={3} />)).toContain('stroke-dasharray="1 1"');
    expect(renderToStaticMarkup(<ZielRing anteil={0} />)).not.toContain('stroke-dasharray');
  });
});

/** Aufgaben mit Platzhaltern; nur die Felder, aus denen die Schilder entstehen */
const gespielt = (teil: Partial<Gespielt> = {}): Gespielt => ({
  aufgaben: [
    { typ: 'auswahl', karten: ['r:de.l1'] },
    { typ: 'paare', paare: [{ karte: 'r:de.l2' }, { karte: 'r:de.l3' }] },
    { typ: 'wortbank', karten: ['p:de.s001', 'r:de.l1'] },
    { typ: 'wortbank', karten: ['r:de.s002'] },
  ] as unknown as Gespielt['aufgaben'],
  urteile: ['richtig', 'richtig', 'richtig', 'richtig'],
  eintraege: {
    'de.l1': { text: 'Haus', artikel: 'das' },
    'de.l1@tr': { text: '[ev]' },
    'de.l2': { text: 'die Tür', artikel: 'die' },
    'de.l2@tr': { text: '[kapı]' },
    'de.l3': { text: 'gehen' },
    'de.s001': { text: 'Guten Morgen!' },
    'de.s001@tr': { text: '[günaydın]' },
    'de.s002': { text: 'Hallo, ich bin da.' },
    'de.s002@tr': { text: '[…]' },
  } as unknown as Gespielt['eintraege'],
  ziel: 'de',
  ausgang: 'tr',
  namen: de.aufgaben2.schriftAr.namen,
  ...teil,
});

describe('Wörter der Lektion (Welle 23, D2)', () => {
  it('jedes Wort einmal mit Artikel und Übersetzung; ohne Übersetzung und lange Sätze fallen weg, Sätze zuletzt', () => {
    expect(lektionsSchilder(gespielt())).toEqual([
      { id: 'de.l1', text: 'Haus', artikel: 'das', sagt: '[ev]', sagtSprache: 'tr' },
      { id: 'de.l2', text: 'die Tür', sagt: '[kapı]', sagtSprache: 'tr' },
      { id: 'de.s001', text: 'Guten Morgen!', sagt: '[günaydın]', sagtSprache: 'tr' },
    ]);
  });

  it('im ersten Versuch Falsches steht vorn, ohne Kennzeichen', () => {
    const schilder = lektionsSchilder(gespielt({ urteile: ['richtig', 'falsch', 'richtig', null] }));
    expect(schilder.map((s) => s.id)).toEqual(['de.l2', 'de.l1', 'de.s001']);
    expect(Object.keys(schilder[0]!)).not.toContain('offen');
  });

  it('Vorkurs: Buchstabe mit Namen; Wissenskurs: keine Reihe', () => {
    const schrift = [{ typ: 'schrift_ar', ziel: 'be' }] as unknown as Gespielt['aufgaben'];
    const be = buchstabeFuer('be');
    expect(be).toBeDefined();
    expect(lektionsSchilder(gespielt({ aufgaben: schrift, urteile: [null], ziel: 'ar', ausgang: 'de' }))).toEqual([
      { id: 'be', text: zeichen(be!), sagt: (de.aufgaben2.schriftAr.namen as Record<string, string>).be, buchstabe: true },
    ]);
    const wissen = [{ typ: 'wahr_falsch', schluessel: 'x' }] as unknown as Gespielt['aufgaben'];
    expect(lektionsSchilder(gespielt({ aufgaben: wissen, urteile: ['richtig'], eintraege: {} }))).toEqual([]);
  });

  it('höchstens acht Schilder, der Rest über „Alle im Wortschatz“', () => {
    const nr = Array.from({ length: 10 }, (_, i) => i);
    const kurs = {
      verzeichnis: { zielsprache: 'de', einheiten: [{ schluessel: 'e', stufe: 'A1', thema: { de: '[Thema]' }, lektionen: 3 }] },
      einheit: 'e',
      lektion: 'e.l2',
      lektionen: [
        { schluessel: 'e.l1', stuecke: 3 },
        { schluessel: 'e.l2', stuecke: 5 },
        { schluessel: 'e.l3', stuecke: 4 },
      ],
      vorher: new Set(['e.l1']),
      nachher: new Set(['e.l1', 'e.l2']),
      gespielt: gespielt({
        aufgaben: [{ typ: 'auswahl', karten: nr.map((i) => `r:w${i}`) }] as unknown as Gespielt['aufgaben'],
        urteile: ['richtig'],
        eintraege: Object.fromEntries(
          nr.flatMap((i) => [
            [`w${i}`, { text: `Wort${i}` }],
            [`w${i}@tr`, { text: `[${i}]` }],
          ]),
        ) as unknown as Gespielt['eintraege'],
      }),
    } as unknown as AbschlussKurs;
    const teppich = { einheit: de.lernpfad.einheit, fortschritt: de.lernpfad.fortschritt };
    const h = renderToStaticMarkup(<Abschluss stand={stand()} texte={{ ...texte(de), teppich }} ui="de" ziffern="oestlich" kurs={kurs} />);
    expect([...h.matchAll(/class="wortschild /g)]).toHaveLength(8);
    expect(h).toContain(de.abschluss.alleWoerter);
    expect(h).toContain('href="/lern-app/de/wortschatz"');
    // Teppich der Einheit: zwei Streifen liegen, jeder mit so vielen Stücken, wie die Lektion Aufgaben hat; der dritte ist Vorlage
    expect([...h.matchAll(/data-lage="(\w+)"/g)].map((m) => m[1])).toEqual(['liegt', 'hier', 'vorlage']);
    expect([...h.matchAll(/class="webband/g)]).toHaveLength(3 + 5);
  });
});

describe('Abzeichen: Achtstern-Varianten je Rang', () => {
  const zeichne = (id: string, offen = false) => renderToStaticMarkup(<Abzeichen art={abzeichenArt(id)!} name="[Name]" offen={offen} />);

  it('jeder Rang hat eine eigene Form (Linie, zweite Linie, Fläche, kräftig, Kranz)', () => {
    const formen = ['woerter-100', 'woerter-500', 'woerter-1000', 'woerter-2500', 'woerter-5000'].map((id) =>
      zeichne(id).replace(/data-abzeichen="[^"]*"/, ''),
    );
    expect(new Set(formen).size).toBe(5);
    expect([...formen[4]!.matchAll(/<circle /g)]).toHaveLength(8);
    expect(formen[0]).not.toContain('<circle ');
    expect(formen[0]).not.toContain('transform=');
    expect(formen[1]).toContain('transform=');
  });

  it('noch offen: blasse Linie ohne Kranz; Symbol dekorativ, Name als Text', () => {
    const h = zeichne('woerter-5000', true);
    expect(h).toContain('stroke-tinte-3');
    expect(h).not.toContain('<circle ');
    expect(h).toContain('[Name]');
    expect([...h.matchAll(/<svg[^>]*aria-hidden="true"/g)].length).toBe(2);
    expect(h).not.toContain('siegel-neu');
  });
});

describe('Fortschritt', () => {
  it('ohne Stand auf dem Gerät (Server, neues Gerät): nur der Hinweis', () => {
    const h = renderToStaticMarkup(
      <FortschrittInsel
        ui="de"
        texte={{
          fortschritt: de.fortschritt,
          serie: de.serie,
          abzeichen: de.abzeichen,
          stufen: { stufen: de.ansichten.stufen, ziel: de.kurse.ziel, fuer: de.kurse.fuer, namen: de.lernpfad.stufe },
        }}
      />,
    );
    expect(h.match(/<p/g)).toHaveLength(1);
    expect(h).toContain(`>${de.fortschritt.leer}</p>`);
  });
});
