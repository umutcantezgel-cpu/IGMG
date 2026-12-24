import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from 'react';
import { kurve, ruhig, WECHSEL } from '@/lib/gestaltung/takt';

/** Breite des gezeichneten Fensters in Hundertsteln des Entwurfs; mit seiner festen Höhe hat jedes Gerät damit sein echtes Format */
export const BREITE = { rechner: 91, tablet: 52, telefon: 35 } as const;
export type Geraet = keyof typeof BREITE;
/** In dieser Folge stehen die Knöpfe: Die Marke läuft mit der Hand, wenn der Rahmen schmaler wird */
export const GERAETE = Object.keys(BREITE) as Geraet[];
/** Darunter ordnet sich die Seite neu; gleiche Stufen wie `@container schirm` in `modell.css` */
export const geraetVon = (b: number): Geraet => (b > 70 ? 'rechner' : b > 47 ? 'tablet' : 'telefon');

/** Am Telefon stehen Tablet und Telefon größer da, damit man sie lesen kann (`--modell-z` in `modell.css`) */
const LUPE = 1.8;
const SCHMAL = '(width < 48rem)';
const abonniere = (neu: () => void) => {
  const m = matchMedia(SCHMAL);
  m.addEventListener('change', neu);
  return () => m.removeEventListener('change', neu);
};
const schmal = () => matchMedia(SCHMAL).matches;
const lupe = (g: Geraet) => (schmal() && g !== 'rechner' ? LUPE : 1);

/** So nah an einem Gerät rastet der Rahmen beim Loslassen ein */
const RASTE = 4;
const FAHRT = 480;

/**
 * Rahmen des Entwurfs (Welle 26): Der Griff an der linken Kante, die Pfeiltasten und die drei Knöpfe stellen dieselbe Breite. Sie
 * steht als `--modell-b` am Element und nicht im Zustand, damit der Rahmen dem Finger im selben Bild folgt; der Zustand kennt nur
 * das Gerät. Beim Knopf fährt der Rahmen denselben Weg, den die Hand ihn zieht.
 */
export function useRahmen() {
  const platz = useRef<HTMLDivElement>(null);
  const regler = useRef<HTMLInputElement>(null);
  const fahrt = useRef<Animation | null>(null);
  const [gewaehlt, setGewaehlt] = useState<Geraet | null>(null);
  const vorgabe = useSyncExternalStore(
    abonniere,
    () => (schmal() ? 'telefon' : 'rechner'),
    () => null,
  );
  const geraet = gewaehlt ?? vorgabe;

  const breite = () => Number(platz.current ? getComputedStyle(platz.current).getPropertyValue('--modell-b') : 0) || BREITE.rechner;

  /** Ein Bild des Rahmens. Wechselt dabei das Gerät, gleiten die Teile an ihren neuen Platz. */
  const stelle = (b: number, z?: number) => {
    const el = platz.current;
    if (!el) return;
    const ordnet = geraetVon(breite()) !== geraetVon(b) && !ruhig();
    const vorher = ordnet ? messe(el) : null;
    el.style.setProperty('--modell-b', b.toFixed(3));
    if (z) el.style.setProperty('--modell-z', z.toFixed(4));
    if (vorher) ordne(el, vorher);
  };

  const halte = () => {
    fahrt.current?.cancel();
    fahrt.current = null;
  };

  const fahre = (nach: number, dauer = schmal() ? WECHSEL : FAHRT) => {
    const el = platz.current;
    if (!el) return;
    halte();
    const von = breite();
    const g = geraetVon(nach);
    const [zVon, zNach] = [Number(getComputedStyle(el).getPropertyValue('--modell-z')) || 1, lupe(g)];
    if (regler.current) regler.current.value = String(nach);
    setGewaehlt(g);
    el.dataset.faehrt = '';
    const ende = () => {
      stelle(nach, zNach);
      delete el.dataset.faehrt;
    };
    if (ruhig()) return ende();
    // Eine leere Bewegung trägt Dauer und Kurve des Hauses, jedes Bild fragt sie nach dem Stand. Am Telefon ist der Rechner
    // niedriger: Weil die Lupe jedes Bild neu steht, rückt alles darunter mit derselben Kante nach
    const uhr = (fahrt.current = el.animate(null, { duration: dauer, easing: kurve() }));
    const bild = () => {
      if (fahrt.current !== uhr) return;
      const p = uhr.effect?.getComputedTiming().progress;
      if (p == null || uhr.playState === 'finished') {
        fahrt.current = null;
        return ende();
      }
      stelle(von + (nach - von) * p, zVon + (zNach - zVon) * p);
      requestAnimationFrame(bild);
    };
    bild();
  };

  const ziehe = (b: number) => {
    halte();
    if (platz.current) platz.current.dataset.faehrt = '';
    stelle(b);
    setGewaehlt(geraetVon(b));
  };

  const losgelassen = useEffectEvent(() => {
    const b = Number(regler.current?.value);
    const nah = GERAETE.map((g) => BREITE[g]).find((r) => Math.abs(r - b) <= RASTE);
    if (nah !== undefined && nah !== b) fahre(nah, WECHSEL);
    else delete platz.current?.dataset.faehrt;
  });
  const andereSeite = useEffectEvent(() => {
    halte();
    if (!gewaehlt) return;
    stelle(BREITE[gewaehlt], lupe(gewaehlt));
  });
  useEffect(() => {
    // `change` des Browsers: erst beim Loslassen (React meldet es schon beim Ziehen)
    const r = regler.current;
    const los = () => losgelassen();
    r?.addEventListener('change', los);
    const ab = abonniere(() => andereSeite());
    return () => {
      r?.removeEventListener('change', los);
      ab();
      fahrt.current?.cancel();
      fahrt.current = null;
    };
  }, []);

  /** Pfeiltasten gehen von Gerät zu Gerät: links und hoch breiter, rechts und runter schmaler */
  const taste = (e: React.KeyboardEvent) => {
    const jetzt = GERAETE.indexOf(geraet ?? 'rechner');
    const nach = {
      ArrowLeft: jetzt - 1,
      ArrowUp: jetzt - 1,
      PageUp: jetzt - 1,
      ArrowRight: jetzt + 1,
      ArrowDown: jetzt + 1,
      PageDown: jetzt + 1,
      Home: GERAETE.length - 1,
      End: 0,
    }[e.key];
    if (nach === undefined) return;
    e.preventDefault();
    const ziel = GERAETE[nach];
    if (ziel) fahre(BREITE[ziel]);
  };

  return { platz, regler, geraet, ziehe, taste, waehle: (g: Geraet) => fahre(BREITE[g]) };
}

