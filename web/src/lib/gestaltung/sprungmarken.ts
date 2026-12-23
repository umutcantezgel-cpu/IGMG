/**
 * Sprungmarken (`<a href="#…">`) legen im Browser einen eigenen Verlaufseintrag an, von dem der Router nichts weiß. Ging es danach
 * auf eine andere Seite und zurück, wechselte nur die Adresse, und die alte Seite blieb stehen. Der Eintrag bekommt darum gleich
 * den Stand des Routers: Next legt ihn beim Ersetzen selbst dazu.
 */
export function merkeSprungmarken(): () => void {
  const merke = () => {
    if (!window.history.state) window.history.replaceState(null, '', window.location.href);
  };
  window.addEventListener('hashchange', merke);
  return () => window.removeEventListener('hashchange', merke);
}
