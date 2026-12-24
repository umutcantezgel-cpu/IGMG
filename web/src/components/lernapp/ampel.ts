/** Zeichnung der Moscheeampel (Feld 40 × 62): Wochenband der Serie, leere Woche und Kurstafel „Islamisches Wissen“. */

/** Ausgestellter Hals, bauchiger Körper, Fuß (Vorbild: emaillierte Glasampeln der Mamluken) */
export const AMPEL = 'M7 20c1.5 6 6 9 6 12-5 2-8 6-8 11 0 6 5 10 10 11l-3 6h16l-3-6c5-1 10-5 10-11 0-5-3-9-8-11 0-3 4.5-6 6-12z';
/** Drei Ketten zum Aufhänger */
export const KETTEN = 'M20 0v20M20 6 9 20M20 6l11 14';
/** Flamme: der Achtstern der Website */
export const FLAMME = 'M20 35.5 22.5 38h3.5v3.5l2.5 2.5-2.5 2.5V50h-3.5L20 52.5 17.5 50H14v-3.5L11.5 44l2.5-2.5V38h3.5z';
/** Länge der Schnur je Tag (rem): in der Mitte der Woche hängen die Ampeln am tiefsten */
export const HAENGT = [0.5, 1.5, 2.25, 2.75, 2.25, 1.5, 0.5];
/** Wochentag unter der Ampel: Arabisch kürzt nicht ab, dort fällt der Artikel weg (Alif, Lām) – so passt jeder Name unter seine Ampel */
export const kurzerTag = (name: string) => name.replace(/^\u0627\u0644/, '');