const KENNUNG = 'modell-ordnet';
type Lage = { x: number; y: number; schrift: number };
/** Das Tor bewegt sich in seiner Hülle: Sie trägt schon Lage und Größe (`.modell-tor`) */
const teile = (el: HTMLElement) => [...el.querySelectorAll<HTMLElement>('[data-teil], .modell-tor > .portal')];
/** Gemessen im Fenster, das dabei weiterfährt: der Gruß ab seiner Ecke oben links, Tor und Zeiten ab der Unterkante */
const messe = (el: HTMLElement) => {
  const f = el.querySelector('.modell-schirm')!.getBoundingClientRect();
  return new Map<HTMLElement, Lage>(
    teile(el).map((t) => {
      const { x, y, width } = t.getBoundingClientRect();
      const wort = t.querySelector('strong');
      const teil = t.dataset.teil;
      return [
        t,
        {
          x: teil === 'gruss' ? x - f.left : teil === 'zeit' ? (x - f.left) / f.width : x - f.right,
          y: y - (teil === 'gruss' ? f.top : f.bottom),
          schrift: wort ? parseFloat(getComputedStyle(wort).fontSize) : width,
        },
      ];
    }),
  );
};

/** Gruß, Tor und Zeiten: von da, wo sie eben zu sehen waren, an den neuen Platz (nur `transform`, 320 ms) */
function ordne(el: HTMLElement, vorher: Map<HTMLElement, Lage>) {
  for (const t of teile(el)) for (const a of t.getAnimations()) if (a.id === KENNUNG) a.cancel();
  const nachher = messe(el);
  const breit = el.querySelector('.modell-schirm')!.clientWidth;
  const easing = kurve();
  const istZeit = (t: HTMLElement) => t.dataset.teil === 'zeit';
  // Aus einer Reihe Zeiten werden zwei: Dann stehen sie gleich richtig, unterwegs lägen sie übereinander
  const reihen = [...nachher].some(([t, neu]) => istZeit(t) && Math.abs((vorher.get(t)?.y ?? neu.y) - neu.y) > 6);
  for (const [t, neu] of nachher) {
    const alt = vorher.get(t);
    const zeit = istZeit(t);
    if (!alt || (zeit && reihen)) continue;
    // In der verkleinerten Hülle zählt der Weg des Tors in deren Maß
    const mass = t.dataset.teil ? 1 : neu.schrift / t.offsetWidth;
    const s = zeit ? 1 : alt.schrift / neu.schrift;
    const [x, y] = zeit ? [(alt.x - neu.x) * breit, 0] : [(alt.x - neu.x) / mass, (alt.y - neu.y) / mass];
    if (Math.abs(x) + Math.abs(y) < 1 && Math.abs(s - 1) < 0.01) continue;
    t.animate(
      { transformOrigin: ['0 0', '0 0'], transform: [`translate(${x}px, ${y}px) scale(${s})`, 'translate(0px, 0px) scale(1)'] },
      { id: KENNUNG, duration: WECHSEL, easing },
    );
  }
}
