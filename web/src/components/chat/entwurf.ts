/**
 * Gerätespeicher des Elternkanals (Welle 20, B1): bis wann auf diesem Gerät gelesen wurde und was jemand vorgeschrieben hat, solange der
 * Kanal zu ist. Beides bleibt im Browser und geht nie von selbst an den Server. Die Schlüssel im Speicher sind Kennungen, die nur der
 * Server zuordnen kann (`geraeteKennung`): keine Namen, keine Gruppen.
 */
export const GESEHEN = 'igmg-elternkanal-gesehen';
export const ENTWURF = 'igmg-elternkanal-entwurf';

const TAG = 86_400_000;
/** Ein Entwurf ist für den nächsten Morgen da, nicht für immer */
export const ENTWURF_TAGE = 2;
/** Nachrichten löscht der Server nach 90 Tagen; länger merkt sich auch das Gerät nichts */
const GESEHEN_TAGE = 90;
/** Ohne Merker (neues Gerät) gilt nur als neu, was höchstens eine Woche her ist */
const NEU_TAGE = 7;

type Entwurf = { text: string; am: number };

function lies(schluessel: string): string | null {
  try {
    return localStorage.getItem(schluessel);
  } catch {
    return null;
  }
}
function schreibe(schluessel: string, wert: Record<string, unknown>): void {
  try {
    if (Object.keys(wert).length) localStorage.setItem(schluessel, JSON.stringify(wert));
    else localStorage.removeItem(schluessel);
  } catch {
    // Speicher gesperrt oder voll: Dann merkt sich das Gerät eben nichts
  }
}
function objekt(roh: string | null): Record<string, unknown> {
  try {
    const wert: unknown = JSON.parse(roh ?? '{}');
    return wert && typeof wert === 'object' && !Array.isArray(wert) ? (wert as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/** Kam seit dem letzten Öffnen auf diesem Gerät etwas? `roh`: Inhalt von `GESEHEN`. */
export function istNeu(roh: string | null, kennung: string, letzte: number, jetzt: number): boolean {
  const gesehen = objekt(roh)[kennung];
  return typeof gesehen === 'number' ? letzte > gesehen : letzte > jetzt - NEU_TAGE * TAG;
}

/** Entwürfe, die noch gelten: höchstens zwei Tage alt und nicht leer. */
export function gueltigeEntwuerfe(roh: string | null, jetzt: number): Record<string, Entwurf> {
  return Object.fromEntries(
    Object.entries(objekt(roh)).filter((e): e is [string, Entwurf] => {
      const { text, am } = (e[1] ?? {}) as Partial<Entwurf>;
      return typeof text === 'string' && text.trim() !== '' && typeof am === 'number' && am <= jetzt && jetzt - am < ENTWURF_TAGE * TAG;
    }),
  );
}

export const leseGesehen = (): string => lies(GESEHEN) ?? '';

export function merkeGesehen(kennung: string, zeit: number, jetzt = Date.now()): void {
  const da = Object.entries(objekt(lies(GESEHEN))).filter(
    ([k, z]) => k !== kennung && typeof z === 'number' && jetzt - z < GESEHEN_TAGE * TAG,
  );
  schreibe(GESEHEN, Object.fromEntries([...da, [kennung, zeit]]));
}

export const ladeEntwurf = (kennung: string, jetzt = Date.now()): string => gueltigeEntwuerfe(lies(ENTWURF), jetzt)[kennung]?.text ?? '';

/** Merkt den Text; leer heißt weg. */
export function merkeEntwurf(kennung: string, text: string, jetzt = Date.now()): void {
  const { [kennung]: _alt, ...andere } = gueltigeEntwuerfe(lies(ENTWURF), jetzt);
  schreibe(ENTWURF, text.trim() ? { ...andere, [kennung]: { text, am: jetzt } } : andere);
}

/** Abgelaufenes verschwindet beim nächsten Besuch von „Mein Bereich“ auch aus dem Speicher. */
export function raeumeEntwuerfe(jetzt = Date.now()): void {
  const roh = lies(ENTWURF);
  if (roh !== null) schreibe(ENTWURF, gueltigeEntwuerfe(roh, jetzt));
}

/** Beim Abmelden bleibt nichts Geschriebenes auf dem Gerät. */
export const loescheEntwuerfe = (): void => schreibe(ENTWURF, {});
