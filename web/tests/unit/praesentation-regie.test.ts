import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Regie, type RegieRueckmeldung } from '@/components/praesentation/regie';
import type { AblaufSchritt } from '@/lib/praesentation/drehbuch';

/**
 * Regie der Selbstpräsentation (ADR 0053) ohne Browser: Rahmen und Tonelement sind Attrappen, die sich in den hier
 * wichtigen Punkten wie im Browser verhalten (Seitenwechsel erst mit `load`, jedes neue Dokument ist ein neues Objekt mit
 * eigenem Fenster, `pause()` und eine neue Quelle weisen offene `play()`-Promises als eigene Aufgabe mit AbortError ab,
 * ohne Erlaubnis weist `play()` mit NotAllowedError ab, Zugriffe auf eine Seite fremder Herkunft werfen SecurityError,
 * `blur()` am fokussierten Rahmen gibt den Fokus an die Seite).
 */

const HERKUNFT = 'https://igmg.test';

function schritt(id: string, teil: Partial<AblaufSchritt> = {}): AblaufSchritt {
  return {
    id,
    kapitel: 1,
    kapitelTitel: 'Kapitel',
    seite: null,
    anmelden: null,
    oeffne: [],
    ziel: null,
    markiere: 'abschnitt',
    ansicht: 'voll',
    text: id,
    ton: null,
    dauer: 3,
    ...teil,
  };
}

function verboten(): never {
  throw new DOMException('Blocked a frame from accessing a cross-origin frame.', 'SecurityError');
}

/** Anmeldung des Testzugangs, wie `ablauf` sie liefert: Der Server leitet auf das Ziel des Kontos weiter. */
const ADMIN = { als: 'admin', ziel: '/verwaltung' } as const;
const LEHRKRAFT = { als: 'lehrkraft', ziel: '/mein-bereich' } as const;
const ANMELDUNG_ADMIN = '/api/vorfuehrung/anmelden?als=admin';

type Zuhoerer = (e: unknown) => void;

/** Dokument oder Fenster einer Seite im Rahmen: Zuhörer sind sichtbar, Ereignisse gehen gezielt an sie. */
class Horcher {
  readonly zuhoerer = new Map<string, Set<Zuhoerer>>();
  addEventListener(typ: string, fn: Zuhoerer): void {
    if (!this.zuhoerer.has(typ)) this.zuhoerer.set(typ, new Set());
    this.zuhoerer.get(typ)?.add(fn);
  }
  removeEventListener(typ: string, fn: Zuhoerer): void {
    this.zuhoerer.get(typ)?.delete(fn);
  }
  sende(typ: string, e: unknown): void {
    for (const fn of [...(this.zuhoerer.get(typ) ?? [])]) fn(e);
  }
  anzahl(): number {
    return [...this.zuhoerer.values()].reduce((summe, menge) => summe + menge.size, 0);
  }
}

class Rahmen extends EventTarget {
  pfadJetzt = '/';
  fremd = false;
  gestoppt = 0;
  readonly angefordert: string[] = [];
  readonly gescrollt: number[] = [];
  readonly elemente = new Map<string, unknown>();
  /** Das Dokument im Rahmen samt Fenster; jeder Dokumentwechsel (`uebernehmen`) bringt ein neues. */
  private seite = this.neueSeite();

  private neueSeite() {
    const fenster = Object.assign(new Horcher(), {
      scrollY: 0,
      innerHeight: 800,
      scrollTo: ({ top }: { top: number }) => void this.gescrollt.push(top),
      getComputedStyle: () => ({ position: 'static' }),
    });
    const dokument = Object.assign(new Horcher(), {
      documentElement: { scrollHeight: 3000 },
      defaultView: fenster,
      querySelector: (selektor: string) => this.elemente.get(selektor) ?? null,
    });
    // Basis ist die Adresse des Dokuments (auch nach clientseitigem Wechsel)
    Object.defineProperty(dokument, 'baseURI', { get: () => `${HERKUNFT}${this.pfadJetzt}` });
    return { dokument, fenster };
  }

  /** Seite der Präsentation: `activeElement` ist der Rahmen, wenn jemand angehalten in die Seite darin geklickt hat. */
  readonly ownerDocument: { baseURI: string; activeElement: unknown } = { baseURI: `${HERKUNFT}/praesentation`, activeElement: null };
  losgelassen = 0;

  blur(): void {
    if (this.ownerDocument.activeElement === this) this.ownerDocument.activeElement = null;
    this.losgelassen += 1;
  }

  get src(): string {
    return this.angefordert.at(-1) ?? '';
  }
  set src(adresse: string) {
    this.angefordert.push(adresse);
  }

  get contentDocument() {
    return this.fremd ? null : this.seite.dokument;
  }

  get contentWindow() {
    const { fremd, pfadJetzt } = this;
    return {
      location: fremd
        ? {
            get href(): string {
              return verboten();
            },
          }
        : { href: `${HERKUNFT}${pfadJetzt}`, pathname: pfadJetzt, search: '' },
      scrollTo: (wohin: { top: number }) => (fremd ? verboten() : this.seite.fenster.scrollTo(wohin)),
      stop: () => {
        if (fremd) verboten();
        this.gestoppt += 1;
      },
    };
  }

  /** Ein neues Dokument ist übernommen (Adresse und Inhalt neu), sein `load` steht noch aus. */
  uebernehmen(pfad: string, fremd = false): void {
    this.pfadJetzt = pfad;
    this.fremd = fremd;
    this.seite = this.neueSeite();
  }

  /** Der Seitenwechsel ist da – oder, mit `fremd`, eine Fehlerseite fremder Herkunft (Netzaussetzer). */
  laden(pfad: string, fremd = false): void {
    this.uebernehmen(pfad, fremd);
    this.dispatchEvent(new Event('load'));
  }

