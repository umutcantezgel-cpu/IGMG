import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ReactElement } from 'react';
import { prerenderToNodeStream } from 'react-dom/static';
import { describe, expect, it } from 'vitest';
import Dialog from '@/components/lernapp/aufgaben/Dialog';
import Geschichte from '@/components/lernapp/aufgaben/Geschichte';
import { Wahlgruppe } from '@/components/lernapp/aufgaben/Wahlgruppe';
import { InhaltText } from '@/components/lernapp/InhaltText';
import GrammatikTipp from '@/components/lernapp/aufgaben/GrammatikTipp';
import LesenFragen from '@/components/lernapp/aufgaben/LesenFragen';
import SchriftAr from '@/components/lernapp/aufgaben/SchriftAr';
import SchriftWahl from '@/components/lernapp/aufgaben/SchriftWahl';
import Schreiben from '@/components/lernapp/schreiben/Schreiben';
import Sprechen from '@/components/lernapp/sprechen/Sprechen';
import { Spieler } from '@/components/lernapp/Spieler';
import { type AufgabenProps, type SpielerTexte, STANDARD_OPTIONEN } from '@/components/lernapp/typen';
import { BUCHSTABEN as ELIFBE, buchstabeFuer } from '@/lib/elifbe/alphabet';
import { erlaubt } from '@/lib/elifbe/silben';
import { bewerte } from '@/lib/lernapp/aufgaben/bewerte';
import { brauchtHoeren, SPRECH_TYPEN } from '@/lib/lernapp/aufgaben/hilfen';
import { ablauf, bewerteGeschichte } from '@/lib/lernapp/aufgaben/auswertung/geschichte';
import { glosseFuer, glossenVerzeichnis, richtigJeFrage, stuecke } from '@/lib/lernapp/aufgaben/auswertung/lesen_fragen';
import { type Aufgabe, AufgabeSchema, type ImplementierterTyp, LektionSchema } from '@/lib/lernapp/aufgaben/schema';
import { pruefeText, wortzahl } from '@/lib/lernapp/aufgaben/auswertung/schreiben';
import { schriftOptionen } from '@/lib/lernapp/aufgaben/auswertung/schrift_ar';
import { fragtZeichen, schauVor } from '@/lib/lernapp/aufgaben/schau';
import { BUCHSTABEN, formMoeglich, SILBEN_ARTEN, silbeMoeglich } from '@/lib/lernapp/aufgaben/schrift_ar';
import { ohneTonLoesbar } from '@/lib/lernapp/aufgaben/auswertung/schrift_wahl';
import { pruefe, starte, ueberspringe, weiter, zusammenfassung } from '@/lib/lernapp/engine/sitzung';
import { EreignisEntwurfSchema } from '@/lib/lernapp/ereignisse/typen';
import { tippAbschnitte } from '@/lib/lernapp/paket/bauen';
import { AbgabeAnfrageSchema } from '@/lib/lernapp/schreiben/abgabe';
import { formatiere } from '@/lib/lernapp/format';
import { MAX_AUFNAHME_MS } from '@/lib/lernapp/sprechen/auswertung';
import ar from '../../../messages/lernapp/ar.json';
import de from '../../../messages/lernapp/de.json';
import entwurf from '../../../messages/lernapp/entwurf.json';
import tr from '../../../messages/lernapp/tr.json';
import {
  DIALOG,
  GESCHICHTE,
  LEKTION_B,
  LESEN,
  SCHREIBEN,
  SCHRIFT_AR,
  SCHRIFT_LATEIN,
  SCHRIFT_TR,
  SPRECHEN,
  TIPP,
} from './hilfen/lektion-b';

/**
 * Übungstypen aus L2-02 (PLAN §4, §4.2–§4.4): Zod je Typ, reine Bewertung, Ablauf in der Sitzung (Selbstbewertung,
 * Überspringen ohne Wertung) und die Semantik der Komponenten im Server-Rendering (Rollen, `lang`/`dir`, Tastaturhinweise).
 */
const TEXTE: SpielerTexte = {
  spieler: de.spieler,
  aufgaben: de.aufgaben,
  tastatur: de.tastatur,
  aufgaben2: de.aufgaben2,
  ansichten: de.ansichten,
  sprechen: de.sprechen,
  schreiben: de.schreiben,
};
const nichts = () => undefined;

function props<T extends ImplementierterTyp>(aufgabe: Aufgabe, teil: Partial<AufgabenProps<T>> = {}): AufgabenProps<T> {
  return {
    aufgabe,
    texte: TEXTE.aufgaben,
    sprache: 'de',
    ziffern: 'oestlich',
    gesperrt: false,
    auswertung: null,
    antwort: null,
    setzeAntwort: nichts,
    gibAb: nichts,
    melde: nichts,
    tastatur: TEXTE.tastatur,
    weitere: TEXTE,
    ueberspringe: nichts,
    nurUeberspringen: nichts,
    optionen: STANDARD_OPTIONEN,
    ...teil,
  } as unknown as AufgabenProps<T>;
}

async function vorrendern(ui: ReactElement): Promise<string> {
  const { prelude } = await prerenderToNodeStream(ui);
  let html = '';
  for await (const teil of prelude) html += String(teil);
  return html;
}
const anzahl = (html: string, muster: RegExp) => [...html.matchAll(muster)].length;

