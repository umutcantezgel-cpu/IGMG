import { kurve, ruhig } from '@/lib/gestaltung/takt';

/** wie `--dauer-geste` */
const DAUER = 480;

/**
 * Der Entwurf geht mit: Die Seite springt zur Anfrage, und das kleine Telefon fliegt von seinem Platz im Fenster auf das Blatt davor.
 * Aufruf im Klick, bevor der Browser springt; das Blatt steht dann schon da.
 */
export function fliege() {
  const von = document.querySelector('.modell-telefon')?.getBoundingClientRect();
  if (!von || ruhig()) return;
  requestAnimationFrame(() => {
    const el = document.querySelector<SVGElement>('[data-entwurf-telefon]');
    if (!el) return;
    const nach = el.getBoundingClientRect();
    // Wer das Telefon beim Tippen nicht mehr sah, sieht es vom Rand kommen
    const oben = Math.max(-von.height, Math.min(von.top, innerHeight));
    // Neben dem Formular steht das Blatt in einer eigenen Ebene darunter: für den Flug liegt sie oben
    el.closest('.entwurfsblatt')?.parentElement?.animate({ zIndex: [20, 20] }, DAUER);
    el.animate(
      {
        transformOrigin: ['0 0', '0 0'],
        translate: [`${von.left - nach.left}px ${oben - nach.top}px`, '0 0'],
        scale: [von.width / nach.width, 1],
      },
      { duration: DAUER, easing: kurve() },
    );
  });
}
