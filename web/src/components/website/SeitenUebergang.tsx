'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { behalteAuswahl } from '@/lib/formulare/auswahl';
import { beobachteGlanz } from '@/lib/gestaltung/glanz';
import { morphKlasse } from './morph';

/**
 * Längste Wartezeit auf die neue Seite. Unter der Grenze des Browsers (4 s, danach bricht er den Übergang ab); danach
 * endet der Übergang auch ohne neue Seite, nichts bleibt eingefroren.
 */
const HOECHSTENS_MS = 3500;

/**
 * Jüngster Übergang. Nur er räumt das Kennzeichen `data-uebergang` wieder ab: Ein schnellerer Klick dazwischen
 * übernimmt den Zustand, der ältere Übergang darf ihn nicht löschen.
 */
let letzter: ViewTransition | null = null;

/** Kurze Pause über setTimeout: requestAnimationFrame ruft der Browser während der Übergangs-Aktualisierung nicht auf. */
function pause(ms: number): Promise<void> {
  return new Promise((fertig) => setTimeout(fertig, ms));
}

/** Der sichtbare Seiteninhalt (Seitenrahmen, `data-seite`); verlassene Seiten versteckt Next per Activity. */
function sichtbareSeite(): Element | undefined {
  return [...document.querySelectorAll('[data-seite]')].find((el) => el.getClientRects().length > 0);
}

/**
 * Wartet, bis die Adresse auf das Ziel zeigt und ein neuer Seiteninhalt sichtbar ist (gestreamte Seiten stehen erst
 * nach der Adresse), dann kurz nach. So zeigt der neue Schnappschuss die neue Seite.
 */
async function warteAufSeite(ziel: string, alt: Element | undefined): Promise<void> {
  const start = performance.now();
  const fertig = () => {
    const jetzt = sichtbareSeite();
    return location.pathname + location.search === ziel && jetzt !== undefined && jetzt !== alt;
  };
  while (!fertig() && performance.now() - start < HOECHSTENS_MS) {
    await pause(16);
  }
  await pause(32);
}

/**
 * Zurück und Vor im Browser: Die Seite steht sofort an der gemerkten Stelle, darum gibt es hier keinen Übergang mit
 * Schnappschuss (er nähme die alte Seite erst nach dem Rollsprung auf). Stattdessen kommt der Inhalt ein kurzes Stück aus
 * der Richtung herein, in die es geht. Wischt das Gerät selbst (iOS, Android), bleibt es dabei.
 */