  /** Spätes `load` des schon übernommenen Dokuments (z. B. Bilder, die lange laden). */
  fertig(): void {
    this.dispatchEvent(new Event('load'));
  }

  /** Klick auf einen Link der Seite im Rahmen; `ziel` wie das Attribut `target`, `strg` mit gedrückter Strg-Taste. */
  klicke(href: string, { ziel = null, strg = false }: { ziel?: string | null; strg?: boolean } = {}): void {
    const link = {
      getAttribute: (name: string) => (name === 'href' ? href : name === 'target' ? ziel : null),
      hasAttribute: () => false,
      closest: (selektor: string) => (selektor === 'a[href]' ? link : null),
    };
    this.seite.dokument.sende('click', { target: link, button: 0, ctrlKey: strg, metaKey: false, shiftKey: false, altKey: false });
  }

  /** Das Dokument wird verlassen (`beforeunload`), z. B. durch ein abgeschicktes Formular; das neue lädt noch. */
  verlassen(): void {
    this.seite.fenster.sende('beforeunload', new Event('beforeunload'));
  }

  /** Zuhörer der Regie im Dokument und Fenster, das der Rahmen gerade zeigt. */
  zuhoerer(): number {
    return this.seite.dokument.anzahl() + this.seite.fenster.anzahl();
  }
}

class Ton extends EventTarget {
  paused = true;
  gespielt = 0;
  /** Der Browser verweigert die Wiedergabe (Autoplay-Regeln): `play()` weist mit NotAllowedError ab. */
  verweigert = false;
  private quelle = '';
  private offen: { fertig: () => void; fehler: (grund: unknown) => void }[] = [];

  get src(): string {
    return this.quelle;
  }
  set src(wert: string) {
    this.quelle = wert;
    this.paused = true;
    this.unterbrich();
  }

  play(): Promise<void> {
    this.gespielt += 1;
    if (this.verweigert) {
      return Promise.reject(new DOMException("play() failed because the user didn't interact with the document first.", 'NotAllowedError'));
    }
    this.paused = false;
    return new Promise((fertig, fehler) => this.offen.push({ fertig, fehler }));
  }

  pause(): void {
    this.paused = true;
    this.unterbrich();
  }

  /** Genug gepuffert: Offene `play()`-Promises werden erfüllt. */
  spielt(): void {
    const offen = this.offen;
    this.offen = [];
    for (const o of offen) o.fertig();
  }

  /** Die Datei ist zu Ende gespielt. */
  ende(): void {
    this.spielt();
    this.paused = true;
    this.dispatchEvent(new Event('ended'));
  }

  private unterbrich(): void {
    const offen = this.offen;
    this.offen = [];
    if (offen.length === 0) return;
    setTimeout(() => {
      for (const o of offen) o.fehler(new DOMException('The play() request was interrupted.', 'AbortError'));
    }, 0);
  }
}

/** Element einer Seite im Rahmen; `oben` vom Seitenanfang (der Rahmen steht oben, 800 px hoch, die Seite ist 3000 px). */
function element({ href = null, wirft = false, oben = 100 }: { href?: string | null; wirft?: boolean; oben?: number } = {}) {
  return {
    click: vi.fn(),
    getAttribute: (name: string) => (name === 'href' ? href : null),
    closest: () => null,
    getBoundingClientRect: () => {
      if (wirft) throw new TypeError('kaputt');
      return { top: oben, height: 40 };
    },
  };
}

function aufbau(schritte: AblaufSchritt[], { pfad = '/a' }: { pfad?: string } = {}) {
  const rahmen = new Rahmen();
  rahmen.pfadJetzt = pfad;
  const ton = new Ton();
  const rueck = {
    schritt: vi.fn(),
    laedt: vi.fn(),
    ansicht: vi.fn(),
    markiere: vi.fn(),
    zeiger: vi.fn(),
    ende: vi.fn(),
    stumm: vi.fn(),
    verdeckt: () => 0,
  } satisfies RegieRueckmeldung;
  const regie = new Regie(rahmen as unknown as HTMLIFrameElement, ton as unknown as HTMLAudioElement, schritte, rueck);
  return { rahmen, ton, rueck, regie };
}

const zeit = (ms: number) => vi.advanceTimersByTimeAsync(ms);
// Nach `load` wartet die Regie 600 ms, nach jedem Satz 450 ms
const NACH_LADEN = 600;
const NACH_SATZ = 450;

