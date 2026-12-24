import { kurve, ruhig, RUECKMELDUNG } from './takt';

/** wie `--dauer-geste` */
const GESTE = 480;
const FALZ = 200;
/** Wohin ausgefüllte Blätter wandern, wenn neben dem Formular etwas mitwächst: Schultasche, Webstuhl, Fliesenwand */
const ZIELE = "[data-tasche], [data-mosaik='waechst']";

const schrittVon = (form: HTMLElement) => Number(form.querySelector<HTMLInputElement>('[name="schritt"]')?.value ?? Number.NaN);
const offen = (form: HTMLElement) => form.querySelector<HTMLElement>('.wizard-schritt:not([hidden])');
const imBild = (r: DOMRect) => r.width > 0 && r.bottom > 0 && r.top < innerHeight;

type Umriss = { links: number; oben: number; breite: number; hoehe: number; zeilen: { x: number; y: number; b: number; h: number }[] };

/** Der sichtbare Teil des Schritts und wo darin Felder stehen – nur Lagen, nie Angaben */
function umriss(schritt: HTMLElement): Umriss | undefined {
  const r = schritt.getBoundingClientRect();
  const oben = Math.max(r.top - 16, 0);
  const hoehe = Math.min(r.bottom + 16, innerHeight) - oben;
  if (hoehe < 120) return undefined;
  const zeilen = [...schritt.querySelectorAll<HTMLElement>('input:not([type="hidden"]), select, textarea')]
    .map((e) => (e.closest('label') ?? e).getBoundingClientRect())
    .filter((f) => f.width > 40 && f.top > oben && f.bottom < oben + hoehe)
    .map((f) => ({ x: f.left - r.left + 16, y: f.top - oben, b: f.width, h: f.height }));
  // Der neue Schritt kommt gerade von der Seite (`--weg`): Sein Platz ist der seiner Spalte
  const links = schritt.parentElement!.getBoundingClientRect().left;
  return { links: links - 16, oben, breite: r.width + 32, hoehe, zeilen };
}

/** Leeres Blatt aus zwei Hälften: Auf ihm stehen Striche, wo Felder waren */
function zeichne({ links, oben, breite, hoehe, zeilen }: Umriss): HTMLElement {
  const blatt = document.createElement('div');
  blatt.className = 'formblatt';
  blatt.setAttribute('aria-hidden', 'true');
  Object.assign(blatt.style, { left: `${links}px`, top: `${oben}px`, width: `${breite}px`, height: `${hoehe}px` });
  const mitte = hoehe / 2;
  for (const nr of [0, 1]) {
    const haelfte = document.createElement('div');
    for (const z of zeilen) {
      if (z.y + z.h / 2 >= mitte !== Boolean(nr)) continue;
      const strich = document.createElement('span');
      Object.assign(strich.style, { left: `${z.x}px`, top: `${z.y - nr * mitte}px`, width: `${z.b}px`, height: `${z.h}px` });
      haelfte.append(strich);
    }
    blatt.append(haelfte);
  }
  return blatt;
}

/** Das Ding, in das die Blätter wandern, sonst die Marke des Schritts `nr` */
function zielVon(form: HTMLElement, nr: number): Element | undefined {
  const dinge = [...(form.closest('main')?.querySelectorAll(ZIELE) ?? [])];
  const marken = [...form.querySelectorAll('nav .sternform')].filter((e) => imBild(e.getBoundingClientRect()));
  return dinge.find((e) => imBild(e.getBoundingClientRect())) ?? marken[nr];
}

/**
 * Das fertige Blatt wandert weiter (ADR 0055, „Flüssig“): Mit „Weiter“ klappt das ausgefüllte Blatt zusammen und rutscht in das,
 * was neben dem Formular mitwächst, sonst auf die Marke seines Schritts; das nächste schiebt sich von unten herauf. „Zurück“ holt es
 * wieder heraus. Vor dem Absenden rufen, das Ergebnis, sobald der neue Schritt steht und die Seite gerollt ist. Der neue Schritt ist
 * sofort zu bedienen; bei einem Fehler oder mit reduzierter Bewegung geschieht nichts.
 */
export function merkeBlatt(form: HTMLElement): (() => void) | undefined {
  const alt = offen(form);
  if (!alt || ruhig()) return undefined;
  const von = schrittVon(form);
  const vorher = umriss(alt);
  return () => {
    const schritt = offen(form);
    const nach = schrittVon(form);
    if (!schritt || !(nach !== von)) return;
    const vor = nach > von;
    const lage = vor ? vorher : umriss(schritt);
    const ziel = zielVon(form, Math.min(von, nach));
    if (!lage || !ziel) return;
    const z = ziel.getBoundingClientRect();
    const blatt = zeichne(lage);
    document.body.append(blatt);

    const easing = kurve();
    const takt = { duration: GESTE, direction: vor ? 'normal' : 'reverse', fill: 'both' } as const;
    const x = z.left + z.width / 2 - (lage.links + lage.breite / 2);
    const y = z.top + z.height / 2 - (lage.oben + lage.hoehe / 4);
    const klein = Math.max(0.06, Math.min(0.3, (z.width * 0.45) / lage.breite));
    const ab = FALZ / GESTE / 2;
    // Waagerecht und senkrecht mit verschiedenem Schwung: So fliegt es einen Bogen
    blatt.animate({ translate: ['0 0', '0 0', `${x}px 0`], offset: [0, ab, 1], easing: ['linear', 'ease-in-out'] }, takt);
    blatt.animate({ translate: ['0 0', '0 0', `0 ${y}px`], offset: [0, ab, 1], easing: ['linear', easing] }, { ...takt, composite: 'add' });
    blatt.animate(
      { scale: [1, 1, klein], rotate: ['0deg', '0deg', x < 0 ? '-10deg' : '10deg'], offset: [0, ab, 1], easing: ['linear', easing] },
      takt,
    );
    blatt.lastElementChild?.animate(
      { rotate: ['x 0deg', 'x 180deg', 'x 180deg'], offset: [0, FALZ / GESTE, 1], easing: 'ease-in-out' },
      takt,
    );
    const letzte = blatt.animate({ opacity: vor ? [1, 1, 0] : [0, 1, 1], offset: [0, vor ? 0.86 : 0.14, 1] }, takt);
    letzte.finished.then(
      () => {
        if (vor) blatt.remove();
        else blatt.animate({ opacity: [1, 0] }, { duration: RUECKMELDUNG, fill: 'forwards' }).finished.finally(() => blatt.remove());
      },
      () => blatt.remove(),
    );
    if (vor) {
      schritt.animate({ translate: ['0 5rem', '0 0'], opacity: [0, 1] }, { duration: GESTE, easing });
      ziel.animate({ translate: ['0 0', '0 0.375rem', '0 0'] }, { delay: GESTE * 0.85, duration: 240, easing: 'ease-out' });
    } else {
      // Erst liegt das Blatt wieder da, dann stehen die Angaben darauf
      schritt.animate({ translate: ['0 0', '0 0'], opacity: [0.2, 0.2, 1], offset: [0, 0.6, 1] }, { duration: GESTE });
    }
  };
}
