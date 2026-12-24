import { leseLesezeichen, type Lesezeichen, ohneLesezeichen } from '@/lib/konto/lesezeichen';
import { SPEICHER, type Stelle } from './leser-typen';

/** Zeiten wie in `quran.css`: So lange haben die Wortkarte und das alte Band Vorsprung; ein entferntes gleitet ruhig hinaus */
const PLATZ_MS = 150;
const HINAUS_MS = 320;
/** Unterkante der haftenden Leiste: Was darüber beginnt, sieht der Leser nicht */
const LEISTE = 64;

const hoerer = new Set<() => void>();
/** Ohne Speicher (privates Fenster) hängt das Band bis zum Verlassen der Seite */
let fluechtig: string | null = null;

/** Lesezeichen dieses Geräts als Text (für `useSyncExternalStore`) */
export function liesZeichen(): string | null {
  try {
    return window.localStorage.getItem(SPEICHER.lesezeichen) ?? fluechtig;
  } catch {
    return fluechtig;
  }
}

/** Eigene Änderungen und solche aus anderen Fenstern */
export function abonniereZeichen(neu: () => void) {
  hoerer.add(neu);
  window.addEventListener('storage', neu);
  return () => {
    hoerer.delete(neu);
    window.removeEventListener('storage', neu);
  };
}

function speichere(wert: string | null) {
  fluechtig = null;
  try {
    if (wert === null) window.localStorage.removeItem(SPEICHER.lesezeichen);
    else window.localStorage.setItem(SPEICHER.lesezeichen, wert);
  } catch {
    fluechtig = wert;
  }
  for (const neu of hoerer) neu();
}

export const setzeZeichen = (stelle: Stelle) => speichere(JSON.stringify(stelle));

export const nimmZeichen = (liste: Lesezeichen[], weg: Lesezeichen) => speichere(ohneLesezeichen(liste, weg));

/** Der Vers des neuesten Lesezeichens, das auf dieser Seite liegt (im Cüz steht die Sure im Anker) */
export function versMitZeichen(c: HTMLElement, roh: string | null, sure: number | null): HTMLElement | null {
  for (const z of leseLesezeichen(roh)) {
    if (sure !== null && z.sure !== sure) continue;
    const vers = document.getElementById(sure === null ? `v${z.sure}-${z.vers}` : `v${z.vers}`);
    if (vers && c.contains(vers)) return vers;
  }
  return null;
}

let uhr: ReturnType<typeof setTimeout> | undefined;

/**
 * Das Lesebändchen (Welle 26): hängt im Rand der rechten Seite vom Kopf des Buchs bis zum Vers. Wo es endet, rechnet der Browser aus
 * (`anchor()` in quran.css), hier stehen nur die Zeichen dafür: `data-lesezeichen` am Vers und am Buch, was das Band gerade tut.
 * `wort` ist das angetippte Wort, wenn das Band vor den Augen des Lesers fällt; ohne es hängt das Band sofort.
 */
export function haengeBand(c: HTMLElement, vers: HTMLElement | null, wort: HTMLElement | null = null) {
  const buch = c.querySelector<HTMLElement>('.buch');
  if (!buch) return;
  clearTimeout(uhr);
  const alt = c.querySelector<HTMLElement>('.vers[data-lesezeichen]');
  if (alt === vers) {
    if (vers) buch.dataset.band = 'haengt';
    return;
  }
  const bewegt = wort !== null && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const haenge = () => {
    alt?.removeAttribute('data-lesezeichen');
    c.querySelector('[data-lesezeichen-zeile]')?.removeAttribute('data-lesezeichen-zeile');
    if (!vers) {
      delete buch.dataset.band;
      return;
    }
    vers.setAttribute('data-lesezeichen', '');
    // Langer Vers, der über dem Fenster beginnt: Bis zum Verlassen der Seite endet das Band an der Zeile, in der getippt wurde
    if (wort && vers.getBoundingClientRect().top < LEISTE) wort.setAttribute('data-lesezeichen-zeile', '');
    buch.dataset.band = bewegt ? 'faellt' : 'haengt';
  };
  if (!bewegt) {
    haenge();
    return;
  }
  if (alt) buch.dataset.band = vers ? 'weicht' : 'geht';
  uhr = setTimeout(haenge, vers ? PLATZ_MS : HINAUS_MS);
}
