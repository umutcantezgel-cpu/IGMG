import { teileMitVersatz, versHtml } from '@/lib/quran/satz';
import { ladeWoerter } from './daten';
import { adresse } from './leser-typen';
import { mitPausen } from './pausen';

/**
 * Höchstens so lange arbeitet der Nachsatz am Stück, dann gibt er den Hauptthread frei (Z-08): Al-Baqara (286 Verse)
 * war eine einzige Aufgabe von rund 470 ms bei CPU 4× und blockierte Eingaben.
 */
export const ABSCHNITT_MS = 8;

/** Hauptthread freigeben: `scheduler.yield()`, wo vorhanden (setzt vor anderen Aufgaben fort), sonst eine neue Aufgabe. */
export function pause(): Promise<void> {
  const s = (globalThis as { scheduler?: { yield?: () => Promise<void> } }).scheduler;
  return typeof s?.yield === 'function' ? s.yield() : new Promise((weiter) => setTimeout(weiter, 0));
}

/** Der Vers im oberen Drittel des Fensters, auch wenn gerade ein Fenster der Leiste darüberliegt */
function gelesen(): Element | null {
  for (const e of document.elementsFromPoint(innerWidth / 2, innerHeight / 3)) {
    const vers = e.closest('.vers');
    if (vers) return vers;
  }
  return null;
}

/**
 * Der gelesene Vers bleibt an seinem Platz, während die Verse darüber neu gesetzt werden: Jeder Aufruf gleicht aus, was sich seit dem
 * vorigen verschoben hat. Wer inzwischen gerollt hat, liest woanders; dann gilt der neue Stand.
 */
export function halteVers(): () => void {
  let vers: Element | null = null;
  let oben = 0;
  let stand = -1;
  return () => {
    const versatz = vers && window.scrollY === stand ? vers.getBoundingClientRect().top - oben : null;
    if (versatz === null) {
      vers = window.scrollY > 0 ? gelesen() : null;
      oben = vers?.getBoundingClientRect().top ?? 0;
    } else if (Math.abs(versatz) >= 1) window.scrollBy({ top: versatz, behavior: 'instant' });
    stand = window.scrollY;
  };
}

/**
 * Nachsatz für sehr lange Suren (`data-roh`, siehe `VOLLSATZ_GRENZE` in lib/quran/satz.ts): Das HTML trägt den Vers
 * als schlichten Text; hier entstehen nach dem Laden dieselben Wort-Spans und Tajwid-Abschnitte wie im vollen Satz –
 * aus dem Text im Dokument und den Tajwid-Segmenten der Wort-Route. Der Text selbst bleibt unverändert (gleiche
 * Codepunkte); passt ein Vers nicht zur Wortliste, bleibt er schlicht. Die Arbeit läuft in Abschnitten von höchstens
 * `ABSCHNITT_MS`, und nach jedem steht der gelesene Vers wieder an seinem Platz (`jetzt` und `halte` nur für Tests austauschbar).
 */
export async function reichereAn(
  c: HTMLElement,
  muster: string,
  jetzt: () => number = () => performance.now(),
  halte: () => void = halteVers(),
): Promise<void> {
  const listen = [...c.querySelectorAll<HTMLElement>('ol[data-sure]')].filter((ol) => ol.querySelector('.vers-ar[data-roh]'));
  for (const ol of listen) {
    const sure = Number(ol.dataset.sure);
    const daten = await ladeWoerter(adresse(muster, { s: sure }));
    halte();
    let beginn = jetzt();
    for (const p of ol.querySelectorAll<HTMLElement>('.vers-ar[data-roh]')) {
      if (jetzt() - beginn >= ABSCHNITT_MS) {
        halte();
        await pause();
        halte();
        beginn = jetzt();
      }
      // Während der Pause kann sich das Dokument geändert haben (Seitenwechsel): nur noch schlichte Verse im Dokument
      if (!p.isConnected || !p.hasAttribute('data-roh')) continue;
      const vers = Number(p.closest<HTMLElement>('[data-v]')?.dataset.v);
      const d = daten.verse[vers];
      const teile = teileMitVersatz(p.textContent ?? '');
      const woerter = teile.filter((t) => t.pos !== null);
      if (!d || woerter.length !== d.w.length || woerter.some((t, i) => t.versatz !== d.w[i]?.[1])) continue;
      p.innerHTML = mitPausen(versHtml(teile, d.tj));
      p.removeAttribute('data-roh');
    }
    halte();
  }
}
