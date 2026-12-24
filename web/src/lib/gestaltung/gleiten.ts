import { eintritt, kante, kurve, RUECKMELDUNG, ruhig, WECHSEL } from './takt';

/** Kennung aller Bewegungen von hier: Ein neuer Wechsel beendet damit nur die eigenen */
const KENNUNG = 'gleitet';
/** So weit reicht die Bewegung: der Inhalt der Seite oder ein Fenster darüber */
const RAHMEN = 'main, [popover], dialog, body';

type Abbild = 'seite' | 'liste' | false;

/**
 * Eine Liste wechselt ihre Auswahl (ADR 0055, „Flüssig“ Nr. 16): Einträge, die bleiben, gleiten an ihren neuen Platz, neue kommen
 * dazu, wegfallende blenden kurz aus, und alles unter der Liste rückt mit. Nach höchstens 350 ms steht alles; ein zweiter Tipp setzt
 * dort an, wo gerade alles zu sehen ist.
 *
 * Einträge tragen `data-gleitet` mit einer Kennung, die vor und nach dem Wechsel gleich ist; ihre Elemente dürfen dabei neu
 * entstehen. `wechsel` muss die Seite sofort ändern (`flushSync`); liefert es `false`, wechselt die Liste ohne Weg (weil die Seite
 * dabei rollt). `abbild` sagt, wohin das Abbild eines wegfallenden Eintrags gehängt wird: an die Seite, ans Ende seiner Liste (wenn
 * deren Regeln sein Aussehen bestimmen) oder gar nicht (beim Tippen).
 * Bewegt wird nur `translate` und `opacity`; mit reduzierter Bewegung wechselt die Liste ohne Weg.
 */
export function gleite(flaeche: HTMLElement | null, wechsel: () => void | false, { abbild = 'seite' }: { abbild?: Abbild } = {}): void {
  if (!flaeche || ruhig()) return void wechsel();
  const eintraege = () =>
    [...flaeche.querySelectorAll<HTMLElement>('[data-gleitet]')].filter((e) => !abbilder.has(e) && e.getClientRects().length);
  const imBild = (r: DOMRect) => r.top < innerHeight && r.bottom > 0;
  const alte = eintraege().map((e) => ({ e, id: e.dataset.gleitet, lage: e.getBoundingClientRect(), liste: e.parentElement }));
  const vorher = new Map(alte.map((a) => [a.id, a.lage]));
  const ende = flaeche.getBoundingClientRect().bottom;
  const darunter = folger(flaeche, ende);
  // Ein klebender Balken steht schon am Fensterrand: Er legt nur den Weg zurück, den er wirklich hat, nicht den der Kante
  const klebend = new Map(darunter.filter(klebt).map((e) => [e, e.getBoundingClientRect().top]));
  const versatz = laufenderVersatz(darunter.find((e) => !klebend.has(e)));

  if (wechsel() === false) return beende([...alte.map((a) => a.e), ...darunter]);

  // Erst alles anhalten, dann alles messen, dann bewegen: So rechnet der Browser die Seite nur einmal
  const jetzige = eintraege();
  beende([...jetzige, ...darunter]);
  const lagen = jetzige.map((e) => ({ e, id: e.dataset.gleitet, neu: e.getBoundingClientRect() }));
  const schub = kante(ende + versatz, flaeche.getBoundingClientRect().bottom, innerHeight);
  const wege = darunter.map((e) => {
    const alt = klebend.get(e);
    return { e, weg: alt === undefined ? schub : kante(alt, e.getBoundingClientRect().top, innerHeight) };
  });
  const jetzt = new Set(lagen.map((l) => l.id));
  // Ein Element, das inzwischen einen anderen Eintrag zeigt, taugt nicht mehr als Abbild
  const gehen = abbild ? alte.filter((a) => imBild(a.lage) && !jetzt.has(a.id) && a.e.dataset.gleitet === a.id) : [];
  const easing = kurve();

  let neue = 0;
  for (const { e, id, neu } of lagen) {
    const alt = vorher.get(id);
    if (alt && (imBild(alt) || imBild(neu))) {
      const x = alt.left - neu.left;
      const y = Math.max(-innerHeight, Math.min(innerHeight, alt.top - neu.top));
      if (Math.abs(x) > 0.5 || Math.abs(y) > 0.5) bewege(e, { translate: [`${x}px ${y}px`, '0 0'] }, { duration: WECHSEL, easing });
    } else if (!alt && imBild(neu)) {
      const takt = eintritt(neue++, gehen.length > 0);
      bewege(e, { opacity: [0, 1], translate: ['0 1.5rem', '0 0'] }, { ...takt, easing, fill: 'backwards' });
    }
  }
  for (const { e, weg } of wege) schiebe([e], weg, easing);
  for (const a of gehen) blendeAus(a.e, a.lage, abbild === 'liste' ? a.liste : flaeche.closest(RAHMEN));
}

