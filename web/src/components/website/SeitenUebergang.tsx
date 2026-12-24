'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { beobachteAbrufe } from '@/lib/abrufe';
import { behalteAuswahl } from '@/lib/formulare/auswahl';
import { beobachteGlanz } from '@/lib/gestaltung/glanz';
import { merkeSprungmarken } from '@/lib/gestaltung/sprungmarken';
import { internesZiel, istSprachwahl, verlaesstSeite } from '@/lib/gestaltung/wege';

type Wechsel = typeof import('./seitenwechsel');

let baustein: Promise<Wechsel | null> | undefined;
/** Der Baustein mit dem Übergang; `null` ohne Netz, dann versucht es der nächste Klick wieder */
function hole(): Promise<Wechsel | null> {
  return (baustein ??= import('./seitenwechsel').catch(() => {
    baustein = undefined;
    return null;
  }));
}

/** Ruft `dann`, sobald die Seite geladen ist und der Browser nichts zu tun hat, oder beim ersten Druck auf den Schirm */
function inRuhe(dann: () => void): () => void {
  let uhr: ReturnType<typeof setTimeout> | undefined;
  let ruhe: number | undefined;
  const geladen = () => {
    if (typeof requestIdleCallback === 'function') ruhe = requestIdleCallback(dann, { timeout: 3000 });
    else uhr = setTimeout(dann, 300);
  };
  if (document.readyState === 'complete') geladen();
  else window.addEventListener('load', geladen, { once: true });
  window.addEventListener('pointerdown', dann, { once: true, capture: true, passive: true });
  return () => {
    clearTimeout(uhr);
    if (ruhe !== undefined) cancelIdleCallback(ruhe);
    window.removeEventListener('load', geladen);
    window.removeEventListener('pointerdown', dann, true);
  };
}

/**
 * B-05 Seitenwechsel (L-E10): Kopf und Leiste stehen, der Inhalt (`view-transition-name: seite` im Seitenrahmen)
 * blendet über. React-`<ViewTransition>` löst hier nicht aus, weil Next mit Cache Components verlassene Seiten per
 * `<Activity>` versteckt statt sie auszuhängen. Deshalb startet dieser Baustein den Übergang selbst: Klick auf einen
 * internen Link → `document.startViewTransition` → darin `router.push` → Ende, sobald die neue Seite steht.
 * Ohne Unterstützung im Browser, bei reduzierter Bewegung, Zusatztasten, neuen Fenstern, Downloads, fremden Zielen,
 * Sprungmarken auf derselben Seite und Zielen in der Verwaltung (`ohneUebergang`) bleibt der normale Link-Klick
 * unverändert.
 * Erst laden, dann wechseln (ADR 0055 „Flüssig“ Nr. 22): Schon beim Drücken holt der Router die Zielseite. Der Übergang hält das
 * Bild an und beginnt deshalb erst, wenn alles da ist; bis dahin lebt die alte Seite, der Verweis ist gekennzeichnet, und ab
 * einer Viertelsekunde wächst der goldene Faden. Dauert es länger als `LADEN_MS`, geht es ohne Übergang weiter.
 * Gibt es gemeinsame Elemente (Karte → Detail), setzt der Baustein `data-uebergang='morph'` an `<html>`: Titel und Bild fliegen
 * an ihren Platz, während sich die neue Seite über die stehende alte legt (B-05).
 * Nach dem Übergang steht das Kennzeichen nicht mehr an `<html>`.
 * Ein Verweis mit `data-tor` ist eine Tür: `data-uebergang='tor'` und die Lage der Tür als Eigenschaften (`tor.css`).
 * Ein Verweis in `[data-blatt]` blättert (Sure, Cüz, Hadith-Buch): `data-uebergang='blatt'`, die neue Seite schiebt sich deckend von
 * der Seite herein, nie liegen zwei Korantexte durchscheinend übereinander.
 * B-26 (Fortschreibung von B-05): Die neue Seite kommt hinter einer Fliesenkante herein; `data-richtung` an `<html>`
 * (aus der Pfadtiefe) bestimmt, ob von oben oder von unten. Die alte Seite heißt dafür so lange `seite-alt`: Alte und neue
 * Seite sind dann zwei Ebenen, und der Browser verschiebt sie nur, statt eine Maske bei jedem Bild neu zu malen.
 * Der Wechsel selbst steht in `seitenwechsel.ts` und kommt erst, wenn die Seite geladen ist und der Browser nichts zu tun hat, spätestens
 * mit dem ersten Druck auf den Schirm (K-12): Zum Lesen der ersten Seite braucht ihn niemand.
 */
export function SeitenUebergang() {
  const router = useRouter();

  useEffect(beobachteGlanz, []);
  useEffect(behalteAuswahl, []);
  useEffect(merkeSprungmarken, []);
  useEffect(beobachteAbrufe, []);
  useEffect(() => {
    let weg = false;
    let loese: (() => void) | undefined;
    const halt = inRuhe(() => {
      void hole().then((m) => {
        if (!weg) loese ??= m?.beobachteZurueck();
      });
    });
    return () => {
      weg = true;
      halt();
      loese?.();
    };
  }, []);
  useEffect(() => {
    function klick(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const weg = internesZiel(e);
      if (!weg) {
        if (verlaesstSeite(e)) void baustein?.then((m) => m?.ueberholt());
        return;
      }
      const sprache = istSprachwahl(weg.link);
      const bewegt = typeof document.startViewTransition === 'function' && !matchMedia('(prefers-reduced-motion: reduce)').matches;
      // Der gewöhnliche Klick; nur das Kennzeichen bleibt, bis die neue Seite steht
      if (!bewegt && !sprache) {
        void hole().then((m) => m?.begleite(weg));
        return;
      }
      e.preventDefault();
      void hole().then((m) => {
        if (!m) router.push(weg.ziel + weg.url.hash);
        else if (bewegt) void m.geheZu(router, weg);
        else void m.wechsleSprache(router, weg.ziel, false);
      });
    }

    /** Beim Drücken holt der Router die Zielseite. Ein Finger, der nur rollt, löst nichts aus. */
    let gedrueckt: ReturnType<typeof setTimeout> | undefined;
    function druecken(e: PointerEvent) {
      clearTimeout(gedrueckt);
      const weg = e.button === 0 ? internesZiel(e) : null;
      if (!weg) return;
      gedrueckt = setTimeout(() => router.prefetch(weg.ziel), e.pointerType === 'touch' ? 60 : 0);
      if (istSprachwahl(weg.link)) void import('./sprachwechsel').catch(() => undefined);
    }
    const losgelassen = () => clearTimeout(gedrueckt);

    // Einfangphase am Fenster: vor dem Klick-Handler von next/link, der vorbeugend verhinderte Klicks übergeht.
    window.addEventListener('click', klick, true);
    window.addEventListener('pointerdown', druecken, { capture: true, passive: true });
    window.addEventListener('pointercancel', losgelassen, { capture: true, passive: true });
    return () => {
      losgelassen();
      window.removeEventListener('click', klick, true);
      window.removeEventListener('pointerdown', druecken, true);
      window.removeEventListener('pointercancel', losgelassen, true);
    };
  }, [router]);

  return <span aria-hidden className="ladefaden" />;
}
