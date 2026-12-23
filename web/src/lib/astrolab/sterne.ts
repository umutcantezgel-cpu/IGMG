/** Sterne auf dem Netz (J2000, Grad): die hellsten, die auf die Platte passen (nördlicher als der Wendekreis des Steinbocks) */
export const STERNE = [
  { id: 'aldebaran', name: 'Aldebaran', ra: 68.98, dekl: 16.51 },
  { id: 'wega', name: 'Wega', ra: 279.23, dekl: 38.78 },
  { id: 'atair', name: 'Atair', ra: 297.7, dekl: 8.87 },
  { id: 'deneb', name: 'Deneb', ra: 310.36, dekl: 45.28 },
  { id: 'rigel', name: 'Rigel', ra: 78.63, dekl: -8.2 },
  { id: 'beteigeuze', name: 'Beteigeuze', ra: 88.79, dekl: 7.41 },
  { id: 'algol', name: 'Algol', ra: 47.04, dekl: 40.96 },
  { id: 'denebola', name: 'Denebola', ra: 177.26, dekl: 14.57 },
  { id: 'alphard', name: 'Alphard', ra: 141.9, dekl: -8.66 },
  { id: 'sirius', name: 'Sirius', ra: 101.29, dekl: -16.72 },
  { id: 'arktur', name: 'Arktur', ra: 213.92, dekl: 19.18 },
  { id: 'spica', name: 'Spica', ra: 201.3, dekl: -11.16 },
  { id: 'capella', name: 'Capella', ra: 79.17, dekl: 46.0 },
  { id: 'prokyon', name: 'Prokyon', ra: 114.83, dekl: 5.22 },
  { id: 'regulus', name: 'Regulus', ra: 152.09, dekl: 11.97 },
] as const;
export type SternId = (typeof STERNE)[number]['id'];
