/** Bis der Sprung sitzt: höchstens so viele Bilder, fertig nach so vielen ruhigen */
const BILDER = 120;
const RUHIG = 10;
const EIGENE_HAND = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;

/**
 * Sprung zum Vers der Adresse (`#v255`, im Cüz `#v2-255`). Verse außerhalb des Fensters haben geschätzte Höhen (`content-visibility`);
 * der Sprung des Browsers landet deshalb in langen Suren einige Verse daneben. Hier wird je Bild nachgesetzt, bis der Vers oben
 * steht – oder bis jemand selbst rollt. `data-ziel` markiert ihn (`:target` kennt Adressen aus dem Router nicht).
 */
export function springeZumVers(c: HTMLElement): () => void {
  for (const alt of c.querySelectorAll('[data-ziel]')) alt.removeAttribute('data-ziel');
  const vers = document.getElementById(window.location.hash.slice(1));
  if (!vers?.matches('.vers') || !c.contains(vers)) return () => undefined;
  vers.setAttribute('data-ziel', '');
  let bild = 0;
  let n = 0;
  let ruhig = 0;
  const halt = () => {
    cancelAnimationFrame(bild);
    for (const e of EIGENE_HAND) window.removeEventListener(e, halt);
  };
  const setze = () => {
    const vorher = window.scrollY;
    vers.scrollIntoView({ block: 'start', behavior: 'instant' });
    ruhig = Math.abs(window.scrollY - vorher) < 2 ? ruhig + 1 : 0;
    n += 1;
    if (ruhig < RUHIG && n < BILDER) bild = requestAnimationFrame(setze);
    else halt();
  };
  for (const e of EIGENE_HAND) window.addEventListener(e, halt, { passive: true });
  bild = requestAnimationFrame(setze);
  return halt;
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
