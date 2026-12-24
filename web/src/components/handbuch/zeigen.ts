import { kurve, ruhig } from '@/lib/gestaltung/takt';
import { findeZiel } from './ziele';

/** Ein Stern fliegt höchstens so lang; der nächste startet kurz danach */
const FLUG = 350;
const FOLGE = 110;
/** So lange liegt der goldene Rahmen um eine Stelle, zu der man gesprungen ist */
const RAHMEN = 1600;
/** Seitenmaß des Sterns in CSS (`.hb-stern`) */
const MASS = 36;

export type Zeigen = {
  /** Nummern, die auf der Seite stehen */
  gefunden: readonly number[];
  /** Seite zur Stelle rollen und sie einmal rahmen; mit `fokus` geht auch der Fokus dorthin */
  springe: (nr: number, fokus: boolean) => void;
  weg: () => void;
};

type Stern = { nr: number; marke: string; ziel: HTMLElement; e: HTMLElement; heimat: HTMLElement };

/**
 * Wo der Stern im Dokument hängt: bei seinem Ziel, wenn das klebt, fest steht oder in einem eigenen Rollfeld liegt; sonst auf der
 * Ebene der Seite. So wandert er beim Rollen von selbst mit, ohne dass etwas auf das Rollen hört.
 */
function heimatVon(ziel: HTMLElement, ebene: HTMLElement): HTMLElement {
  for (let e = ziel.parentElement; e && e !== document.body; e = e.parentElement) {
    const s = getComputedStyle(e);
    if (s.position === 'sticky' || s.position === 'fixed') return e;
    if (s.position !== 'static' && /auto|scroll/.test(s.overflowX + s.overflowY)) return e;
  }
  return ebene;
}

/** Linke Kante des ersten Texts im Ziel: Bis dorthin darf der Stern reichen */
function textAnfang(ziel: HTMLElement, kasten: DOMRect): number {
  const s = getComputedStyle(ziel);
  if (/^(?:INPUT|TEXTAREA|SELECT)$/.test(ziel.tagName))
    return kasten.left + Number.parseFloat(s.borderInlineStartWidth) + Number.parseFloat(s.paddingInlineStart);
  // Nur Schrift zählt: Ein Zeichen oder Bild am Rand darf der Stern anschneiden
  const texte = document.createTreeWalker(ziel, NodeFilter.SHOW_TEXT);
  const bereich = document.createRange();
  let links = Infinity;
  for (let n = texte.nextNode(), i = 0; n && i < 40; n = texte.nextNode(), i++) {
    if (!n.nodeValue?.trim()) continue;
    bereich.selectNodeContents(n);
    for (const r of bereich.getClientRects()) if (r.width > 2) links = Math.min(links, r.left);
  }
  return Math.max(kasten.left, links);
}

/**
 * Mitte des Sterns im Fenster: an der linken Kante vor dem Text, bei hohen Feldern oben. Ist dort kein Platz (Feld am Rand des
 * Telefons), sitzt er auf der Ecke rechts oben.
 */
function platzFuer(ziel: HTMLElement): [number, number] {
  const k = ziel.getBoundingClientRect();
  const x = Math.min(k.left, textAnfang(ziel, k) - MASS / 2 - 2);
  if (x >= MASS / 2) return [x, k.top + Math.min(k.height / 2, 30)];
  return [Math.min(k.right, innerWidth) - MASS / 2, k.top];
}

function setze({ e, ziel, heimat }: Stern) {
  const [x, y] = platzFuer(ziel);
  const h = heimat.getBoundingClientRect();
  e.style.left = `${x - h.left - heimat.clientLeft + heimat.scrollLeft}px`;
  e.style.top = `${y - h.top - heimat.clientTop + heimat.scrollTop}px`;
}

/**
 * Zwischen 1024 und 1440 px liegt das Blatt über dem rechten Rand der Seite. Steht die Stelle darunter, rückt die Seite so weit nach
 * links, dass man sie sieht (`--hb-schub` in handbuch.css); ohne Ziel rückt sie zurück.
 */
