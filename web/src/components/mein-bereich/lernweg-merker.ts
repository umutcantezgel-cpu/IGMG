/** In diesem Tab war zuletzt ein Konto mit Lernweg offen (nur ein Merker, keine Angaben zur Person); beim Abmelden verschwindet er. */
const MERKER = 'igmg-lernweg';

export function merkeLernweg(an: boolean): void {
  try {
    if (an) sessionStorage.setItem(MERKER, '1');
    else sessionStorage.removeItem(MERKER);
  } catch {
    // Gerätespeicher gesperrt: Dann fehlt nur der Rückweg
  }
}

export function lernwegGemerkt(): boolean {
  try {
    return sessionStorage.getItem(MERKER) === '1';
  } catch {
    return false;
  }
}