/**
 * Ein Feld wechselt gegen ein anderes, meist unter Reitern: Was darunter steht, rückt in einem Zug an seinen neuen Platz, statt mit
 * der neuen Höhe zu springen. Vor dem Wechsel rufen, das Ergebnis danach im selben Bild. `huelle` ist der Rahmen um Reiter und
 * Felder. Wächst sie, deckt das neue Feld im selben Takt auf; so liegen neuer Inhalt und Nachrückendes nie übereinander.
 */
export function merkeFeld(huelle: HTMLElement | null): (() => void) | undefined {
  if (!huelle || ruhig()) return undefined;
  const vor = huelle.getBoundingClientRect();
  const darunter = folger(huelle, vor.bottom);
  const alt = vor.bottom + laufenderVersatz(darunter[0]);
  return () => {
    const felder = [...huelle.querySelectorAll<HTMLElement>(':scope > *')].filter((e) => e.getClientRects().length);
    const feld = felder.findLast((e) => e.matches('[role="tabpanel"]')) ?? felder.at(-1);
    beende([...huelle.children, ...darunter]);
    const nach = huelle.getBoundingClientRect();
    // Die Seite ist dabei gerollt (kürzer als der Rollstand): Dann stimmt keine der gemerkten Lagen mehr
    if (Math.abs(nach.top - vor.top) > 1) return;
    const weg = kante(alt, nach.bottom, innerHeight);
    const easing = kurve();
    schiebe(darunter, weg, easing);
    if (feld && weg[0] < weg[1]) {
      const rand = (y: number) => `inset(-2rem -100vw ${-y}px -100vw)`;
      bewege(feld, { clipPath: [rand(weg[0]), rand(weg[1])] }, { duration: WECHSEL, easing });
    }
  };
}

const bewege = (e: Element, bild: PropertyIndexedKeyframes, takt: KeyframeAnimationOptions) => e.animate(bild, { ...takt, id: KENNUNG });

function schiebe(darunter: HTMLElement[], [von, bis]: [number, number], easing: string) {
  if (Math.abs(von - bis) < 0.5) return;
  for (const e of darunter) bewege(e, { translate: [`0 ${von}px`, `0 ${bis}px`] }, { duration: WECHSEL, easing });
}

function beende(elemente: Element[]) {
  for (const e of elemente) for (const a of e.getAnimations()) if (a.id === KENNUNG) a.cancel();
}

/** So weit steht ein Folger gerade neben seinem Platz, weil der letzte Wechsel noch läuft */
const laufenderVersatz = (e: HTMLElement | undefined) =>
  e ? Number.parseFloat(getComputedStyle(e).translate.split(' ')[1] ?? '0') || 0 : 0;

/**
 * Was unter der Fläche steht und mit ihrer Höhe wandert: die nächsten Geschwister der Fläche und ihrer Ahnen bis zum Inhalt der
 * Seite, dazu der Fuß (`data-geht`). Spalten daneben und Festes bleiben stehen.
 */
function folger(flaeche: HTMLElement, ende: number): HTMLElement[] {
  const liste: HTMLElement[] = [];
  const nimm = (n: Element) => {
    if (!(n instanceof HTMLElement) || !n.getClientRects().length || abbilder.has(n)) return;
    if (['fixed', 'absolute'].includes(getComputedStyle(n).position)) return;
    if (n.getBoundingClientRect().top - laufenderVersatz(n) >= ende - 1) liste.push(n);
  };
  let e: Element = flaeche;
  for (; !e.matches(RAHMEN); e = e.parentElement!) for (let n = e.nextElementSibling; n; n = n.nextElementSibling) nimm(n);
  if (e.matches('main')) for (let n = e.nextElementSibling; n; n = n.nextElementSibling) if (n.matches('[data-geht]')) nimm(n);
  return liste;
}

const klebt = (e: Element) => getComputedStyle(e).position === 'sticky';

const abbilder = new WeakSet<Element>();

/** Abbild eines Eintrags, der wegfällt: steht noch einen Augenblick an seiner Stelle, für Zeiger und Hilfstechnik nicht da */
function blendeAus(eintrag: HTMLElement, { left, top, width, height }: DOMRect, ort: Element | null) {
  if (!ort?.isConnected) return;
  const bild = eintrag.cloneNode(true) as HTMLElement;
  abbilder.add(bild);
  bild.inert = true;
  bild.setAttribute('aria-hidden', 'true');
  for (const e of [bild, ...bild.querySelectorAll('[id]')]) e.removeAttribute('id');
  // Sonst gehörte das Abbild zur selben Gruppe und nähme dem echten Feld die Auswahl weg
  for (const e of bild.querySelectorAll('[name]')) e.removeAttribute('name');
  bild.removeAttribute('data-gleitet');
  Object.assign(bild.style, {
    position: 'fixed',
    left: `${left}px`,
    top: `${top}px`,
    width: `${width}px`,
    height: `${height}px`,
    margin: '0',
    listStyle: 'none',
  });
  ort.append(bild);
  bild.animate({ opacity: [1, 0] }, { duration: RUECKMELDUNG, easing: 'ease-out', fill: 'forwards' }).finished.finally(() => bild.remove());
}
