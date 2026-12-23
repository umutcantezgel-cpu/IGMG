/**
 * Offene Abrufe einer Zielseite (ADR 0055 „Flüssig“ Nr. 22). `document.startViewTransition` hält das Bild an, bis die neue Seite
 * steht. Damit niemand auf ein stehendes Bild schaut, während noch geladen wird, beginnt der Seitenwechsel erst, wenn alles da
 * ist: die Seiteninhalte (Abrufe mit `_rsc`) und die Bausteine, die sie nachladen (Skripte und Stile im Kopf des Dokuments).
 * Next sagt nicht, wann ein Vorabruf fertig ist. Deshalb zählt dieser Baustein selbst: Beginn am `fetch`, Ende an den Zeiten,
 * die der Browser über fertige Abrufe meldet.
 */
const seiten = new Map<string, number>();
const bausteine = new Set<EventTarget>();

/** Pfad eines Seitenabrufs, sonst null */
function seitenpfad(adresse: string): string | null {
  if (!adresse.includes('_rsc=')) return null;
  const url = new URL(adresse, location.href);
  return url.origin === location.origin ? url.pathname : null;
}

function zaehle(pfad: string | null, um: 1 | -1) {
  if (pfad === null) return;
  const stand = Math.max(0, (seiten.get(pfad) ?? 0) + um);
  if (stand) seiten.set(pfad, stand);
  else seiten.delete(pfad);
}

let laeuft = false;

/** Beginnt zu zählen, einmal je Dokument: Der Stand muss den Wechsel von Seite zu Seite überdauern. */
export function beobachteAbrufe(): void {
  if (laeuft || typeof PerformanceObserver === 'undefined' || !PerformanceObserver.supportedEntryTypes?.includes('resource')) return;
  laeuft = true;
  const echt = window.fetch;
  window.fetch = (ziel, optionen) => {
    const pfad = seitenpfad(ziel instanceof Request ? ziel.url : String(ziel));
    zaehle(pfad, 1);
    const antwort = echt.call(window, ziel, optionen);
    // Abgebrochen oder ohne Netz: Dann meldet nicht jeder Browser ein Ende
    if (pfad !== null) antwort.catch(() => zaehle(pfad, -1));
    return antwort;
  };
  const zeiten = new PerformanceObserver((liste) => {
    for (const e of liste.getEntries() as PerformanceResourceTiming[]) if (e.initiatorType === 'fetch') zaehle(seitenpfad(e.name), -1);
  });
  zeiten.observe({ type: 'resource' });
  const kopf = new MutationObserver((aenderungen) => {
    for (const el of aenderungen.flatMap((a) => [...a.addedNodes])) {
      if (!(el instanceof HTMLScriptElement && el.src) && !(el instanceof HTMLLinkElement && el.rel === 'stylesheet')) continue;
      bausteine.add(el);
      const da = () => bausteine.delete(el);
      el.addEventListener('load', da, { once: true });
      el.addEventListener('error', da, { once: true });
    }
  });
  kopf.observe(document.head, { childList: true });
}

const offen = (pfad: string) => seiten.has(pfad) || bausteine.size > 0;

/**
 * Wartet, bis für `pfad` nichts mehr unterwegs ist (kurz ruhig, weil auf den Aufbau der Seite ihr Inhalt folgt). `true`: alles da;
 * `false`: nach `hoechstens` ms immer noch nicht.
 */
export async function warteAufAbrufe(pfad: string, hoechstens: number): Promise<boolean> {
  const start = performance.now();
  let ruhigSeit = offen(pfad) ? Infinity : -Infinity;
  while (performance.now() - ruhigSeit < 40) {
    if (performance.now() - start > hoechstens) return false;
    await new Promise((weiter) => setTimeout(weiter, 12));
    if (offen(pfad)) ruhigSeit = Infinity;
    else if (ruhigSeit === Infinity) ruhigSeit = performance.now();
  }
  return true;
}
