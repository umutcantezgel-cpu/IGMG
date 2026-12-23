/**
 * Angebot des Browsers, die Seite auf das Telefon zu legen (Chrome auf Android; Welle 20, D3). Es kommt einmal je Dokument und
 * meist auf der ersten Seite – deshalb hört das Layout zu (`ServiceWorkerAnmeldung`), der Streifen der Gebetszeiten fragt später
 * danach. Damit zeigt der Browser auch kein eigenes Fenster, das drängt. Nur im Speicher der Seite, nichts wird aufgehoben.
 */
type Angebot = Event & { prompt: () => Promise<unknown>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> };
export type Geraet = 'android' | 'iphone' | 'rechner';

let angebot: Angebot | null = null;
let abgelegt = false;
let hoert = false;
const hoerer = new Set<() => void>();
const melde = () => hoerer.forEach((h) => h());

export const geraet = (): Geraet =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
    ? 'iphone'
    : /Android/.test(navigator.userAgent)
      ? 'android'
      : 'rechner';

export function hoereAufAngebot() {
  if (hoert) return;
  hoert = true;
  window.addEventListener('beforeinstallprompt', (e) => {
    // Am Rechner bleibt das Angebot beim Browser: Der Streifen handelt vom Telefon
    if (geraet() !== 'android') return;
    e.preventDefault();
    angebot = e as Angebot;
    melde();
  });
  window.addEventListener('appinstalled', () => {
    angebot = null;
    abgelegt = true;
    melde();
  });
}

export const abonniere = (h: () => void) => {
  hoerer.add(h);
  return () => void hoerer.delete(h);
};
export const kannAblegen = () => angebot !== null;
export const istAbgelegt = () => abgelegt;
/** Ältere iPhones kennen `display-mode` nicht (sonst blendet `offline.css` den Streifen aus) */
export const alsApp = () => (navigator as Navigator & { standalone?: boolean }).standalone === true;

/** Fragt den Browser; jedes Angebot gilt einmal, danach bleiben die gezeichneten Schritte */
export function legeAb() {
  const a = angebot;
  if (!a) return;
  void a.prompt();
  void a.userChoice.finally(() => {
    angebot = null;
    melde();
  });
}
