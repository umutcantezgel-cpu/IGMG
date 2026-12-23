import { afterEach, describe, expect, it, vi } from 'vitest';
import { montiere } from '../hilfen/haken';

/**
 * Stand der langen Formulare (`useFormstand`): Was der Texteditor selbst einfügt oder eine gezogene Reihe ändert, ist nicht
 * gespeichert, auch wenn der Browser dazu kein `input` meldet. Sonst bliebe der Versand des Newsletters frei und verschickte die
 * alte Fassung. Ohne Browser: Formular, `FormData` und `MutationObserver` sind kleine Ersatzstücke.
 */
vi.mock('react', async (original) => ({ ...(await original<object>()), ...(await import('../hilfen/haken')).HAKEN }));

class Knoten extends EventTarget {}
let bilder: (() => void)[] = [];
let waechter: (() => void) | null = null;

/** Formular mit einem versteckten Feld, wie es der Texteditor füllt */
class Formular extends Knoten {
  inhalt = 'alt';
  /** Worauf Klick oder Druck gerade treffen */
  getroffen = '';
  closest(auswahl: string) {
    return this.getroffen && auswahl.includes(this.getroffen) ? this : null;
  }
  /** Der Editor schreibt sein Dokument ins Feld; davon erfährt nur der `MutationObserver` */
  schreibe(inhalt: string) {
    this.inhalt = inhalt;
    waechter?.();
  }
}

vi.stubGlobal('Element', Knoten);
vi.stubGlobal('HTMLElement', Knoten);
vi.stubGlobal(
  'FormData',
  class {
    constructor(private form: Formular) {}
    *[Symbol.iterator]() {
      yield ['inhaltDe', this.form.inhalt];
    }
  },
);
vi.stubGlobal(
  'MutationObserver',
  class {
    constructor(rueckruf: () => void) {
      waechter = rueckruf;
    }
    observe() {}
    disconnect() {
      waechter = null;
    }
  },
);
vi.stubGlobal('requestAnimationFrame', (f: () => void) => bilder.push(f));
vi.stubGlobal('cancelAnimationFrame', () => undefined);

const { useFormstand } = await import('@/components/verwaltung/formularstand/useFormstand');
type Formstand = ReturnType<typeof useFormstand>;

function oeffne() {
  const form = new Formular();
  let stand!: Formstand;
  const seite = montiere(
    ({ gespeichert }: { gespeichert?: number }) => {
      stand = useFormstand({ current: form as unknown as HTMLFormElement }, gespeichert);
      return null;
    },
    {} as { gespeichert?: number },
  );
  /** Nächstes Bild: Erst dann liest der Beobachter */
  const offen = () => {
    const faellig = bilder;
    bilder = [];
    for (const f of faellig) f();
    return stand.stand().offen;
  };
  offen();
  return {
    form,
    offen,
    sende: () => form.dispatchEvent(new Event('submit')),
    antworte: (gespeichert: number) => seite.mitProps({ gespeichert }),
  };
}

describe('Stand eines Formulars', () => {
  afterEach(() => {
    bilder = [];
  });

  it('ein nachgeladener Editor ist keine Änderung', () => {
    const { form, offen } = oeffne();
    form.schreibe('alt, normalisiert');
    expect(offen()).toBe(false);
  });

  it.each(['input', 'change', 'paste', 'cut', 'drop', 'beforeinput'])('%s im Texteditor: noch nicht gespeichert', (art) => {
    const { form, offen } = oeffne();
    form.dispatchEvent(new Event(art));
    form.schreibe('neu');
    expect(offen()).toBe(true);
  });

  it('auch direkt nach dem Speichern und während es läuft', () => {
    const { form, offen, sende, antworte } = oeffne();
    form.dispatchEvent(new Event('input'));
    form.schreibe('neu');
    sende();
    antworte(1);
    expect(offen()).toBe(false);
    form.dispatchEvent(new Event('paste'));
    form.schreibe('neu und mehr');
    expect(offen()).toBe(true);
    sende();
    form.dispatchEvent(new Event('cut'));
    form.schreibe('neu');
    antworte(2);
    expect(offen()).toBe(true);
  });

  it('eine Reihe am Griff gezogen: noch nicht gespeichert', () => {
    const { form, offen } = oeffne();
    form.getroffen = '[data-griff]';
    form.dispatchEvent(new Event('pointerdown'));
    form.schreibe('andere Reihenfolge');
    expect(offen()).toBe(true);
  });

  it('ein Druck daneben zählt nicht', () => {
    const { form, offen } = oeffne();
    form.dispatchEvent(new Event('pointerdown'));
    form.schreibe('alt, normalisiert');
    expect(offen()).toBe(false);
  });
});