describe('Schemas (Zod je Typ)', () => {
  it('alle Beispielaufgaben und die Lektion sind gültig', () => {
    for (const a of LEKTION_B.aufgaben) expect(AufgabeSchema.safeParse(a).success, a.typ).toBe(true);
    expect(LektionSchema.safeParse(LEKTION_B).success).toBe(true);
  });

  it.each([
    ['dialog: richtig außerhalb', { ...DIALOG, richtig: 5 }],
    ['dialog: unbekannte Person', { ...DIALOG, verlauf: [{ sprecher: 'x', zeile: DIALOG.verlauf[0].zeile }] }],
    ['geschichte: Frage nach dem Ende', { ...GESCHICHTE, fragen: [{ ...GESCHICHTE.fragen[0], nach: 9 }] }],
    ['geschichte: Fragen nicht in Reihenfolge', { ...GESCHICHTE, fragen: [GESCHICHTE.fragen[1], GESCHICHTE.fragen[0]] }],
    ['lesen: Text in zwei Sprachen', { ...LESEN, text: [LESEN.text[0], { text: 'ev', sprache: 'tr' }] }],
    ['lesen: Glosse doppelt', { ...LESEN, glossen: [LESEN.glossen[0], { ...LESEN.glossen[0], wort: 'haus' }] }],
    ['lesen: Aussage ohne gültige Antwort', { ...LESEN, fragen: [{ art: 'rfn', aussage: LESEN.text[0], richtig: 'vielleicht' }] }],
    ['tipp: ohne Abschnitt', { ...TIPP, abschnitte: [] }],
    ['schrift_ar: unbekannter Buchstabe', { ...SCHRIFT_AR, ziel: 'xx' }],
    ['schrift_ar: ohne Ablenker', { ...SCHRIFT_AR, ablenker: undefined }],
    ['schrift_ar: Ablenker gleich Ziel', { ...SCHRIFT_AR, ablenker: ['be'] }],
    ['schrift_ar: zuordnen ohne Form', { ...SCHRIFT_AR, art: 'zuordnen' }],
    ['schrift_ar: Anfangsform bei Dal', { ...SCHRIFT_AR, art: 'zuordnen', ziel: 'dal', ablenker: ['be'], form: 'anfang' }],
    ['schrift_ar: Schadda auf Elif', { ...SCHRIFT_AR, art: 'lesen', ziel: 'elif', ablenker: ['be'], vokal: 'shadda' }],
    ['schrift_ar: nachspuren mit Ablenkern', { ...SCHRIFT_AR, art: 'nachspuren' }],
    ['schrift_tr: weder Vorgabe noch Hörbeispiel', { ...SCHRIFT_TR, vorgabe: undefined }],
    ['sprechen: ohne Zielsatz', { ...SPRECHEN, vorgabe: undefined }],
    ['schreiben: max < min', { ...SCHREIBEN, woerter: { min: 10, max: 5 } }],
    ['schreiben: Muster in anderer Sprache', { ...SCHREIBEN, muster: [{ text: 'Sabah su içerim.', sprache: 'tr' }] }],
  ])('%s → ungültig', (_, a) => {
    expect(AufgabeSchema.safeParse(a).success).toBe(false);
  });

  it('schrift_ar: Buchstabenliste gleich dem Elifbe; Formen und Silben wie alphabet.ts/silben.ts', () => {
    expect([...BUCHSTABEN]).toEqual(ELIFBE.map((b) => b.slug));
    for (const s of BUCHSTABEN) {
      const b = buchstabeFuer(s)!;
      expect(formMoeglich(s, 'anfang')).toBe(b.verbindetLinks && b.verbindetRechts);
      expect(formMoeglich(s, 'ende')).toBe(b.verbindetRechts);
      for (const v of SILBEN_ARTEN) expect(silbeMoeglich(s, v), `${s}/${v}`).toBe(erlaubt(b, v));
    }
  });
});

