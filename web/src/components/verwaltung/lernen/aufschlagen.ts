import { flushSync } from 'react-dom';

const wenigBewegung = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Das Klassenbuch aufschlagen (ADR 0055): Die Navigation gleitet zur Seite, die Tabelle zieht auf die ganze Breite und die
 * Werkzeuge rücken nach oben – ein Bild geht ins andere über (`html[data-uebergang='buch']` in listen.css). Läuft gerade ein
 * Seitenwechsel oder fehlt der Browser-Teil, wechselt die Ansicht ohne Weg.
 */
export function schlageAuf(wechsel: () => void, werkzeuge: HTMLElement | null): void {
  const wurzel = document.documentElement;
  const tausche = () => {
    flushSync(wechsel);
    werkzeuge?.scrollIntoView({ block: 'start', behavior: 'instant' });
  };
  if (typeof document.startViewTransition !== 'function' || wurzel.dataset.uebergang !== undefined || wenigBewegung()) return tausche();
  wurzel.dataset.uebergang = 'buch';
  void document.startViewTransition(tausche).finished.finally(() => {
    if (wurzel.dataset.uebergang === 'buch') delete wurzel.dataset.uebergang;
  });
}

/**
 * „Gitter zu“: Vor jeder vertraulichen Zelle geht das Holzgitter wie ein Rollladen herunter, Zeile für Zeile von oben. Verdeckt
 * ist der Inhalt ab dem ersten Bild; nur das Gitter braucht den Augenblick. Beim Öffnen geht erst das Gitter hoch.
 */
export function zieheGitter(rahmen: HTMLElement | null, zu: boolean, wechsel: () => void): void {
  if (!rahmen || wenigBewegung()) return wechsel();
  if (zu) flushSync(wechsel);
  const kasten = rahmen.getBoundingClientRect();
  const unten = Math.min(kasten.bottom, innerHeight);
  const zellen = [...rahmen.querySelectorAll<HTMLElement>('.gitter-davor')]
    .map((e) => ({ e, r: e.getBoundingClientRect() }))
    .filter(({ r }) => r.bottom > Math.max(kasten.top, 0) && r.top < unten && r.right > kasten.left && r.left < kasten.right);
  const hoehe = Math.max(1, unten - Math.max(kasten.top, 0));
  const laeufe = zellen.map(({ e, r }) => {
    const weg = [{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0)' }];
    return e.animate(zu ? weg : weg.reverse(), {
      pseudoElement: '::before',
      duration: zu ? 260 : 150,
      delay: Math.max(0, (r.top - kasten.top) / hoehe) * (zu ? 240 : 90),
      easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)',
      fill: 'both',
    });
  });
  void Promise.allSettled(laeufe.map((l) => l.finished)).then(() => {
    if (!zu) wechsel();
    laeufe.forEach((l) => l.cancel());
  });
}
