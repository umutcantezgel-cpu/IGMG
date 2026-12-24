/**
 * `gleite` und `merkeFeld` für öffentliche Seiten: Der Teil lädt erst nach der Seite (`ladeBewegung` im Effekt des Bausteins). Wer
 * vorher tippt oder kein Netz mehr hat, sieht denselben Wechsel ohne Weg.
 */
let teil: typeof import('./gleiten') | undefined;

export function ladeBewegung(): void {
  if (teil) return;
  const hole = () =>
    void import('./gleiten').then(
      (m) => {
        teil = m;
      },
      () => undefined,
    );
  if (typeof requestIdleCallback === 'function') requestIdleCallback(hole, { timeout: 3000 });
  else setTimeout(hole, 300);
}

export const gleite: typeof import('./gleiten').gleite = (flaeche, wechsel, wie) =>
  teil ? teil.gleite(flaeche, wechsel, wie) : void wechsel();

export const merkeFeld = (huelle: HTMLElement | null) => teil?.merkeFeld(huelle);
