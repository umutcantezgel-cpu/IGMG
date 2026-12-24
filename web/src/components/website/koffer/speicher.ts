import { FELDLAENGE, FRAGEN, KOFFER_SPEICHER, type FrageId, type Kofferinhalt, type Notiz } from './fragen';

const hoerer = new Set<() => void>();
export function abonniereKoffer(h: () => void) {
  hoerer.add(h);
  addEventListener('storage', h);
  return () => {
    hoerer.delete(h);
    removeEventListener('storage', h);
  };
}
/** Sperrt der Browser den Speicher oder ist er voll, hält der Koffer bis zum Verlassen der Seite hier: Kein Wort geht beim Zuklappen verloren */
let ersatz: string | null = null;
/** Roher Stand als Text, damit React Gleiches erkennt */
export function kofferstand(): string {
  if (ersatz !== null) return ersatz;
  try {
    return localStorage.getItem(KOFFER_SPEICHER) ?? '';
  } catch {
    return '';
  }
}

/** Der Inhalt, nur bekannte Fragen und nur Text: Ein verdorbener Speicher macht die Seite nicht kaputt. */
export function leseKoffer(roh = kofferstand()): Kofferinhalt {
  const aus: Kofferinhalt = {};
  try {
    const alles = JSON.parse(roh || '{}') as Record<string, Record<string, unknown> | undefined>;
    for (const { id } of FRAGEN) {
      const n: Notiz = {};
      for (const feld of ['jahr', 'ort', 'text'] as const) {
        const wert = alles[id]?.[feld];
        if (typeof wert === 'string' && wert.trim()) n[feld] = wert.slice(0, FELDLAENGE[feld]);
      }
      if (Object.keys(n).length) aus[id] = n;
    }
  } catch {
    // unlesbar: ein leerer Koffer
  }
  return aus;
}

/** Merkt sich eine Notiz; ohne Inhalt verschwindet sie. */
export function merkeNotiz(id: FrageId, notiz: Notiz) {
  const { [id]: _alt, ...rest } = leseKoffer();
  const n = Object.fromEntries(Object.entries(notiz).filter(([, w]) => w?.trim()));
  schreibe(Object.keys(n).length ? { ...rest, [id]: n } : rest);
}
export const leereKoffer = () => schreibe({});

function schreibe(inhalt: Kofferinhalt) {
  const roh = Object.keys(inhalt).length ? JSON.stringify(inhalt) : '';
  try {
    if (roh) localStorage.setItem(KOFFER_SPEICHER, roh);
    else localStorage.removeItem(KOFFER_SPEICHER);
    ersatz = null;
  } catch {
    ersatz = roh;
  }
  hoerer.forEach((h) => h());
}

/** Jahr und Ort in einer Zeile, wie sie im Heft und im Brief stehen */
export const zeitUndOrt = (n: Notiz) => [n.jahr, n.ort].filter(Boolean).join(', ');