function rueckeFrei(ebene: HTMLElement, ziel?: HTMLElement) {
  const html = document.documentElement;
  const blatt = document.getElementById('hilfeblatt');
  let schub = 0;
  if (ziel && blatt && matchMedia('(64rem <= width < 90rem)').matches) {
    const { left, right } = ziel.getBoundingClientRect();
    // Die Ebene der Sterne beginnt am linken Rand der Seite: So viel ist sie gerade verrückt
    const verrueckt = -ebene.getBoundingClientRect().left;
    schub = Math.max(0, Math.min(right + verrueckt + 24 - (innerWidth - blatt.offsetWidth), left + verrueckt - 24));
  }
  if (schub) html.style.setProperty('--hb-schub', `${Math.round(-schub)}px`);
  else html.style.removeProperty('--hb-schub');
  html.toggleAttribute('data-hilfeschub', schub > 0);
}

const imFenster = (e: HTMLElement, unten: number) => {
  const r = e.getBoundingClientRect();
  return r.bottom > 0 && r.top < unten - 24;
};

/** Liegt an der Stelle etwas Festes darüber, etwa die Speicherleiste? Dann flöge der Stern auf den falschen Knopf */
function verdeckt({ heimat, ziel }: Stern, x: number, y: number): boolean {
  for (let e = document.elementFromPoint(x, y); e && e !== heimat && !e.contains(ziel); e = e.parentElement)
    if (/sticky|fixed/.test(getComputedStyle(e).position)) return true;
  return false;
}

/** Wartet, bis die Seite steht (höchstens eine halbe Sekunde) */
const wennGerollt = () =>
  new Promise<void>((fertig) => {
    const uhr = setTimeout(fertig, 600);
    document.addEventListener('scrollend', () => (clearTimeout(uhr), fertig()), { once: true });
  });

function male(klasse: string, nr?: number): HTMLElement {
  const e = document.createElement('span');
  e.className = klasse;
  e.setAttribute('aria-hidden', 'true');
  if (nr !== undefined) {
    const stern = document.createElement('span');
    stern.className = 'sternform';
    stern.textContent = String(nr);
    e.append(stern);
  }
  return e;
}

/**
 * „Zeig es mir“: Die goldenen Sternchen fliegen einzeln aus ihren Schritten im Blatt auf die echten Knöpfe und Felder der Seite. Sie
 * fangen keine Klicks ab und stehen nur für die Augen da; für Hilfstechnik gibt es im Blatt je Schritt einen Sprung zur Stelle.
 * `start` liefert den Stern des Schritts im Blatt, `sicht` die Unterkante des freien Bilds (am Telefon steht darunter das Blatt).
 */
