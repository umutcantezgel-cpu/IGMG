import { expect, type Page } from '@playwright/test';

/** Läuft der Server als Vorführung mit eingebauter Datenbank (ADR 0052)? Dann steht vor allen Bereichen das Login-Fenster. */
export async function istVorfuehrung(page: Page): Promise<boolean> {
  await page.goto('/verwaltung/anmelden');
  return (await page.locator('[name=benutzername]').count()) > 0;
}

/** Anmeldung mit einem Testzugang; Benutzernamen und Passwort stehen auf der Seite selbst */
export async function testzugang(page: Page, name: 'eltern' | 'lehrkraft' | 'kind' | 'admin') {
  await page.goto('/verwaltung/anmelden');
  await page.locator('[name=benutzername]').fill(name);
  await page.locator('[name=passwort]').fill('igmg2026');
  await page.locator('button[type=submit]').first().click();
  await expect(page).not.toHaveURL(/anmelden/, { timeout: 15_000 });
}
