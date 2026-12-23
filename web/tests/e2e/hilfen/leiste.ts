import type { Locator, Page } from '@playwright/test';

/** Seitenleiste der Verwaltung (Desktop). */
const leiste = (page: Page) => page.getByRole('navigation', { name: 'Dashboard-Bereiche' });

/**
 * Bereich der Seitenleiste: Seit Welle 14 liegen die Bereiche in Fächern, offen ist nur das Fach der laufenden Seite. Öffnet
 * das genannte Fach, falls es zu ist, und gibt den Eintrag darin zurück.
 */
export async function bereichImFach(page: Page, fach: string, name: string | RegExp): Promise<Locator> {
  const griff = leiste(page).getByRole('button', { name: new RegExp(`^${fach}`) });
  if ((await griff.getAttribute('aria-expanded')) === 'false') await griff.click();
  return leiste(page).getByRole('link', typeof name === 'string' ? { name, exact: true } : { name });
}

/** Eintrag in allen Fächern, auch in zugeklappten: zum Prüfen, dass eine Rolle einen Bereich nicht hat. */
export const eintragIrgendwo = (page: Page, name: RegExp) =>
  page.getByRole('navigation', { name: 'Dashboard-Bereiche', includeHidden: true }).getByRole('link', { name, includeHidden: true });
