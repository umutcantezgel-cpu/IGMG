/**
 * Die gerade gewählte Klasse der Voranmeldung, für alles außerhalb des Formulars: `KlassenWahl` meldet sie, der Seitenkopf
 * (`Klassenkopf`) zeigt ihre Tür. Nur im Browser; der Server sieht immer „keine“.
 */
let stand = '';
const hoerer = new Set<() => void>();

export const liesKlassenstand = () => stand;

export function meldeKlassenstand(klasse: string): void {
  if (klasse === stand) return;
  stand = klasse;
  hoerer.forEach((h) => h());
}

export function hoereKlassenstand(h: () => void): () => void {
  hoerer.add(h);
  return () => hoerer.delete(h);
}
