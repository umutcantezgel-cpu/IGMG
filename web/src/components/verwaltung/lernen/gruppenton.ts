const TOENE = [
  'bg-zypresse text-weiss',
  'bg-gold text-tinte',
  'bg-koralle text-weiss',
  'bg-salbei text-weiss',
  'bg-minze text-tinte',
  'bg-gruen-700 text-weiss',
] as const;

/** Farbe einer Gruppe in Kartei und Karteikarte: ihr Platz in der Reihe aller Gruppen, damit sie überall dieselbe ist. */
export function gruppenTon(gruppen: readonly { id: string }[], id: string | undefined): string {
  const i = gruppen.findIndex((g) => g.id === id);
  return i < 0 ? 'bg-sand text-tinte' : TOENE[i % TOENE.length];
}