describe('Bewertung je Typ (rein)', () => {
  it('dialog, schrift_ar, schrift_tr, schrift_latein nach Index', () => {
    expect(bewerte(DIALOG as Aufgabe, { typ: 'dialog', wahl: 0 }).urteil).toBe('richtig');
    const falsch = bewerte(DIALOG as Aufgabe, { typ: 'dialog', wahl: 2 });
    expect(falsch).toMatchObject({ urteil: 'falsch', loesung: 'Danke, gut.', karten: [{ karte: DIALOG.karten[0], urteil: 'falsch' }] });
    expect(bewerte(SCHRIFT_AR as Aufgabe, { typ: 'schrift_ar', wahl: 0 }).urteil).toBe('richtig');
    expect(bewerte(SCHRIFT_AR as Aufgabe, { typ: 'schrift_ar', wahl: 1 }).urteil).toBe('falsch');
    expect(schriftOptionen(SCHRIFT_AR)).toEqual(['be', 'te', 'se']);
    expect(
      bewerte({ ...SCHRIFT_AR, art: 'nachspuren', ablenker: undefined } as Aufgabe, { typ: 'schrift_ar', spur: 'papier' }).urteil,
    ).toBe('richtig');
    expect(bewerte(SCHRIFT_TR as Aufgabe, { typ: 'schrift_tr', wahl: 0 })).toMatchObject({ urteil: 'richtig', loesung: 'Ş' });
    expect(bewerte(SCHRIFT_LATEIN as Aufgabe, { typ: 'schrift_latein', wahl: 2 }).urteil).toBe('falsch');
    expect(ohneTonLoesbar(SCHRIFT_TR)).toBe(true);
  });

  it('geschichte: Ablauf mit eingestreuten Fragen; richtig nur ohne Fehlversuch, Fragekarten einzeln', () => {
    expect(ablauf(GESCHICHTE)).toEqual([
      { art: 'zeile', index: 0 },
      { art: 'zeile', index: 1 },
      { art: 'frage', index: 0 },
      { art: 'zeile', index: 2 },
      { art: 'frage', index: 1 },
    ]);
    const a = GESCHICHTE as unknown as Parameters<typeof bewerteGeschichte>[0];
    expect(bewerteGeschichte(a, { typ: 'geschichte', wahlen: [0, 1] }).urteil).toBe('richtig');
    const halb = bewerteGeschichte(a, { typ: 'geschichte', wahlen: [1, 1] });
    expect(halb.urteil).toBe('falsch');
    expect(halb.karten).toEqual([
      { karte: 'de-aus-tr:de.a1.e01.w001', urteil: 'falsch' },
      { karte: 'de-aus-tr:de.a1.e02.s0002', urteil: 'falsch' },
    ]);
    expect(bewerteGeschichte(a, { typ: 'geschichte', wahlen: [0] }).urteil).toBe('falsch');
  });

  it('lesen_fragen: Auswahl und „richtig/falsch/nicht im Text“; Glossen über die Vergleichsform', () => {
    const a = LESEN as unknown as Parameters<typeof richtigJeFrage>[0];
    expect(richtigJeFrage(a, [0, 1, 2])).toEqual([true, true, true]);
    expect(bewerte(LESEN as Aufgabe, { typ: 'lesen_fragen', wahlen: [0, 1, 2] }).urteil).toBe('richtig');
    expect(bewerte(LESEN as Aufgabe, { typ: 'lesen_fragen', wahlen: [0, 0, 2] }).urteil).toBe('falsch');
    const v = glossenVerzeichnis(LESEN, 'de');
    expect(glosseFuer(v, 'HAUS', 'de')?.text).toBe('ev');
    expect(glosseFuer(v, 'Tisch', 'de')).toBeNull();
    const s = stuecke('Im Garten, am Abend.');
    expect(s.map((x) => x.text).join('')).toBe('Im Garten, am Abend.');
    expect(s.filter((x) => x.wort).map((x) => x.text)).toEqual(['Im', 'Garten', 'am', 'Abend']);
  });

  it('schreiben: nur Länge und Pflichtwörter automatisch; die Note kommt aus der Selbsteinschätzung', () => {
    expect(wortzahl('Am Morgen trinke ich Wasser.', 'de')).toBe(5);
    expect(pruefeText(SCHREIBEN, 'Wasser.')).toMatchObject({ woerter: 1, laenge: 'kurz', laengeOk: false, pflicht: [true, false] });
    expect(pruefeText(SCHREIBEN, 'Am Morgen trinke ich Wasser und lese Bücher.')).toMatchObject({
      laenge: 'passt',
      pflicht: [true, false],
    });
    expect(pruefeText(SCHREIBEN, 'Morgens Wasserglas, dann ein Buch lesen.').pflicht).toEqual([true, true]);
    const r = bewerte(SCHREIBEN as Aufgabe, { typ: 'schreiben', selbst: 'schwer' });
    expect(r).toMatchObject({ urteil: 'richtig', selbst: 'schwer' });
  });

  it('schreiben: Nutzlast der Abgabe an die Lehrkraft (L5-03) – Text getrimmt, Prüfliste nur 0–3, Kennungen als UUID', () => {
    const ok = {
      id: '00000000-0000-4000-8000-000000000001',
      kurs: 'de-aus-tr',
      aufgabe: SCHREIBEN.schluessel,
      gruppe: '00000000-0000-4000-8000-000000000002',
      text: '  Am Morgen trinke ich Wasser.  ',
      pruefliste: { aufgabe: 2 },
    };
    expect(AbgabeAnfrageSchema.parse(ok)).toMatchObject({ kurs: 'de-aus-tr', text: 'Am Morgen trinke ich Wasser.' });
    expect(AbgabeAnfrageSchema.safeParse({ ...ok, text: '   ' }).success).toBe(false);
    expect(AbgabeAnfrageSchema.safeParse({ ...ok, pruefliste: { aufgabe: 4 } }).success).toBe(false);
    expect(AbgabeAnfrageSchema.safeParse({ ...ok, kurs: 'islam' }).success).toBe(false);
    expect(AbgabeAnfrageSchema.safeParse({ ...ok, id: 'x' }).success).toBe(false);
    expect(AbgabeAnfrageSchema.safeParse({ ...ok, extra: 1 }).success).toBe(false);
  });

  it('sprechen: Selbstbewertung – „noch üben“ kommt wieder, sonst angenommen', () => {
    expect(bewerte(SPRECHEN as Aufgabe, { typ: 'sprechen', selbst: 'nochmal' })).toMatchObject({ urteil: 'falsch', selbst: 'nochmal' });
    expect(bewerte(SPRECHEN as Aufgabe, { typ: 'sprechen', selbst: 'gut' })).toMatchObject({ urteil: 'richtig', selbst: 'gut' });
  });
});