export function zeige(
  ebene: HTMLElement,
  marken: readonly string[],
  start: (nr: number) => Element | null | undefined,
  sicht: () => number,
): Zeigen {
  const sterne: Stern[] = marken.flatMap((marke, i) => {
    const ziel = findeZiel(marke);
    if (!ziel) return [];
    const e = male('hb-stern', i + 1);
    const heimat = heimatVon(ziel, ebene);
    heimat.append(e);
    return [{ nr: i + 1, marke, ziel, e, heimat }];
  });
  let zu = false;
  const flieger = new Set<Element>();

  /** Neue Fehlermeldung, aufgeklapptes Feld, anderes Fenster: Die Seite ordnet sich um, die Sterne rücken nach */
  const richte = () => {
    for (const s of sterne) {
      if (!s.ziel.isConnected) s.ziel = findeZiel(s.marke) ?? s.ziel;
      const da = s.ziel.isConnected && s.ziel.getClientRects().length > 0;
      s.e.hidden = !da;
      if (da) setze(s);
    }
  };
  const waechter = new ResizeObserver(richte);
  for (const s of sterne) {
    setze(s);
    waechter.observe(s.ziel);
  }
  waechter.observe(ebene.parentElement!);
  const inhalt = document.getElementById('inhalt');
  if (inhalt) waechter.observe(inhalt);

  /** Ein Abbild fliegt über allem hinweg; der echte Stern steht schon an seinem Platz und wird bei der Ankunft sichtbar */
  const fliege = (stern: Stern, i: number, easing: string) => {
    const { nr, e } = stern;
    const von = start(nr)?.getBoundingClientRect();
    const nach = e.getBoundingClientRect();
    const unten = sicht();
    if (!von?.width || nach.top > unten || nach.bottom < 0) return;
    if (verdeckt(stern, nach.left + MASS / 2, nach.top + MASS / 2)) return;
    e.style.opacity = '0';
    const bild = male('hb-stern hb-flieger', nr);
    bild.style.left = `${nach.left + MASS / 2}px`;
    bild.style.top = `${nach.top + MASS / 2}px`;
    document.body.append(bild);
    flieger.add(bild);
    const dx = von.left + von.width / 2 - nach.left - MASS / 2;
    const dy = von.top + von.height / 2 - nach.top - MASS / 2;
    bild
      .animate(
        { translate: [`${dx}px ${dy}px`, '0 0'], scale: [von.width / MASS, 1.25, 1], opacity: [1, 1, 1] },
        { duration: FLUG, delay: i * FOLGE, easing, fill: 'backwards' },
      )
      .finished.catch(() => undefined)
      .finally(() => {
        bild.remove();
        flieger.delete(bild);
        e.style.opacity = '';
      });
  };

  if (sterne.length && !ruhig()) {
    const los = () => {
      if (zu) return;
      richte();
      const easing = kurve();
      sterne.forEach((s, i) => fliege(s, i, easing));
    };
    if (sterne.some((s) => imFenster(s.ziel, sicht()))) los();
    else {
      for (const s of sterne) s.e.style.opacity = '0';
      sterne[0]!.ziel.scrollIntoView({ block: 'center', behavior: 'smooth' });
      void wennGerollt().then(() => {
        for (const s of sterne) s.e.style.opacity = '';
        los();
      });
    }
  } else if (sterne.length && !sterne.some((s) => imFenster(s.ziel, sicht()))) sterne[0]!.ziel.scrollIntoView({ block: 'center' });

  return {
    gefunden: sterne.map((s) => s.nr),
    springe(nr, fokus) {
      const s = sterne.find((x) => x.nr === nr);
      if (!s) return;
      if (fokus) {
        if (!s.ziel.matches('a[href], button, input, select, textarea, summary, [tabindex], [contenteditable="true"]'))
          s.ziel.setAttribute('tabindex', '-1');
        s.ziel.focus({ preventScroll: true });
      }
      s.ziel.scrollIntoView({ block: 'center', behavior: ruhig() ? 'auto' : 'smooth' });
      rueckeFrei(ebene, s.ziel);
      const { width, height, left, top } = s.ziel.getBoundingClientRect();
      const h = s.heimat.getBoundingClientRect();
      const rahmen = male('hb-rahmen');
      rahmen.style.width = `${width + 12}px`;
      rahmen.style.height = `${height + 12}px`;
      rahmen.style.left = `${left - 6 - h.left - s.heimat.clientLeft + s.heimat.scrollLeft}px`;
      rahmen.style.top = `${top - 6 - h.top - s.heimat.clientTop + s.heimat.scrollTop}px`;
      s.heimat.append(rahmen);
      flieger.add(rahmen);
      // Bei reduzierter Bewegung steht der Rahmen einfach da und geht wieder
      const bild = ruhig() ? { opacity: [1, 1] } : { opacity: [0, 1, 1, 0], scale: [1.06, 1, 1, 1], offset: [0, 0.15, 0.75, 1] };
      rahmen
        .animate(bild, { duration: RAHMEN })
        .finished.catch(() => undefined)
        .finally(() => {
          rahmen.remove();
          flieger.delete(rahmen);
        });
    },
    weg() {
      if (zu) return;
      zu = true;
      waechter.disconnect();
      rueckeFrei(ebene);
      for (const f of flieger) f.remove();
      for (const { e } of sterne) {
        if (ruhig()) e.remove();
        else
          e.animate({ scale: [1, 0.4], opacity: [1, 0] }, { duration: 150, fill: 'forwards' })
            .finished.catch(() => undefined)
            .finally(() => e.remove());
      }
    },
  };
}
