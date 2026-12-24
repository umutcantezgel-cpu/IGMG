/** Bis der Sprung sitzt: höchstens so viele Bilder, fertig nach so vielen ruhigen */
const BILDER = 120;
const RUHIG = 10;
const EIGENE_HAND = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;

/**
 * Stellt je Bild nach, bis der Rollstand ruht – oder bis jemand selbst rollt. Verse außerhalb des Fensters haben geschätzte Höhen
 * (`content-visibility`); der Browser misst sie erst einige Bilder nach jeder Änderung.
 */
export function bisRuhig(setze: () => void): () => void {
  let bild = 0;
  let n = 0;
  let ruhig = 0;
  const halt = () => {
    cancelAnimationFrame(bild);
    for (const e of EIGENE_HAND) window.removeEventListener(e, halt);
  };
  const weiter = () => {
    const vorher = window.scrollY;
    setze();
    ruhig = Math.abs(window.scrollY - vorher) < 2 ? ruhig + 1 : 0;
    n += 1;
    if (ruhig < RUHIG && n < BILDER) bild = requestAnimationFrame(weiter);
    else halt();
  };
  for (const e of EIGENE_HAND) window.addEventListener(e, halt, { passive: true });
  bild = requestAnimationFrame(weiter);
  return halt;
}

/**
 * Sprung zum Vers der Adresse (`#v255`, im Cüz `#v2-255`). Der Sprung des Browsers landet in
 * langen Suren einige Verse daneben (geschätzte Höhen); hier wird nachgesetzt, bis der Vers oben steht. `data-ziel` markiert ihn (`:target` kennt Adressen aus dem Router nicht).
 */
export function springeZumVers(c: HTMLElement): () => void {
  for (const alt of c.querySelectorAll('[data-ziel]')) alt.removeAttribute('data-ziel');
  const vers = document.getElementById(window.location.hash.slice(1));
  if (!vers?.matches('.vers') || !c.contains(vers)) return () => undefined;
  vers.setAttribute('data-ziel', '');
  return bisRuhig(() => vers.scrollIntoView({ block: 'start', behavior: 'instant' }));
}

/**
 * Springt jetzt und bei jeder neuen Adresse auf derselben Seite (der Router meldet kein `hashchange`). `nachsetzen` stellt den Vers
 * noch einmal an seinen Platz, wenn sich der Satz darüber später ändert (Nachsatz langer Suren) und bis dahin niemand selbst gerollt hat.
 */
export function folgeAdresse(c: HTMLElement): { los: () => void; nachsetzen: () => void } {
  let halt = springeZumVers(c);
  let hash = window.location.hash;
  let beruehrt = false;
  const hand = () => {
    beruehrt = true;
  };
  const neu = () => {
    if (window.location.hash === hash) return;
    hash = window.location.hash;
    halt();
    halt = springeZumVers(c);
  };
  const adresse: EventTarget = window.navigation ?? window;
  const ereignis = window.navigation ? 'currententrychange' : 'hashchange';
  adresse.addEventListener(ereignis, neu);
  for (const e of EIGENE_HAND) window.addEventListener(e, hand, { passive: true, once: true });
  return {
    los: () => {
      halt();
      adresse.removeEventListener(ereignis, neu);
      for (const e of EIGENE_HAND) window.removeEventListener(e, hand);
    },
    nachsetzen: () => {
      if (beruehrt || !hash) return;
      halt();
      halt = springeZumVers(c);
    },
  };
}
