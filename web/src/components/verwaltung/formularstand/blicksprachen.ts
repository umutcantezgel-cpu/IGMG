/** Sprachen einer Vorschau. Eigene Datei ohne `use client`: Auch die Seiten auf dem Server holen damit ihre Wörter. */
export const BLICKSPRACHEN = ['de', 'tr', 'en'] as const;
export type Blicksprache = (typeof BLICKSPRACHEN)[number];
/** Endung der Feldnamen je Sprache (`titelDe`, `titelTr`, `titelEn`) */
export const FELDENDUNG = { de: 'De', tr: 'Tr', en: 'En' } as const satisfies Record<Blicksprache, string>;
/** Wie viel in einer Sprache schon da ist; der Stern an der Sprache zeigt es */
export type Sprachfuellung = Record<Blicksprache, 'voll' | 'teils' | 'leer'>;
