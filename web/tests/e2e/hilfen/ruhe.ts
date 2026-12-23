import type { Page } from '@playwright/test';

/**
 * Wartet, bis alle einmaligen Auftritte und Übergänge zu Ende sind: Mitten im Einblenden misst axe halbe Deckkraft als Kontrast.
 * Endlose Bewegungen zählen nicht, an das Rollen gebundene auch nicht: Sie „laufen“, solange die Seite an dieser Stelle steht.
 */
export async function auftritteFertig(page: Page): Promise<void> {
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every(
        (a) => a.playState !== 'running' || !(a.timeline instanceof DocumentTimeline) || a.effect?.getTiming().iterations === Infinity,
      ),
  );
}
