/**
 * Abschluss der Unterrichtsstunde (Welle 28): was nur dieses Gerät weiß. „Heute keine Aufgabe“ und „Heute nichts“ sind Antworten der
 * Lehrkraft für einen Termin, `gesehen` merkt sich, welche Häkchen hier schon gezeichnet wurden. Beides braucht der Server nicht.
 * Gespeichert werden nur die Kennung des Termins und diese Wörter; nach zwei Wochen räumt der nächste Eintrag auf.
 */
export const PUNKTE = ['anwesenheit', 'fortschritt', 'aufgabe'] as const;
export type Punkt = (typeof PUNKTE)[number];
/** So lange fragt das Blatt nach einer Stunde, und so lange bleibt ihr Eintrag auf dem Gerät */
export const SCHLUSS_TAGE = 14;

export type Merkzettel = { ohne: Punkt[]; gesehen: Punkt[] };
type Eintrag = Merkzettel & { am: number };
const SCHLUESSEL = 'igmg-stundenschluss';
const TAG = 86_400_000;

const nurPunkte = (wert: unknown): Punkt[] => (Array.isArray(wert) ? PUNKTE.filter((p) => wert.includes(p)) : []);

/** Alles, was gespeichert ist; was sich nicht lesen lässt oder zu alt ist, fällt weg. */
export function leseAlle(roh: string | null, jetzt: number): Record<string, Eintrag> {
  let alles: unknown;
  try {
    alles = JSON.parse(roh ?? '{}');
  } catch {
    return {};
  }
  if (!alles || typeof alles !== 'object') return {};
  return Object.fromEntries(
    Object.entries(alles).flatMap(([termin, e]: [string, Partial<Eintrag> | null]) =>
      e && typeof e.am === 'number' && jetzt - e.am < SCHLUSS_TAGE * TAG
        ? [[termin, { am: e.am, ohne: nurPunkte(e.ohne), gesehen: nurPunkte(e.gesehen) }]]
        : [],
    ),
  );
}

/** Ohne Speicherzugriff (privates Fenster, gesperrt) hält der Stand, solange die Seite offen ist */
let ersatz: string | null = null;
function rohstand(): string | null {
  try {
    return localStorage.getItem(SCHLUESSEL) ?? ersatz;
  } catch {
    return ersatz;
  }
}

/** Merkzettel eines Termins als Text: gleicher Stand, gleicher Text (für `useSyncExternalStore`) */
export function liesMerkzettel(termin: string): string {
  const e = leseAlle(rohstand(), Date.now())[termin];
  return e ? JSON.stringify({ ohne: e.ohne, gesehen: e.gesehen }) : '';
}

export function entfalte(text: string): Merkzettel {
  return text ? (JSON.parse(text) as Merkzettel) : { ohne: [], gesehen: [] };
}

const hoerer = new Set<() => void>();
export function abonniereMerkzettel(melde: () => void): () => void {
  hoerer.add(melde);
  addEventListener('storage', melde);
  return () => {
    hoerer.delete(melde);
    removeEventListener('storage', melde);
  };
}

export function schreibeMerkzettel(termin: string, neu: Partial<Merkzettel>): void {
  const alle = leseAlle(rohstand(), Date.now());
  alle[termin] = { ...(alle[termin] ?? { ohne: [], gesehen: [] }), ...neu, am: Date.now() };
  ersatz = JSON.stringify(alle);
  try {
    localStorage.setItem(SCHLUESSEL, ersatz);
  } catch {
    // Dann gilt der Stand nur für diesen Besuch
  }
  for (const melde of hoerer) melde();
}

/**
 * Erledigt und schon gesehen, das weiß beim Laden nur das Gerät: Ohne diese Zeile stünde nach jedem Neuladen kurz „Fehlt noch
 * etwas?“ da, und das ganze Blatt spränge. Dieselbe Bedingung steht in `Stundenschluss` noch einmal für React.
 */
export const SCHON_ERLEDIGT = `try{const s=document.currentScript.previousElementSibling,e=JSON.parse(localStorage.getItem('${SCHLUESSEL}'))[s.dataset.termin];if(Date.now()-e.am<${SCHLUSS_TAGE * TAG}&&[...s.querySelectorAll('[data-punkt]')].every(({dataset:{punkt:p,da}})=>e.gesehen.includes(p)&&(da===''||e.ohne.includes(p))))s.dataset.weg=''}catch{}`;