/** Eine neue Regie kennt den Rahmen nicht und lädt ihre erste Seite frisch – auch die, die er schon zeigt. */
async function ersteSeite(rahmen: Rahmen, pfad: string) {
  await zeit(0);
  expect(rahmen.angefordert).toEqual([pfad]);
  rahmen.laden(pfad);
  await zeit(NACH_LADEN);
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Regie der Selbstpräsentation (ADR 0053)', () => {
  it('Sprung während eines Seitenwechsels: Der alte Wechsel wird beendet, der neue Schritt lädt seine Seite trotzdem', async () => {
    const { rahmen, rueck, regie } = aufbau([
      schritt('anzeige-1', { seite: '/a' }),
      schritt('anzeige-2'),
      schritt('kalender-1', { seite: '/kalender' }),
    ]);
    regie.starte(2);
    await zeit(0);
    expect(rahmen.angefordert).toEqual(['/kalender']);

    // „Zurück“, solange /kalender noch lädt: Der Rahmen zeigt noch /a, das Ziel von anzeige-2 ist genau diese Seite
    regie.starte(1);
    await zeit(0);
    expect(rahmen.gestoppt).toBe(1);
    expect(rahmen.angefordert).toEqual(['/kalender', '/a']);

    rahmen.laden('/a');
    await zeit(NACH_LADEN + 3000 + NACH_SATZ + 10);
    expect(rueck.schritt).toHaveBeenLastCalledWith(2);
    expect(rahmen.angefordert).toEqual(['/kalender', '/a', '/kalender']);
  });

  it('eine neue Regie lädt ihre erste Seite frisch, danach wird dieselbe Seite nicht neu geladen', async () => {
    const { rahmen, rueck, regie } = aufbau([schritt('a-1', { seite: '/a' }), schritt('a-2')]);
    regie.starte(1);
    await ersteSeite(rahmen, '/a');
    await zeit(3000 + NACH_SATZ + 10);
    expect(rueck.ende).toHaveBeenCalledTimes(1);

    regie.starte(1);
    await zeit(3000 + NACH_SATZ + 10);
    expect(rahmen.angefordert).toEqual(['/a']);
    expect(rueck.ende).toHaveBeenCalledTimes(2);
  });

  it('Anhalten, während der Satz noch puffert: Beim Fortsetzen spielt er weiter, kein stummer Ersatz', async () => {
    const { rahmen, ton, rueck, regie } = aufbau([schritt('s-1', { seite: '/a', ton: { datei: '/t/1.mp3', dauer: 3 } })]);
    regie.starte(0);
    await ersteSeite(rahmen, '/a');
    await zeit(0);
    expect(ton.src).toBe('/t/1.mp3');
    expect(ton.gespielt).toBe(1);

    regie.pause();
    await zeit(10); // play() wird mit AbortError abgewiesen
    regie.fortsetzen();
    await zeit(0);
    expect(ton.gespielt).toBe(2);

    // Ohne `ended` bleibt der Satz stehen – die Untertitel laufen nicht stumm zu Ende
    await zeit(10_000);
    expect(rueck.ende).not.toHaveBeenCalled();
    ton.ende();
    await zeit(NACH_SATZ + 10);
    expect(rueck.ende).toHaveBeenCalledTimes(1);
    expect(rueck.stumm).toHaveBeenCalledWith(false);
    expect(rueck.stumm).not.toHaveBeenCalledWith(true);
  });

  it('Ladefehler der Tondatei (nicht angehalten) führt weiter in den stummen Ersatz und meldet ihn', async () => {
    const { rahmen, ton, rueck, regie } = aufbau([
      schritt('s-1', { seite: '/a', ton: { datei: '/t/1.mp3', dauer: 3 } }),
      schritt('s-2', { ton: { datei: '/t/2.mp3', dauer: 3 } }),
    ]);
    regie.starte(0);
    await ersteSeite(rahmen, '/a');
    await zeit(0);
    ton.dispatchEvent(new Event('error'));
    await zeit(0);
    expect(rueck.stumm).toHaveBeenLastCalledWith(true);
    await zeit(3000 + NACH_SATZ + 10);

    // Der nächste Satz mit Ton nimmt die Meldung zurück
    expect(ton.src).toBe('/t/2.mp3');
    expect(rueck.stumm).toHaveBeenLastCalledWith(false);
    ton.ende();
    await zeit(NACH_SATZ + 10);
    expect(rueck.ende).toHaveBeenCalledTimes(1);
  });

  it('vom Browser verweigerte Wiedergabe (NotAllowedError): Untertitel laufen stumm für die Dauer des Satzes weiter', async () => {
    const { rahmen, ton, rueck, regie } = aufbau([
      schritt('s-1', { seite: '/a', ton: { datei: '/t/1.mp3', dauer: 3 }, dauer: 3 }),
      schritt('s-2', { ton: { datei: '/t/2.mp3', dauer: 4 }, dauer: 4 }),
    ]);
    ton.verweigert = true;
    regie.starte(0);
    await ersteSeite(rahmen, '/a');
    await zeit(0);
    expect(ton.src).toBe('/t/1.mp3');
    expect(ton.gespielt).toBe(1);
    expect(rueck.stumm).toHaveBeenLastCalledWith(true);

    // Der stumme Satz dauert so lange wie der gesprochene; danach kommt der nächste – ohne neuen Versuch für s-1
    await zeit(2900);
    expect(rueck.schritt).toHaveBeenLastCalledWith(0);
    await zeit(100 + NACH_SATZ + 10);
    expect(rueck.schritt).toHaveBeenLastCalledWith(1);
    expect(ton.src).toBe('/t/2.mp3');
    expect(ton.gespielt).toBe(2);
    expect(rueck.stumm).toHaveBeenLastCalledWith(true);
    await zeit(4000 + NACH_SATZ + 10);
    expect(rueck.ende).toHaveBeenCalledTimes(1);
  });

  it('ein abgebrochener Lauf, dessen play() erst später abgewiesen wird, nimmt dem neuen Lauf den Ton nicht weg', async () => {
    const { rahmen, ton, rueck, regie } = aufbau([
      schritt('s-1', { seite: '/a', ton: { datei: '/t/1.mp3', dauer: 3 } }),
      schritt('s-2', { ton: { datei: '/t/2.mp3', dauer: 3 } }),
    ]);
    regie.starte(0);
    await ersteSeite(rahmen, '/a');
    await zeit(0);
    expect(ton.gespielt).toBe(1);

    // „Weiter“, solange der erste Satz noch puffert: s-2 spricht sofort (gleiche Seite, kein Ziel)
    regie.starte(1);
    await zeit(0);
    expect(ton.src).toBe('/t/2.mp3');
    expect(ton.gespielt).toBe(2);
    ton.spielt();
    await zeit(10); // erst jetzt wird das play() des alten Laufs abgewiesen

    regie.pause();
    regie.fortsetzen();
    await zeit(0);
    expect(ton.gespielt).toBe(3);
    ton.ende();
    await zeit(NACH_SATZ + 10);
    expect(rueck.ende).toHaveBeenCalledTimes(1);
  });

  it('angehalten eine andere Seite geöffnet: Fortsetzen beginnt den Schritt auf seiner Seite neu', async () => {
    const { rahmen, rueck, regie } = aufbau([schritt('start-1', { seite: '/a' }), schritt('start-2', { dauer: 5 })]);
    regie.starte(1);
    await ersteSeite(rahmen, '/a');
    await zeit(1000);

    regie.pause();
    rahmen.pfadJetzt = '/gebetszeiten'; // Link der Website: clientseitig, ohne `load`
    regie.fortsetzen();
    await zeit(0);
    expect(rahmen.angefordert).toEqual(['/a', '/a']);
    expect(rueck.schritt).toHaveBeenLastCalledWith(1);

    rahmen.laden('/a');
    await zeit(NACH_LADEN + 5000 + NACH_SATZ + 10);
    expect(rueck.ende).toHaveBeenCalledTimes(1);
  });

  it('angehalten auf derselben Seite geblieben: Fortsetzen geht ohne Neuladen weiter, wo es stand', async () => {
    const { rahmen, rueck, regie } = aufbau([schritt('start-1', { seite: '/a' }), schritt('start-2', { dauer: 5 })]);
    regie.starte(1);
    await ersteSeite(rahmen, '/a');
    await zeit(1000);
    regie.pause();
    await zeit(60_000);
    regie.fortsetzen();
    await zeit(4000 + NACH_SATZ + 10);
    expect(rahmen.angefordert).toEqual(['/a']);
    expect(rueck.ende).toHaveBeenCalledTimes(1);
  });

  it('eine Seite, die die Regie angehalten selbst fertig lädt, zählt beim Fortsetzen nicht als fremd', async () => {
    const { rahmen, rueck, regie } = aufbau([schritt('k-1', { seite: '/kalender' })], { pfad: '/a' });
    regie.starte(0);
    await zeit(0);
    regie.pause();
    rahmen.laden('/kalender');
    await zeit(5000);
    regie.fortsetzen();
    await zeit(NACH_LADEN + 3000 + NACH_SATZ + 10);
    expect(rahmen.angefordert).toEqual(['/kalender']);
    expect(rueck.ende).toHaveBeenCalledTimes(1);
  });

  it('angehalten, bevor der eigene Seitenwechsel fertig ist: Fortsetzen lädt nicht ein zweites Mal', async () => {
    const { rahmen, rueck, regie } = aufbau([schritt('k-1', { seite: '/kalender' })], { pfad: '/a' });
    regie.starte(0);
    await zeit(0);
    regie.pause();
    rahmen.uebernehmen('/kalender'); // Der Wechsel ist übernommen, `load` steht noch aus
    regie.fortsetzen();
    await zeit(0);
    expect(rahmen.angefordert).toEqual(['/kalender']);
    expect(rahmen.gestoppt).toBe(0);

    rahmen.laden('/kalender');
    await zeit(NACH_LADEN + 3000 + NACH_SATZ + 10);
    expect(rueck.ende).toHaveBeenCalledTimes(1);
  });

  it('angehalten einem Link gefolgt, bevor die eigene Seite fertig war: Fortsetzen beginnt den Schritt neu', async () => {
    const { rahmen, rueck, regie } = aufbau([schritt('k-1', { seite: '/kalender' })], { pfad: '/a' });
    regie.starte(0);
    await zeit(0);
    expect(rahmen.angefordert).toEqual(['/kalender']);
    regie.pause();
    rahmen.laden('/gebetszeiten'); // Klick auf einen Link der alten Seite: Dessen Dokument kommt statt des eigenen
    await zeit(5000);
    regie.fortsetzen();
    await zeit(0);
    expect(rahmen.angefordert).toEqual(['/kalender', '/kalender']);

    rahmen.laden('/kalender');
    await zeit(NACH_LADEN + 3000 + NACH_SATZ + 10);
    expect(rueck.ende).toHaveBeenCalledTimes(1);
  });

  it('angehalten ein neues Dokument geöffnet, auch unter derselben Adresse: Fortsetzen beginnt den Schritt neu', async () => {
    const { rahmen, rueck, regie } = aufbau([schritt('start-1', { seite: '/a' }), schritt('start-2', { dauer: 5 })]);
    regie.starte(1);
    await ersteSeite(rahmen, '/a');
    await zeit(1000);
    regie.pause();
    rahmen.laden('/a'); // z. B. neu geladen oder einem Link auf dieselbe Seite gefolgt: Hervorhebung und Scrollstand sind fort
    const schritteVorher = rueck.schritt.mock.calls.length;
    regie.fortsetzen();
    await zeit(0);
    // Neu begonnen (der Satz von vorn), aber nicht neu geladen: Die Seite des Schritts ist frisch da
    expect(rueck.schritt.mock.calls.length).toBeGreaterThan(schritteVorher);
    expect(rueck.schritt).toHaveBeenLastCalledWith(1);
    expect(rahmen.angefordert).toEqual(['/a']);
    await zeit(4000 + NACH_SATZ + 10); // so lange hätte der Rest des angehaltenen Satzes gedauert
    expect(rueck.ende).not.toHaveBeenCalled();
    await zeit(1000);
    expect(rueck.ende).toHaveBeenCalledTimes(1);
  });

  it('Anmeldung mit Weiterleitung, angehalten, bevor die Zielseite fertig ist: Fortsetzen lädt nicht neu', async () => {
    const { rahmen, rueck, regie } = aufbau([schritt('verwaltung-1', { anmelden: ADMIN, seite: '/verwaltung' })], { pfad: '/kontakt' });
    regie.starte(0);
    await zeit(0);
    expect(rahmen.angefordert).toEqual([ANMELDUNG_ADMIN]);
    regie.pause();
    rahmen.uebernehmen('/verwaltung'); // 303 auf /verwaltung ist übernommen, `load` steht noch aus
    regie.fortsetzen();
    await zeit(0);
    expect(rahmen.gestoppt).toBe(0);

    rahmen.fertig();
    await zeit(NACH_LADEN + 3000 + NACH_SATZ + 10);
    expect(rahmen.angefordert).toEqual([ANMELDUNG_ADMIN]);
    expect(rueck.ende).toHaveBeenCalledTimes(1);
  });

  it('Anmeldung mit Weiterleitung, fertig während der Pause: Die Zielseite zählt als eigene', async () => {
    const { rahmen, rueck, regie } = aufbau([schritt('unterricht-1', { anmelden: LEHRKRAFT, seite: '/mein-bereich/unterricht' })], {
      pfad: '/verwaltung',
    });
    regie.starte(0);
    await zeit(0);
    regie.pause();
    rahmen.laden('/mein-bereich'); // Ziel der Weiterleitung
    await zeit(5000);
    regie.fortsetzen();
    await zeit(NACH_LADEN);
    // Weiter mit der Seite des Schritts, nicht mit einem Neustart samt neuer Anmeldung
    expect(rahmen.angefordert).toEqual(['/api/vorfuehrung/anmelden?als=lehrkraft', '/mein-bereich/unterricht']);
    rahmen.laden('/mein-bereich/unterricht');
    await zeit(NACH_LADEN + 3000 + NACH_SATZ + 10);
    expect(rueck.ende).toHaveBeenCalledTimes(1);
  });

  it('Anmeldung: angehalten einem Link gefolgt, bevor die Weiterleitung da ist – Fortsetzen meldet neu an', async () => {
    const { rahmen, rueck, regie } = aufbau([schritt('verwaltung-1', { anmelden: ADMIN, seite: '/verwaltung' })], {
      pfad: '/mitglied-werden',
    });
    regie.starte(0);
    await zeit(0);
    regie.pause();
    rahmen.laden('/kalender'); // Der Link löst die Anmeldung ab, bevor deren Antwort (samt Cookie) da ist
    await zeit(1000);
    regie.fortsetzen();
    await zeit(0);
    expect(rahmen.angefordert).toEqual([ANMELDUNG_ADMIN, ANMELDUNG_ADMIN]);

    rahmen.laden('/verwaltung');
    await zeit(NACH_LADEN + 3000 + NACH_SATZ + 10);
    expect(rahmen.angefordert).toEqual([ANMELDUNG_ADMIN, ANMELDUNG_ADMIN]);
    expect(rueck.ende).toHaveBeenCalledTimes(1);
  });

  it('Anmeldung hängt, angehalten: Ist nach 25 s keine Zielseite da, meldet Fortsetzen neu an', async () => {
    const { rahmen, regie } = aufbau([schritt('verwaltung-1', { anmelden: ADMIN, seite: '/verwaltung' })], { pfad: '/kontakt' });
    regie.starte(0);
    await zeit(0);
    regie.pause();
    await zeit(25_010);
    regie.fortsetzen();
    await zeit(0);
    expect(rahmen.angefordert).toEqual([ANMELDUNG_ADMIN, ANMELDUNG_ADMIN]);
  });

  it('die eigene Seite kommt angehalten binnen 25 s nicht: Fortsetzen lädt sie neu', async () => {
    const { rahmen, rueck, regie } = aufbau([schritt('k-1', { seite: '/kalender' })], { pfad: '/a' });
    regie.starte(0);
    await zeit(0);
    regie.pause();
    await zeit(25_010); // Der Rahmen zeigt noch /a
    regie.fortsetzen();
    await zeit(0);
    expect(rahmen.angefordert).toEqual(['/kalender', '/kalender']);

    rahmen.laden('/kalender');
    await zeit(NACH_LADEN + 3000 + NACH_SATZ + 10);
    expect(rueck.ende).toHaveBeenCalledTimes(1);
  });

  it('angehalten einem Link auf die Seite der Pause gefolgt, während die eigene noch lädt: Fortsetzen lädt die eigene neu', async () => {
    const { rahmen, regie } = aufbau([schritt('k-1', { seite: '/kalender' })], { pfad: '/a' });
    regie.starte(0);
    await zeit(0);
    regie.pause();
    rahmen.laden('/a'); // Gleicher Pfad wie beim Anhalten: Der Pfadvergleich allein sähe keinen Wechsel
    await zeit(1000);
    regie.fortsetzen();
    await zeit(0);
    expect(rahmen.angefordert).toEqual(['/kalender', '/kalender']);
  });

  it('ein spätes `load` der eigenen Seite (nach den 25 s) ist kein fremder Seitenwechsel', async () => {
    const { rahmen, rueck, regie } = aufbau([schritt('k-1', { seite: '/kalender', dauer: 5 })], { pfad: '/a' });
    regie.starte(0);
    await zeit(0);
    rahmen.uebernehmen('/kalender'); // Die Seite ist da, ein Bild lädt noch
    await zeit(25_000 + NACH_LADEN + 1000); // Nach 25 s geht es ohne `load` weiter, der Satz läuft seit 1 s
    regie.pause();
    rahmen.fertig();
    const schritteVorher = rueck.schritt.mock.calls.length;
    regie.fortsetzen();
    await zeit(4000 + NACH_SATZ + 10);
    expect(rueck.schritt.mock.calls.length).toBe(schritteVorher);
    expect(rahmen.angefordert).toEqual(['/kalender']);
    expect(rueck.ende).toHaveBeenCalledTimes(1);
  });

  it('ein spätes `load` der eigenen Seite, die schon in der Pause übernommen war, ist kein fremder Seitenwechsel', async () => {
    const { rahmen, rueck, regie } = aufbau([schritt('k-1', { seite: '/kalender' })], { pfad: '/a' });
    regie.starte(0);
    await zeit(0);
    regie.pause();
    rahmen.uebernehmen('/kalender');
    await zeit(25_010);
    rahmen.fertig();
    regie.fortsetzen();
    await zeit(NACH_LADEN + 3000 + NACH_SATZ + 10);
    expect(rahmen.angefordert).toEqual(['/kalender']);
    expect(rueck.ende).toHaveBeenCalledTimes(1);
  });

  it('ein spätes `load` einer Seite, auf die der Server weitergeleitet hat (nicht das Ziel), ist kein fremder Seitenwechsel', async () => {
    const { rahmen, rueck, regie } = aufbau([schritt('k-1', { seite: '/kalender-alt', dauer: 5 })], { pfad: '/a' });
    regie.starte(0);
    await zeit(0);
    rahmen.uebernehmen('/kalender'); // Weiterleitung auf die neue Adresse, ein Bild lädt noch
    await zeit(25_000 + NACH_LADEN + 1000);
    regie.pause();
    rahmen.fertig();
    const schritteVorher = rueck.schritt.mock.calls.length;
    regie.fortsetzen();
    await zeit(4000 + NACH_SATZ + 10);
    expect(rueck.schritt.mock.calls.length).toBe(schritteVorher);
    expect(rahmen.angefordert).toEqual(['/kalender-alt']);
    expect(rueck.ende).toHaveBeenCalledTimes(1);
  });

  it('die eigene Seite kommt erst nach den 25 s, angehalten: Fortsetzen beginnt den Satz auf ihr neu, ohne sie neu zu laden', async () => {
    const { rahmen, rueck, regie } = aufbau([schritt('k-1', { seite: '/kalender', dauer: 5 })], { pfad: '/a' });
    regie.starte(0);
    await zeit(25_000 + NACH_LADEN + 1000); // Nach 25 s geht es ohne die Seite weiter, der Satz läuft seit 1 s
    regie.pause();
    rahmen.laden('/kalender');
    const schritteVorher = rueck.schritt.mock.calls.length;
    regie.fortsetzen();
    await zeit(0);
    expect(rueck.schritt.mock.calls.length).toBeGreaterThan(schritteVorher);
    await zeit(5000 + NACH_SATZ + 10);
    expect(rahmen.angefordert).toEqual(['/kalender']);
    expect(rueck.ende).toHaveBeenCalledTimes(1);
  });

  it('die eigene Seite kommt erst nach den 25 s, angehalten, und jemand klickt darin auf einen Link: Neustart mit Laden', async () => {
    const { rahmen, regie } = aufbau([schritt('k-1', { seite: '/kalender', dauer: 5 })], { pfad: '/a' });
    regie.starte(0);
    await zeit(25_000 + NACH_LADEN + 1000);
    regie.pause();
    rahmen.laden('/kalender');
    rahmen.klicke('/gebetszeiten');
    regie.fortsetzen();
    await zeit(0);
    expect(rahmen.angefordert).toEqual(['/kalender', '/kalender']);
  });

  it('angehalten auf einen Link geklickt und fortgesetzt, bevor die neue Seite da ist: Der Schritt beginnt neu', async () => {
    const { rahmen, rueck, regie } = aufbau([schritt('start-1', { seite: '/a' }), schritt('start-2', { dauer: 5 })]);
    regie.starte(1);
    await ersteSeite(rahmen, '/a');
    await zeit(1000);
    regie.pause();
    rahmen.klicke('/gebetszeiten'); // Die Seite lädt noch, der Rahmen zeigt weiter /a
    const schritteVorher = rueck.schritt.mock.calls.length;
    regie.fortsetzen();
    await zeit(0);
    expect(rueck.schritt.mock.calls.length).toBeGreaterThan(schritteVorher);
    // Die Seite des Schritts wird neu angefordert und löst den Wechsel ab
    expect(rahmen.angefordert).toEqual(['/a', '/a']);

    rahmen.laden('/a');
    await zeit(NACH_LADEN + 5000 + NACH_SATZ + 10);
    expect(rueck.ende).toHaveBeenCalledTimes(1);
  });

  it('angehalten ein Formular abgeschickt (das Dokument wird verlassen): Fortsetzen beginnt den Schritt neu', async () => {
    const { rahmen, regie } = aufbau([schritt('start-1', { seite: '/a' }), schritt('start-2', { dauer: 5 })]);
    regie.starte(1);
    await ersteSeite(rahmen, '/a');
    await zeit(1000);
    regie.pause();
    rahmen.verlassen();
    regie.fortsetzen();
    await zeit(0);
    expect(rahmen.angefordert).toEqual(['/a', '/a']);
  });

  it('nach einem Klick auf mailto: gilt ein späteres Verlassen des Dokuments wieder als Wechsel', async () => {
    const { rahmen, regie } = aufbau([schritt('start-1', { seite: '/a' }), schritt('start-2', { dauer: 5 })]);
    regie.starte(1);
    await ersteSeite(rahmen, '/a');
    regie.pause();
    rahmen.klicke('mailto:kontakt@beispiel.invalid');
    await zeit(0);
    rahmen.verlassen(); // z. B. danach ein Formular
    regie.fortsetzen();
    await zeit(0);
    expect(rahmen.angefordert).toEqual(['/a', '/a']);
  });

  it('angehalten, während die Regie ihre Seite noch lädt, ein Formular abgeschickt: Fortsetzen beginnt den Schritt neu', async () => {
    const { rahmen, regie } = aufbau([schritt('k-1', { seite: '/kalender', dauer: 5 })], { pfad: '/a' });
    regie.starte(0);
    await zeit(0); // /kalender ist angefordert, der Rahmen zeigt noch /a
    regie.pause();
    rahmen.verlassen();
    regie.fortsetzen();
    await zeit(0);
    expect(rahmen.angefordert).toEqual(['/kalender', '/kalender']);
  });

  it('angehalten: Die Seite, die die Regie selbst fertig lädt, wird ebenso beobachtet (Klick auf einen Link darin)', async () => {
    const { rahmen, regie } = aufbau([schritt('k-1', { seite: '/kalender', dauer: 5 })], { pfad: '/a' });
    regie.starte(0);
    await zeit(0);
    regie.pause();
    rahmen.laden('/kalender');
    await zeit(1000);
    rahmen.klicke('/gebetszeiten');
    regie.fortsetzen();
    await zeit(0);
    expect(rahmen.angefordert).toEqual(['/kalender', '/kalender']);
  });

  it('Klicks ohne Seitenwechsel im Rahmen lassen den Satz weiterlaufen; nach dem Fortsetzen hört die Regie nicht mehr mit', async () => {
    const { rahmen, rueck, regie } = aufbau([schritt('start-1', { seite: '/a' }), schritt('start-2', { dauer: 5 })]);
    regie.starte(1);
    await ersteSeite(rahmen, '/a');
    await zeit(1000);
    expect(rahmen.zuhoerer()).toBe(0);
    regie.pause();
    expect(rahmen.zuhoerer()).toBe(2);
    rahmen.klicke('#abschnitt'); // Anker derselben Seite
    rahmen.klicke('/a/');
    rahmen.klicke('/gebetszeiten', { ziel: '_blank' }); // neuer Tab
    rahmen.klicke('/gebetszeiten', { strg: true });
    // Externe Protokolle: Chromium sendet im selben Klick trotzdem `beforeunload` – das zählt nicht als Wechsel
    rahmen.klicke('mailto:kontakt@beispiel.invalid');
    rahmen.verlassen();
    rahmen.klicke('tel:+490000000');
    rahmen.verlassen();
    rahmen.klicke('webcal://igmg.test/api/ical/de/veranstaltungen');
    rahmen.verlassen();
    const schritteVorher = rueck.schritt.mock.calls.length;
    regie.fortsetzen();
    expect(rahmen.zuhoerer()).toBe(0);
    rahmen.klicke('/gebetszeiten'); // läuft: kein Anhalten, kein Neustart
    await zeit(4000 + NACH_SATZ + 10);
    expect(rueck.schritt.mock.calls.length).toBe(schritteVorher);
    expect(rahmen.angefordert).toEqual(['/a']);
    expect(rueck.ende).toHaveBeenCalledTimes(1);
  });

  it('Beenden während der Pause meldet alle Zuhörer im Rahmen ab', async () => {
    const { rahmen, regie } = aufbau([schritt('start-1', { seite: '/a' }), schritt('start-2', { dauer: 5 })]);
    regie.starte(1);
    await ersteSeite(rahmen, '/a');
    regie.pause();
    expect(rahmen.zuhoerer()).toBe(2);
    regie.stopp();
    expect(rahmen.zuhoerer()).toBe(0);
  });

  it('Fortsetzen und Springen holen den Tastaturfokus aus dem Rahmen zurück (Pfeiltasten)', async () => {
    const { rahmen, regie } = aufbau([schritt('start-1', { seite: '/a' }), schritt('start-2', { dauer: 5 })]);
    regie.starte(1);
    await ersteSeite(rahmen, '/a');
    regie.pause();
    rahmen.ownerDocument.activeElement = rahmen; // angehalten in die Seite geklickt
    regie.fortsetzen();
    expect(rahmen.ownerDocument.activeElement).toBeNull();
    expect(rahmen.losgelassen).toBe(1);

    regie.pause();
    rahmen.ownerDocument.activeElement = rahmen;
    regie.starte(0); // „Zurück“ mit der Maus: Der Knopf nimmt den Fokus nicht
    expect(rahmen.ownerDocument.activeElement).toBeNull();

    // Hat der Rahmen den Fokus nicht, bleibt er, wo er ist
    regie.pause();
    rahmen.ownerDocument.activeElement = { anderer: true };
    regie.fortsetzen();
    expect(rahmen.losgelassen).toBe(2);
  });

  it('Anhalten während der Zeiger zum Link fährt: kein Klick, bis es weitergeht', async () => {
    const knopf = element();
    const { rahmen, rueck, regie } = aufbau([schritt('gebetszeiten-2', { seite: '/a', oeffne: ['#gz-tab-ort'] })]);
    rahmen.elemente.set('#gz-tab-ort', knopf);
    regie.starte(0);
    await zeit(0);
    rahmen.laden('/a');
    await zeit(NACH_LADEN + 300 + 10);
    expect(rueck.zeiger).toHaveBeenLastCalledWith(knopf, false);
    regie.pause(); // Der Zeiger ist unterwegs (950 ms)
    await zeit(10_000);
    expect(rueck.zeiger).not.toHaveBeenCalledWith(knopf, true);
    expect(knopf.click).not.toHaveBeenCalled();

    regie.fortsetzen();
    await zeit(0);
    expect(rueck.zeiger).toHaveBeenLastCalledWith(knopf, true);
    await zeit(450 + 10);
    expect(knopf.click).toHaveBeenCalledTimes(1);
  });

  it('Anhalten während des Scrollens: keine Hervorhebung, kein Satz, bis es weitergeht', async () => {
    const weit = element({ oben: 2000 });
    const { rahmen, ton, rueck, regie } = aufbau([
      schritt('kalender-2', { seite: '/a', ziel: '#weit', ton: { datei: '/t/1.mp3', dauer: 3 } }),
    ]);
    rahmen.elemente.set('#weit', weit);
    regie.starte(0);
    await zeit(0);
    rahmen.laden('/a');
    await zeit(NACH_LADEN + 10);
    expect(rahmen.gescrollt).toHaveLength(1); // sanftes Scrollen läuft (750 ms)
    regie.pause();
    await zeit(10_000);
    expect(rueck.markiere).not.toHaveBeenCalledWith(weit);
    expect(ton.gespielt).toBe(0);

    regie.fortsetzen();
    await zeit(0);
    expect(rueck.markiere).toHaveBeenLastCalledWith(weit);
    expect(ton.gespielt).toBe(1);
  });

  it('Anhalten wirkt vor dem Laden der Seite, nicht erst vor dem Satz', async () => {
    const { rahmen, rueck, regie } = aufbau([schritt('technik-1', { seite: '/b', ansicht: 'telefon' })]);
    regie.starte(0);
    await zeit(0);
    expect(rueck.ansicht).toHaveBeenCalledWith('telefon');
    regie.pause(); // während der Ansichtswechsel läuft
    await zeit(10_000);
    expect(rahmen.angefordert).toEqual([]);
    expect(rueck.laedt).not.toHaveBeenCalledWith(true);

    regie.fortsetzen();
    await zeit(0);
    expect(rahmen.angefordert).toEqual(['/b']);
  });

  it('Anhalten wirkt vor Zeiger, Klick und Hervorhebung', async () => {
    const knopf = element();
    const panel = element();
    const { rahmen, rueck, regie } = aufbau([
      schritt('gebetszeiten-2', { seite: '/a', oeffne: ['#gz-tab-ort'], ziel: '#gz-panel-ort', markiere: 'element' }),
    ]);
    rahmen.elemente.set('#gz-tab-ort', knopf);
    rahmen.elemente.set('#gz-panel-ort', panel);
    regie.starte(0);
    await zeit(0);
    rahmen.laden('/a');
    await zeit(0);
    regie.pause(); // noch in der Wartezeit nach dem Laden
    await zeit(10_000);
    expect(rueck.zeiger).not.toHaveBeenCalledWith(knopf, false);
    expect(knopf.click).not.toHaveBeenCalled();
    expect(rueck.markiere).not.toHaveBeenCalledWith(panel);

    regie.fortsetzen();
    await zeit(300 + 950 + 450 + 600 + 10);
    expect(rueck.zeiger).toHaveBeenCalledWith(knopf, true);
    expect(knopf.click).toHaveBeenCalledTimes(1);
    expect(rueck.markiere).toHaveBeenCalledWith(panel);
  });

  it('Fehlerseite fremder Herkunft im Rahmen: Der Satz läuft, die Präsentation geht ohne Fehler weiter bis zum Ende', async () => {
    const protokoll = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { rahmen, rueck, regie } = aufbau([schritt('anzeige-1', { seite: '/anzeige' }), schritt('technik-1', { seite: '/b' })]);
    regie.starte(0);
    await zeit(0);
    rahmen.laden('/', true); // Netzaussetzer: Der Browser zeigt seine Fehlerseite
    await zeit(NACH_LADEN + 10);
    // Schritt 0 wird nicht übersprungen: Sein Satz läuft (ohne Ton stumm, mit Untertitel) die volle Dauer
    expect(rueck.schritt).toHaveBeenLastCalledWith(0);
    expect(rueck.stumm).toHaveBeenLastCalledWith(true);
    await zeit(2900);
    expect(rahmen.angefordert).toEqual(['/anzeige']);
    await zeit(100 + NACH_SATZ);
    expect(rahmen.angefordert).toEqual(['/anzeige', '/b']);
    expect(protokoll).not.toHaveBeenCalled();

    rahmen.laden('/b');
    await zeit(NACH_LADEN + 3000 + NACH_SATZ + 10);
    expect(rueck.ende).toHaveBeenCalledTimes(1);
  });

  it('ein unerwarteter Fehler beendet nur den Schritt; die Präsentation geht weiter', async () => {
    const protokoll = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { rahmen, rueck, regie } = aufbau([schritt('s-1', { seite: '/a', ziel: '#kaputt' }), schritt('s-2')]);
    rahmen.elemente.set('#kaputt', element({ wirft: true }));
    regie.starte(0);
    await ersteSeite(rahmen, '/a');
    await zeit(3000 + NACH_SATZ + 10);
    expect(protokoll).toHaveBeenCalledTimes(1);
    expect(rueck.schritt).toHaveBeenLastCalledWith(1);
    expect(rueck.ende).toHaveBeenCalledTimes(1);
  });

  it('nach normalem Ende hängt kein Abbruch-Zuhörer mehr am Signal des Laufs', async () => {
    const zuhoerer = new Set<unknown>();
    class ZaehlenderAbbruch extends AbortController {
      constructor() {
        super();
        const signal = this.signal;
        const an = signal.addEventListener.bind(signal);
        const ab = signal.removeEventListener.bind(signal);
        signal.addEventListener = ((typ: string, f: EventListenerOrEventListenerObject, o?: AddEventListenerOptions) => {
          if (typ === 'abort') zuhoerer.add(f);
          an(typ, f, o);
        }) as AbortSignal['addEventListener'];
        signal.removeEventListener = ((typ: string, f: EventListenerOrEventListenerObject, o?: EventListenerOptions) => {
          if (typ === 'abort') zuhoerer.delete(f);
          ab(typ, f, o);
        }) as AbortSignal['removeEventListener'];
      }
    }
    vi.stubGlobal('AbortController', ZaehlenderAbbruch);

    const { rahmen, ton, rueck, regie } = aufbau([
      schritt('s-1', { seite: '/b', ziel: '#fehlt' }),
      schritt('s-2', { ton: { datei: '/t/2.mp3', dauer: 3 } }),
      schritt('s-3', { dauer: 4 }),
    ]);
    regie.starte(0);
    await zeit(0);
    rahmen.laden('/b');
    await zeit(NACH_LADEN + 4000 + 3000 + NACH_SATZ + 200); // Ziel nicht gefunden (4 s), stummer Ersatz
    expect(ton.src).toBe('/t/2.mp3');
    ton.spielt();
    ton.ende();
    await zeit(NACH_SATZ + 1000);
    regie.pause();
    await zeit(5000);
    regie.fortsetzen();
    await zeit(3000 + NACH_SATZ + 10);
    expect(rueck.ende).toHaveBeenCalledTimes(1);
    expect(zuhoerer.size).toBe(0);
  });
});
