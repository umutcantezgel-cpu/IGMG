/**
 * Liegt das Ziel der Sprungmarke in einem zugeklappten Fach (`<details>`), öffnet der Browser es selbst und rollt hin. Ältere tun
 * das nicht: Dann passiert beim Tippen scheinbar nichts. Ist das Ziel die Überschrift des Fachs, bleibt es zu.
 */
function oeffneFach() {
  const ziel = document.getElementById(window.location.hash.slice(1));
  let fach = ziel?.closest<HTMLDetailsElement>('details:not([open])');
  let geoeffnet = false;
  while (ziel && fach) {
    if (!fach.querySelector(':scope > summary')?.contains(ziel)) {
      fach.open = true;
      geoeffnet = true;
    }
    fach = fach.parentElement?.closest<HTMLDetailsElement>('details:not([open])');
  }
  if (geoeffnet) ziel?.scrollIntoView();
}

/**
 * Sprungmarken (`<a href="#…">`) legen im Browser einen eigenen Verlaufseintrag an, von dem der Router nichts weiß. Ging es danach
 * auf eine andere Seite und zurück, wechselte nur die Adresse, und die alte Seite blieb stehen. Der Eintrag bekommt darum gleich
 * den Stand des Routers: Next legt ihn beim Ersetzen selbst dazu.
 */
export function merkeSprungmarken(): () => void {
  const merke = () => {
    if (!window.history.state) window.history.replaceState(null, '', window.location.href);
    oeffneFach();
  };
  window.addEventListener('hashchange', merke);
  return () => window.removeEventListener('hashchange', merke);
}