describe('Paketbau: Tipp als Karte', () => {
  it('Überschriften beginnen Abschnitte, Absätze und Listen werden Text, Zitatblöcke Beispiele der Zielsprache', () => {
    const doc = {
      type: 'doc' as const,
      content: [
        { type: 'paragraph', content: [{ type: 'text', text: 'Einleitung' }] },
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Regel' }] },
        { type: 'paragraph', content: [{ type: 'text', text: 'Satz ' }, { type: 'hardBreak' }, { type: 'text', text: 'zwei' }] },
        {
          type: 'bulletList',
          content: [{ type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Punkt' }] }] }],
        },
        { type: 'blockquote', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Ev büyük.' }] }] },
        { type: 'heading', attrs: { level: 3 }, content: [{ type: 'text', text: 'Leer' }] },
      ],
    };
    expect(tippAbschnitte(doc, 'tr')).toEqual([
      { absaetze: ['Einleitung'] },
      { ueberschrift: 'Regel', absaetze: ['Satz zwei', 'Punkt'], beispiele: [{ ziel: { text: 'Ev büyük.', sprache: 'tr' } }] },
    ]);
  });
});

describe('Sitzung: Selbstbewertung und Überspringen ohne Wertung', () => {
  const lektion = { ...LEKTION_B, aufgaben: [TIPP, SPRECHEN, SCHREIBEN] as unknown as Aufgabe[] };

  it('Tipp ohne Wertung, Sprechen mit Note aus der Selbstbewertung (selbst: true), Schreiben angenommen', () => {
    let s = starte(lektion);
    const alle = [];
    let r = ueberspringe(s);
    expect(r.ereignisse).toEqual([]);
    s = r.sitzung;
    r = pruefe(s, { typ: 'sprechen', selbst: 'schwer' }, bewerte);
    expect(r.ereignisse).toEqual([
      {
        art: 'bewertung',
        daten: { karte: SPRECHEN.karten[0], note: 'schwer', kurs: 'de-aus-tr', aufgabe: SPRECHEN.schluessel, selbst: true },
      },
    ]);
    alle.push(...r.ereignisse);
    r = weiter(r.sitzung);
    r = pruefe(r.sitzung, { typ: 'schreiben', selbst: 'nochmal' }, bewerte);
    expect(r.ereignisse[0]).toMatchObject({ daten: { note: 'nochmal', selbst: true } });
    alle.push(...r.ereignisse);
    r = weiter(r.sitzung);
    alle.push(...r.ereignisse);
    expect(r.sitzung.phase).toBe('fertig');
    // Tipp zählt nicht in die Quote; Schreiben wird angenommen (nicht wiederholt)
    expect(zusammenfassung(r.sitzung)).toMatchObject({ richtig: 2, gesamt: 2 });
    // die Lektion nennt die geübten Typen (Abzeichen „Erstes Sprechen/Schreiben“ aus gewöhnlichen Lektionen)
    expect(alle.find((e) => e.art === 'lektion')?.daten).toMatchObject({ art: 'lektion', typen: ['sprechen', 'schreiben'] });
    for (const e of alle) expect(EreignisEntwurfSchema.safeParse(e).success).toBe(true);
  });

  it('übersprungene Sprechübung („Ich kann gerade nicht sprechen“) steht nicht in `typen`; ohne geübte Typen kein Feld', () => {
    let r = ueberspringe(starte(lektion), {});
    r = ueberspringe(r.sitzung, { typen: SPRECH_TYPEN });
    r = pruefe(r.sitzung, { typ: 'schreiben', selbst: 'gut' }, bewerte);
    r = weiter(r.sitzung);
    const ereignis = r.ereignisse.find((e) => e.art === 'lektion');
    expect(ereignis?.daten).toMatchObject({ typen: ['schreiben'] });
    expect(EreignisEntwurfSchema.safeParse(ereignis).success).toBe(true);
    const nurTipp = ueberspringe(starte({ ...lektion, aufgaben: [TIPP as unknown as Aufgabe] }));
    expect(nurTipp.ereignisse.find((e) => e.art === 'lektion')?.daten).not.toHaveProperty('typen');
  });

  it('„Ich kann gerade nicht sprechen“ überspringt ohne Wertung; nur Übersprungenes ergibt eine Lektion ohne Fehler', () => {
    const s = starte({ ...lektion, aufgaben: [SPRECHEN as unknown as Aufgabe] });
    const r = ueberspringe(s);
    expect(r.sitzung.phase).toBe('fertig');
    expect(zusammenfassung(r.sitzung).gesamt).toBe(0);
    const ereignis = r.ereignisse.find((e) => e.art === 'lektion');
    expect(ereignis?.daten).toMatchObject({ richtig: 1, gesamt: 1 });
    expect(r.ereignisse.some((e) => e.art === 'bewertung')).toBe(false);
  });

  it('„Ich kann gerade nicht sprechen“ nimmt auch die übrigen Sprechübungen der Lektion ohne Wertung weg (wie beim Hören)', () => {
    const zweite = { ...SPRECHEN, schluessel: `${SPRECHEN.schluessel}-2` } as unknown as Aufgabe;
    const s = starte({ ...lektion, aufgaben: [SPRECHEN as unknown as Aufgabe, TIPP as unknown as Aufgabe, zweite] });
    const r = ueberspringe(s, { typen: SPRECH_TYPEN });
    expect(r.sitzung.uebersprungen).toEqual([true, false, true]);
    expect(r.sitzung.reihe[r.sitzung.pos]).toBe(1);
    expect(r.ereignisse.some((e) => e.art === 'bewertung')).toBe(false);
    // die Sprechübung gibt genau diese Angabe samt Ansage an den Spieler
    const quelle = readFileSync(join(import.meta.dirname, '../../../src/components/lernapp/sprechen/Sprechen.tsx'), 'utf8');
    expect(quelle).toContain('ueberspringe({ typen: SPRECH_TYPEN, meldung: t.uebersprungen })');
    expect(quelle).not.toMatch(/ueberspringe\(\)/);
    expect(de.sprechen.uebersprungen).toBe('Die Sprechübungen dieser Lektion werden übersprungen.');
  });

  it('„noch üben“ beim Sprechen: die Aufgabe kommt am Ende noch einmal', () => {
    const s = starte({ ...lektion, aufgaben: [SPRECHEN as unknown as Aufgabe] });
    const r = pruefe(s, { typ: 'sprechen', selbst: 'nochmal' }, bewerte);
    expect(r.sitzung.reihe).toEqual([0, 0]);
  });
});

describe('Komponenten (Server-Rendering, Semantik)', () => {
  it('dialog: Verlauf als Liste mit lang/dir, Antworten als Radiogruppe mit Tastenhinweis', async () => {
    const html = await vorrendern(<Dialog {...props<'dialog'>(DIALOG as Aufgabe)} />);
    expect(html).toMatch(/<ol aria-label="Gespräch"/);
    expect(anzahl(html, /<li /g)).toBe(2);
    expect(html).toContain('<span lang="de" dir="ltr">Guten Morgen!</span>');
    expect(html).toContain('<details');
    expect(html).toContain('Du antwortest als Person A.');
    expect(anzahl(html, /type="radio"/g)).toBe(3);
    expect(html).toMatch(/<fieldset[^>]*aria-describedby=/);
  });

  it('geschichte: erste Zeile sichtbar, „Weiter lesen“, noch keine Frage', async () => {
    const html = await vorrendern(<Geschichte {...props<'geschichte'>(GESCHICHTE as Aufgabe)} />);
    expect(html).toContain('Das Kind steht früh auf.');
    expect(html).not.toContain('Ich trinke Wasser.');
    expect(html).toContain('>Weiter lesen</button>');
    expect(anzahl(html, /type="radio"/g)).toBe(0);
  });

  it('lesen_fragen: Wörter mit Glosse als Knöpfe, Fragen als Radiogruppen, Aussagen mit drei festen Antworten', async () => {
    const html = await vorrendern(<LesenFragen {...props<'lesen_fragen'>(LESEN as Aufgabe)} />);
    expect(anzahl(html, /<button [^>]*type="button" aria-expanded="false"/g)).toBe(2);
    expect(html).toContain('Steht nicht im Text');
    expect(anzahl(html, /type="radio"/g)).toBe(3 + 3 + 3);
    expect(html).toMatch(/<p lang="de" dir="ltr"/);
    // Legende der Wahlgruppe: Nummer in der Oberflächensprache, die Frage mit lang/dir ihrer Sprache
    expect(anzahl(html, /<legend class="sr-only">[^<]+(?:<!-- -->)?: <span lang="de" dir="ltr">[^<]+<\/span><\/legend>/g)).toBe(3);
  });

  it('Wahlgruppe (geschichte, dialog, schrift): Legende als Inhalt mit lang/dir', async () => {
    const html = await vorrendern(
      <Wahlgruppe
        legende={<InhaltText inhalt={{ text: 'Kim kitap okuyor?', sprache: 'tr' }} />}
        tasten={de.aufgaben2.gemeinsam.tasten}
        optionen={[{ index: 0, inhalt: 'a' }]}
        gewaehlt={null}
        richtig={null}
        gesperrt={false}
        setze={nichts}
        sprache="de"
        ziffern="westlich"
        markeRichtig="+"
        markeFalsch="-"
      />,
    );
    expect(html).toContain('<legend class="sr-only"><span lang="tr" dir="ltr">Kim kitap okuyor?</span></legend>');
    const quelle = readFileSync(join(import.meta.dirname, '../../../src/components/lernapp/aufgaben/Geschichte.tsx'), 'utf8');
    expect(quelle).toContain('legende={<InhaltText inhalt={f.frage} />}');
  });

  it('grammatik_tipp: Karte in der Oberflächensprache, lang/dir nur an Beispielen und fremdsprachiger Erklärung, „Verstanden“', async () => {
    // Oberfläche de, Erklärung tr: Titel, Überschriften und Absätze tragen lang="tr"; Karte, „Beispiele“ und Knopf nicht
    const fremd = await vorrendern(<GrammatikTipp {...props<'grammatik_tipp'>(TIPP as Aufgabe)} />);
    expect(fremd).toMatch(/<article(?![^>]*\slang=)(?![^>]*\sdir=)[^>]*>/);
    expect(fremd).toMatch(/<h3[^>]*lang="tr" dir="ltr"[^>]*>Almancada isimler/);
    expect(fremd).toMatch(/<h4[^>]*lang="tr" dir="ltr"[^>]*>Kural<\/h4>/);
    expect(fremd).toMatch(/<p lang="tr" dir="ltr"[^>]*>Almancada her isim/);
    // Beispiele auf der Tafel in der Zielsprache, wie auf der Seite „Grammatik-Tipps“ (Welle 21)
    expect(fremd).toMatch(/<blockquote lang="de" dir="ltr"[^>]*>.*<span dir="ltr">das Haus<\/span>/);
    expect(fremd).toMatch(new RegExp(`<p class="[^"]*">${de.aufgaben2.grammatikTipp.beispiele}</p>`));
    expect(fremd).toMatch(/<button type="button" class="[^"]*">Verstanden – weiter<\/button>/);
    // Oberfläche tr = Sprache der Erklärung: der Erklärtext erbt die Sprache der Seite, nur die Beispiele tragen lang
    const gleich = await vorrendern(<GrammatikTipp {...props<'grammatik_tipp'>(TIPP as Aufgabe, { sprache: 'tr' })} />);
    expect(gleich).toMatch(/<h3 id="[^"]*"(?![^>]*\slang=)[^>]*>Almancada isimler/);
    expect(gleich).toMatch(/<p class="[^"]*">Almancada her isim/);
    expect(anzahl(gleich, /\slang="/g)).toBe(2);
  });

  it('schrift_ar: Buchstabe aus Codepunkten (rtl, neutrale Beschriftung), Namen aus den Texten', async () => {
    const html = await vorrendern(<SchriftAr {...props<'schrift_ar'>(SCHRIFT_AR as Aufgabe)} />);
    expect(html).toMatch(/role="img" aria-label="Arabischer Buchstabe" lang="ar" dir="rtl"/);
    expect(html).toContain(String.fromCodePoint(0x0628));
    for (const n of ['Bā', 'Tā', 'Thā']) expect(html).toContain(n);
  });

  it('schrift_ar: gerade Aufgabennummer fragt andersherum – Name auf der Tafel, Zeichen mit eigenem Namen auf den Platten', async () => {
    const gerade = { ...SCHRIFT_AR, schluessel: SCHRIFT_AR.schluessel.replace(/\d$/, '2') } as Aufgabe;
    const html = await vorrendern(<SchriftAr {...props<'schrift_ar'>(gerade)} />);
    expect(html).toMatch(/class="buchstabenname"[^>]*>Bā</);
    expect(anzahl(html, /type="radio"/g)).toBe(3);
    // Zeichen auf den Platten: lang="ar" (Bedienhilfen sagen den Buchstaben), auf der Tafel steht keins
    expect(anzahl(html, /class="schriftzeichen[^>]*lang="ar"|lang="ar"[^>]*>[\u0628\u062a\u062b]/g)).toBeGreaterThanOrEqual(3);
    expect(html).not.toContain('aria-label="Arabischer Buchstabe"');
  });

  it('schrift_tr: Vorgabe groß, Optionen als Radiogruppe', async () => {
    const html = await vorrendern(<SchriftWahl {...props<'schrift_tr'>(SCHRIFT_TR as Aufgabe)} />);
    expect(html).toContain('<span lang="tr" dir="ltr">ş</span>');
    expect(anzahl(html, /type="radio"/g)).toBe(3);
  });

  describe('schrift_tr/schrift_latein mit Hörbeispiel', () => {
    const AUDIO = { buendel: '/lern-app/audio/tr/tr.v.e01-0123456789abcdef.lpa', versatz: 100, laenge: 50 };
    const nurHoeren = {
      ...SCHRIFT_TR,
      anweisung: 'waehleBuchstabe',
      vorgabe: undefined,
      hoeren: { ...SCHRIFT_TR.vorgabe, audio: AUDIO },
    } as unknown as Aufgabe;
    const mitVorgabe = { ...SCHRIFT_LATEIN, hoeren: { ...SCHRIFT_LATEIN.vorgabe, text: 'Haus', audio: AUDIO } } as Aufgabe;

    it('nur Hörbeispiel: Hörübung wie die anderen Hörtypen – Anhören, langsam, „Ich kann gerade nicht hören“', async () => {
      expect(AufgabeSchema.safeParse(nurHoeren).success).toBe(true);
      const html = await vorrendern(<SchriftWahl {...props<'schrift_tr'>(nurHoeren)} />);
      expect(html).toContain('>Anhören</button>');
      expect(html).toContain('>Langsam anhören</button>');
      expect(html).toContain(`>${de.aufgaben.hoeren.nichtHoeren}</button>`);
      expect(anzahl(html, /type="radio"/g)).toBe(3);
    });

    it('„Ich kann gerade nicht hören“ (wie bei den Hörtypen): Aufgabe und übrige Hörübungen ohne Wertung weg', async () => {
      const { HOER_TYPEN } = await import('@/lib/lernapp/aufgaben/hilfen');
      const hw = {
        typ: 'hoeren_waehlen',
        schluessel: 'tr.v.e01.a002',
        anweisung: 'waehleGehoertes',
        hoeren: { ...SCHRIFT_TR.vorgabe, audio: AUDIO },
        optionen: SCHRIFT_TR.optionen,
        richtig: 0,
      } as unknown as Aufgabe;
      const s = starte({ ...LEKTION_B, aufgaben: [nurHoeren, SCHRIFT_LATEIN as Aufgabe, hw] });
      // der Abspieler gibt beim Tippen auf „Ich kann gerade nicht hören“ genau diese Angabe an den Spieler
      const r = ueberspringe(s, { hoeren: true });
      expect(r.sitzung.uebersprungen).toEqual([true, false, true]);
      expect(r.ereignisse.some((e) => e.art === 'bewertung')).toBe(false);
      expect(r.sitzung.reihe[r.sitzung.pos]).toBe(1);
      // nur nach Typ (alte Angabe) blieben spätere Schrift-Aufgaben mit nur einem Hörbeispiel stehen
      expect(ueberspringe(starte({ ...LEKTION_B, aufgaben: [hw, nurHoeren] }), { typen: HOER_TYPEN }).sitzung.uebersprungen).toEqual([
        true,
        false,
      ]);
      const quelle = readFileSync(join(import.meta.dirname, '../../../src/components/lernapp/aufgaben/Abspieler.tsx'), 'utf8');
      expect(quelle).toContain('ueberspringe({ hoeren: true, meldung: texte.uebersprungen })');
    });

    it('„Ich kann gerade nicht hören“ überspringt auch spätere Schrift-Aufgaben nur mit Hörbeispiel (Bedingung je Aufgabe)', () => {
      const hw = { ...nurHoeren, typ: 'hoeren_waehlen', schluessel: 'tr.v.e01.a009', anweisung: 'waehleGehoertes' } as unknown as Aufgabe;
      const latein = {
        ...(SCHRIFT_LATEIN as object),
        schluessel: 'tr.v.e01.a010',
        vorgabe: undefined,
        hoeren: (mitVorgabe as unknown as { hoeren: unknown }).hoeren,
      };
      const s = starte({ ...LEKTION_B, aufgaben: [hw, nurHoeren, mitVorgabe, latein as unknown as Aufgabe] });
      const r = ueberspringe(s, { hoeren: true });
      // die Hörübung selbst, die tr-Schrift nur mit Hörbeispiel und die Latein-Schrift nur mit Hörbeispiel; mit Vorgabe bleibt
      expect(r.sitzung.uebersprungen).toEqual([true, true, false, true]);
      expect(r.sitzung.reihe.slice(r.sitzung.pos)).toEqual([2]);
      expect(brauchtHoeren(nurHoeren)).toBe(true);
      expect(brauchtHoeren(mitVorgabe)).toBe(false);
    });

    it('nach dem Prüfen: Abschrift, kein „Ich kann gerade nicht hören“', async () => {
      const html = await vorrendern(
        <SchriftWahl
          {...props<'schrift_tr'>(nurHoeren, {
            gesperrt: true,
            auswertung: { urteil: 'richtig', hinweise: [], loesung: 'Ş', karten: [] },
            antwort: { typ: 'schrift_tr', wahl: 0 },
          })}
        />,
      );
      expect(html).toMatch(/Abschrift:(<!-- -->)? <span lang="tr" dir="ltr">ş<\/span>/);
      expect(html).not.toContain(de.aufgaben.hoeren.nichtHoeren);
    });

    it('mit Vorgabe: Hörbeispiel nur als Hilfe (ohne Überspringen), mit „Hörübungen aus“ ohne Knöpfe', async () => {
      const an = await vorrendern(<SchriftWahl {...props<'schrift_latein'>(mitVorgabe)} />);
      expect(an).toContain('<span lang="de" dir="ltr">H_us</span>');
      expect(an).toContain('>Anhören</button>');
      expect(an).not.toContain(de.aufgaben.hoeren.nichtHoeren);
      const aus = await vorrendern(
        <SchriftWahl {...props<'schrift_latein'>(mitVorgabe, { optionen: { ...STANDARD_OPTIONEN, hoeren: false } })} />,
      );
      expect(aus).not.toContain('>Anhören</button>');
      expect(aus).toContain('<span lang="de" dir="ltr">H_us</span>');
    });
  });

  it('sprechen: Zielsatz in seiner Sprache, Aufnahme-Knopf, „Ich kann gerade nicht sprechen“, keine Abschrift', async () => {
    const html = await vorrendern(<Sprechen {...props<'sprechen'>(SPRECHEN as Aufgabe)} />);
    expect(html).toContain('<span lang="de" dir="ltr">Ich trinke Wasser.</span>');
    expect(html).toContain('>Aufnehmen</button>');
    expect(html).toContain(de.sprechen.kannNicht);
  });

  it('sprechen: Höchstlänge 15 s sichtbar unter „Aufnehmen“ und als Beschreibung des Knopfs (N9b, keine unangekündigte Zeitgrenze)', async () => {
    const html = await vorrendern(<Sprechen {...props<'sprechen'>(SPRECHEN as Aufgabe)} />);
    expect(MAX_AUFNAHME_MS).toBe(15_000);
    const knopf = /<button[^>]*>Aufnehmen<\/button>/.exec(html)?.[0] ?? '';
    const bezug = /aria-describedby="([^"]+)"/.exec(knopf)?.[1];
    expect(bezug).toBeTruthy();
    expect(html).toContain(`<p id="${bezug}" class="text-16 text-tinte-2">Die Aufnahme endet nach 15 Sekunden von selbst.</p>`);
    // tr und ar (KI-Entwurf, entwurf.json): dieselbe Zahl in der Schrift der Oberfläche
    expect(formatiere(tr.sprechen.grenze, { s: 15 }, 'tr')).toContain('15');
    expect(formatiere(ar.sprechen.grenze, { s: 15 }, 'ar', 'oestlich')).toContain('\u0661\u0665');
    for (const k of ['sprechen.grenze', 'sprechen.laeuftAnsage', 'sprechen.grenzeErreicht']) {
      expect(entwurf.tr, k).toContain(k);
      expect(entwurf.ar, k).toContain(k);
    }
  });

  it('schreiben: Textfeld mit lang/dir und spellcheck, Zähler, Hinweis „bleibt auf dem Gerät“', async () => {
    const html = await vorrendern(<Schreiben {...props<'schreiben'>(SCHREIBEN as Aufgabe)} />);
    const feld = /<textarea[^>]*>/.exec(html)?.[0] ?? '';
    for (const attr of ['lang="de"', 'dir="ltr"', 'spellcheck', 'aria-describedby=']) expect(feld.toLowerCase()).toContain(attr);
    expect(html).toContain('0 Wörter – Ziel: 5 bis 40 Wörter');
    expect(html).toContain(de.schreiben.lokal);
  });

  it('Spieler: ohne „Prüfen“ bei Tipp, Sprechen und Schreiben; Sprechaufgaben fallen mit „Sprechübungen aus“ weg', async () => {
    const tipp = await vorrendern(
      <Spieler lektion={{ ...LEKTION_B, aufgaben: [TIPP as Aufgabe] }} texte={TEXTE} sprache="de" onEreignis={nichts} />,
    );
    expect(tipp).not.toContain('type="submit"');
    expect(tipp).toMatch(/<h2[^>]*><span>Tipp<\/span><\/h2>/);
    const ohne = await vorrendern(
      <Spieler
        lektion={{ ...LEKTION_B, aufgaben: [SPRECHEN as Aufgabe, DIALOG as Aufgabe] }}
        texte={TEXTE}
        sprache="de"
        onEreignis={nichts}
        optionen={{ ...STANDARD_OPTIONEN, sprechen: false }}
      />,
    );
    expect(ohne).toContain('Aufgabe 1 von 1');
    expect(ohne).toMatch(/<h2[^>]*><span>Wähle die passende Antwort\.<\/span><\/h2>/);
  });
});

describe('Buchstabenschau (Welle 23, B3)', () => {
  const tipp = { typ: 'grammatik_tipp' } as Aufgabe;
  const frage = (ziel: string, art = 'erkennen', nr = 1) =>
    ({ typ: 'schrift_ar', art, ziel, schluessel: `ar.t.l01.a0${nr}` }) as unknown as Aufgabe;

  it('vor der ersten Frage nach neuen Buchstaben, je Gruppe zwischen zwei Tipps und jeden nur einmal', () => {
    const lektion = [tipp, frage('be'), frage('te'), frage('be'), tipp, frage('te'), frage('nun'), frage('ye')];
    expect(lektion.map((_, i) => schauVor(lektion, i))).toEqual([[], ['be', 'te'], [], [], [], [], ['nun', 'ye'], []]);
  });

  it('ein einzelner Buchstabe und andere Arten bekommen keine Schau', () => {
    const lektion = [tipp, frage('hemze'), frage('be', 'lesen'), frage('te', 'nachspuren')];
    expect(lektion.flatMap((_, i) => schauVor(lektion, i))).toEqual([]);
  });

  it('mehr als fünf teilen sich gleichmäßig auf; das zweite Blatt steht vor seinem ersten Buchstaben', () => {
    const neun = BUCHSTABEN.slice(0, 9).map((b) => frage(typeof b === 'string' ? b : (b as { slug: string }).slug));
    const blaetter = neun.map((_, i) => schauVor(neun, i).length);
    expect(blaetter).toEqual([5, 0, 0, 0, 0, 4, 0, 0, 0]);
  });

  it('Fragerichtung aus der Aufgabennummer, das Mischsalz ändert sie nicht', () => {
    const richtung = (schluessel: string, art = 'erkennen') => fragtZeichen({ art, schluessel });
    expect([richtung('ar.x.l01.a02'), richtung('ar.x.l01.a03'), richtung('ar.x.l01.a02~3'), richtung('ar.x.l01.a03~4')]).toEqual([
      true,
      false,
      true,
      false,
    ]);
    expect(richtung('ar.x.l01.a02', 'lesen')).toBe(false);
  });
});
