import { describe, expect, it, vi } from 'vitest';
import { elemente, montiere } from '../hilfen/haken';

/**
 * Formular der Newsletter-Ausgabe: Die Vorschau rollt nur mit, wenn jemand in ein Feld geht, und ein Fehler öffnet die Übersetzungen,
 * schließt sie aber nie. Ohne Browser: Hooks aus tests/hilfen/haken.ts, die Antwort der Server Action steht in `antwort`.
 */
let antwort: { fehler?: string; feldFehler?: Record<string, string>; gespeichert?: number } = {};
vi.mock('react', async (original) => ({
  ...(await original<object>()),
  ...(await import('../hilfen/haken')).HAKEN,
  useActionState: () => [antwort, () => undefined, false],
}));
vi.stubGlobal('requestAnimationFrame', () => 1);
vi.mock('next-intl', () => ({ useTranslations: () => (schluessel: string) => schluessel }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: () => undefined }) }));
vi.mock('@/components/verwaltung/formularstand/Blicksprache', () => ({
  useBlicksprache: () => ({ sprache: 'de', setze: () => undefined, beiFokus: () => undefined }),
}));
vi.mock('@/components/verwaltung/formularstand/BriefVorschau', () => ({ BriefVorschau: () => null }));
vi.mock('@/components/verwaltung/RichTextEditor', () => ({ RichTextEditor: () => null }));
vi.mock('@/components/verwaltung/SpeicherBalken', () => ({ SpeicherBalken: () => null, Speicherknopf: () => null }));

const { AusgabeFormular } = await import('@/components/verwaltung/newsletter/AusgabeFormular');
const { BriefVorschau } = await import('@/components/verwaltung/formularstand/BriefVorschau');
const { Klappe } = await import('@/components/verwaltung/Klappe');

function oeffne() {
  antwort = {};
  const props = {
    aktion: () => Promise.resolve({}),
    startwerte: { betreffDe: 'Rundbrief', themen: [] },
    texte: { De: null, Tr: null, En: null },
    modus: 'bearbeiten',
    marken: {},
    fuss: {},
  } as unknown as Parameters<typeof AusgabeFormular>[0];
  const seite = montiere(AusgabeFormular, props);
  const eins = (typ: unknown) => elemente(seite.baum).find((e) => e.type === typ)!.props;
  return {
    /** Fokus auf ein Element; `matches` sagt, ob es ein Schreibfeld ist */
    fokus: (ziel: { isContentEditable: boolean; matches: () => boolean }) =>
      seite.nach(() => (eins('form').onFocus as (e: object) => void)({ target: ziel })),
    antworte: (neu: typeof antwort) => {
      antwort = neu;
      seite.mitProps(props);
    },
    klappe: () => eins(Klappe),
    klappeVonHand: (open: boolean) => seite.nach(() => (eins(Klappe).onToggle as (e: object) => void)({ currentTarget: { open } })),
    stelle: () => eins(BriefVorschau).stelle,
  };
}
const EDITOR = { isContentEditable: true, matches: () => false };
const KNOPF = { isContentEditable: false, matches: () => false };
const FELD = { isContentEditable: false, matches: () => true };

describe('Newsletter-Ausgabe', () => {
  it('ein Knopf lässt die Vorschau stehen, ein Feld holt sie mit', () => {
    const { fokus, stelle } = oeffne();
    fokus(EDITOR);
    expect(stelle()).toBe('text');
    fokus(KNOPF);
    expect(stelle()).toBe('text');
    fokus(FELD);
    expect(stelle()).toBe('kopf');
  });

  it('die Übersetzungen bleiben offen, wenn ihr Fehler behoben ist, und schließen nur von Hand', () => {
    const { antworte, klappe, klappeVonHand } = oeffne();
    antworte({ fehler: 'pruefen', feldFehler: { betreffDe: 'pflicht' } });
    expect(klappe().open).toBeFalsy();
    antworte({ fehler: 'pruefen', feldFehler: { betreffTr: 'pflicht' } });
    expect(klappe().open).toBe(true);
    antworte({ gespeichert: 1 });
    expect(klappe().open).toBe(true);
    klappeVonHand(false);
    expect(klappe().open).toBe(false);
  });
});