function beobachteZurueck(): () => void {
  if (typeof navigation === 'undefined') return () => {};
  let gewischt = false;
  const wechsel = (e: NavigationCurrentEntryChangeEvent) => {
    if (e.navigationType !== 'traverse' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const zurueck = e.from.index > (navigation.currentEntry?.index ?? 0);
    const alt = sichtbareSeite();
    const start = performance.now();
    gewischt = false;
    const warte = () => {
      const neu = sichtbareSeite();
      if (neu && neu !== alt) {
        if (gewischt || !(neu instanceof HTMLElement)) return;
        // Der kurze Weg darf rechts keine Rollbreite öffnen
        const rahmen = neu.parentElement;
        rahmen?.style.setProperty('overflow-x', 'clip');
        neu
          .animate(
            { opacity: [0.35, 1], translate: [`${zurueck ? -1.5 : 1.5}rem`, '0'] },
            { duration: 320, easing: getComputedStyle(neu).getPropertyValue('--ease-eintritt') || 'ease-out' },
          )
          .finished.catch(() => undefined)
          .then(() => rahmen?.style.removeProperty('overflow-x'));
      } else if (performance.now() - start < 1000) {
        requestAnimationFrame(warte);
      }
    };
    requestAnimationFrame(warte);
  };
  const herkunft = (e: PopStateEvent) => {
    gewischt = e.hasUAVisualTransition === true;
  };
  navigation.addEventListener('currententrychange', wechsel);
  window.addEventListener('popstate', herkunft);
  return () => {
    navigation.removeEventListener('currententrychange', wechsel);
    window.removeEventListener('popstate', herkunft);
  };
}

/** Tiefe eines Pfads ohne Sprachpräfix: „/tr/kuran/2“ → 2, „/“ → 0. */
export function pfadTiefe(pfad: string): number {
  return pfad
    .split('/')
    .filter(Boolean)
    .filter((teil, i) => !(i === 0 && (teil === 'tr' || teil === 'en' || teil === 'de'))).length;
}

/** B-26: Richtung des Seitenwechsels – tiefer und seitlich von oben, höher von unten. */
export function richtungZwischen(von: string, nach: string): 'tiefer' | 'hoeher' | 'seitlich' {
  const a = pfadTiefe(von);
  const b = pfadTiefe(nach);
  return b > a ? 'tiefer' : b < a ? 'hoeher' : 'seitlich';
}

/**
 * Ziele ohne Seitenwechsel-Übergang: die Verwaltung (auch mit Sprachpräfix). Sie hat einen eigenen Rahmen ohne `seite`
 * und `kopf` – der Übergang wartete dort bis zur Höchstzeit auf einen Seitenrahmen, und der Rundgang der Vorführung
 * (ADR 0051) ist sehr lang: Die alte Seite blieb sekundenlang über der neuen stehen. Dort bleibt es beim normalen Klick.
 */
export function ohneUebergang(pfad: string): boolean {
  return /^\/(?:(?:de|tr|en)\/)?verwaltung(?:\/|$)/.test(pfad);
}

/**
 * Gemeinsame Elemente (O-13): Liegt der Link in einer Karte mit `data-morph-karte`, bekommen deren markierte Elemente
 * (`data-morph="titel"`, `"bild"`) jetzt den Namen, den die Detailseite fest trägt (`morphStil`, morph.ts).
 */
function benenneKarte(link: Element): HTMLElement[] {
  const karte = link.closest<HTMLElement>('[data-morph-karte]');
  if (!karte) return [];
  const markiert = [...karte.querySelectorAll<HTMLElement>('[data-morph]')];
  for (const el of markiert) {
    el.style.setProperty('view-transition-name', `${karte.dataset.morphKarte}-${el.dataset.morph}`);
    el.style.setProperty('view-transition-class', morphKlasse(el.dataset.morph));
  }
  return markiert;
}

/**
 * Was außerhalb des Seiteninhalts im Fenster steht und mit der alten Seite geht (`data-geht`): die Tür am Seitenende, Fuß und
 * Daumenleiste. Der Name gilt nur für den alten Schnappschuss; `loese` nimmt ihn weg, bevor die neue Seite aufgenommen wird, und
 * hält fest, was unter dem neuen Seitenkopf (`oben`) wegbleibt.
 */
function benenneBegleiter() {
  const begleiter = [...document.querySelectorAll<HTMLElement>('[data-geht]')]
    .map((el) => ({ el, name: `${el.dataset.geht}-alt`, lage: el.getBoundingClientRect() }))
    .filter(({ lage }) => lage.height > 0 && lage.top < innerHeight && lage.bottom > 0);
  for (const { el, name } of begleiter) el.style.setProperty('view-transition-name', name);
  return (oben?: number) => {
    for (const { el, name, lage } of begleiter) {
      el.style.removeProperty('view-transition-name');
      if (oben !== undefined) document.documentElement.style.setProperty(`--${name}`, `${Math.max(0, Math.round(oben - lage.top))}px`);
    }
  };
}

/**
 * Der Weg durch eine Tür (`data-tor`, `tor.css`): Lage der Tür im Fenster und das Stück der neuen Seite, das zuerst darin
 * steht – das Element zum Auswahlausdruck in `data-tor`, sonst der Anfang der Seite.
 */
function setzeTor(stil: CSSStyleDeclaration, tor: DOMRect, wahl: string | undefined) {
  const x = tor.left + tor.width / 2;
  const y = tor.top + tor.height / 2;
  // Ohne Ziel: die obere linke Ecke des Fensters (dort steht der Titel), so groß, wie die Form der Tür es zulässt
  const passt = Math.min(document.documentElement.clientWidth / tor.width, innerHeight / tor.height);
  const innen =
    (wahl && sichtbareSeite()?.querySelector(wahl)?.getBoundingClientRect()) || new DOMRect(0, 0, tor.width * passt, tor.height * passt);
  const werte = {
    '--tor-x': x,
    '--tor-y': y,
    '--tor-b': tor.width,
    '--tor-innen-x': innen.left + innen.width / 2,
    '--tor-innen-y': innen.top + innen.height / 2,
  };
  for (const [name, wert] of Object.entries(werte)) stil.setProperty(name, `${Math.round(wert)}px`);
  stil.setProperty('--tor-klein', Math.min(1, tor.height / innen.height).toFixed(3));
}

/**
 * B-05 Seitenwechsel (L-E10): Kopf und Leiste stehen, der Inhalt (`view-transition-name: seite` im Seitenrahmen)
 * blendet über. React-`<ViewTransition>` löst hier nicht aus, weil Next mit Cache Components verlassene Seiten per
 * `<Activity>` versteckt statt sie auszuhängen. Deshalb startet dieser Baustein den Übergang selbst: Klick auf einen
 * internen Link → `document.startViewTransition` → darin `router.push` → Ende, sobald die neue Seite steht.
 * Ohne Unterstützung im Browser, bei reduzierter Bewegung, Zusatztasten, neuen Fenstern, Downloads, fremden Zielen,
 * Sprungmarken auf derselben Seite und Zielen in der Verwaltung (`ohneUebergang`) bleibt der normale Link-Klick
 * unverändert.
 * Gibt es gemeinsame Elemente (Karte → Detail), setzt der Baustein `data-uebergang='morph'` an `<html>`: Titel und Bild fliegen
 * an ihren Platz, während sich die neue Seite über die stehende alte legt (B-05).
 * Nach dem Übergang steht das Kennzeichen nicht mehr an `<html>`.
 * Ein Verweis mit `data-tor` ist eine Tür: `data-uebergang='tor'` und die Lage der Tür als Eigenschaften (`tor.css`).
 * B-26 (Fortschreibung von B-05): Die neue Seite kommt hinter einer Fliesenkante herein; `data-richtung` an `<html>`
 * (aus der Pfadtiefe) bestimmt, ob von oben oder von unten. Die alte Seite heißt dafür so lange `seite-alt`: Alte und neue
 * Seite sind dann zwei Ebenen, und der Browser verschiebt sie nur, statt eine Maske bei jedem Bild neu zu malen.
 */
export function SeitenUebergang() {
  const router = useRouter();

  useEffect(beobachteZurueck, []);
  useEffect(beobachteGlanz, []);
  useEffect(behalteAuswahl, []);
  useEffect(() => {
    function klick(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (typeof document.startViewTransition !== 'function') return;
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const link = e.target instanceof Element ? e.target.closest('a[href]') : null;
      if (!(link instanceof HTMLAnchorElement)) return;
      if ((link.target && link.target !== '_self') || link.hasAttribute('download')) return;
      const url = new URL(link.href, location.href);
      if (url.origin !== location.origin) return;
      const ziel = url.pathname + url.search;
      if (ziel === location.pathname + location.search) return;
      if (ohneUebergang(url.pathname)) return;
      e.preventDefault();
      const markiert = benenneKarte(link);
      // B-26: tiefer und seitlich → Fliesenkante von oben, höher → von unten; der Kopf steht
      document.documentElement.dataset.richtung = richtungZwischen(location.pathname, url.pathname);
      // Durch die Tür (`data-tor` am Verweis, ADR 0055): Die neue Seite wächst aus dem Türbogen, die alte kommt näher
      const tuer = link.closest('[data-weiter]')?.querySelector('[data-tuer]') ?? link;
      const tor = link.dataset.tor === undefined ? null : tuer.getBoundingClientRect();
      if (tor) {
        document.documentElement.dataset.uebergang = 'tor';
      } else if (markiert.length) {
        document.documentElement.dataset.uebergang = 'morph';
      } else {
        delete document.documentElement.dataset.uebergang;
      }
      const alt = sichtbareSeite();
      const altOben = alt?.getBoundingClientRect().top ?? 0;
      const getrennt = !tor && alt instanceof HTMLElement ? alt : null;
      getrennt?.style.setProperty('view-transition-name', 'seite-alt');
      const loese = benenneBegleiter();
      const uebergang = document.startViewTransition(async () => {
        router.push(ziel + url.hash);
        await warteAufSeite(ziel, alt);
        // Beginn der neuen Seite im Fenster und was von der alten darüber hinausragt (B-26)
        const neuOben = sichtbareSeite()?.getBoundingClientRect().top ?? altOben;
        const stil = document.documentElement.style;
        loese(neuOben);
        stil.setProperty('--seite-oben', `${Math.round(neuOben)}px`);
        stil.setProperty('--seite-ueber', `${Math.max(0, Math.round(neuOben - altOben))}px`);
        if (tor) setzeTor(stil, tor, link.dataset.tor);
      });
      letzter = uebergang;
      // Nach dem Übergang die Namen wieder lösen (Rückweg ohne doppelte Namen)
      void uebergang.finished.finally(() => {
        loese();
        for (const el of markiert) {
          el.style.removeProperty('view-transition-name');
          el.style.removeProperty('view-transition-class');
        }
        getrennt?.style.setProperty('view-transition-name', 'seite');
        if (letzter === uebergang) {
          delete document.documentElement.dataset.uebergang;
          delete document.documentElement.dataset.richtung;
          document.documentElement.style.removeProperty('--seite-oben');
          document.documentElement.style.removeProperty('--seite-ueber');
          letzter = null;
        }
      });
    }
    // Einfangphase am Fenster: vor dem Klick-Handler von next/link, der vorbeugend verhinderte Klicks übergeht.
    window.addEventListener('click', klick, true);
    return () => window.removeEventListener('click', klick, true);
  }, [router]);

  return null;
}
