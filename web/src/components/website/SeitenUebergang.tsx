'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { beobachteAbrufe, warteAufAbrufe } from '@/lib/abrufe';
import { behalteAuswahl } from '@/lib/formulare/auswahl';
import { merkeSprungmarken } from '@/lib/gestaltung/sprungmarken';
import { beobachteGlanz } from '@/lib/gestaltung/glanz';
import { morphKlasse } from './morph';

/**
 * Längste Wartezeit auf die neue Seite. Unter der Grenze des Browsers (4 s, danach bricht er den Übergang ab); danach
 * endet der Übergang auch ohne neue Seite, nichts bleibt eingefroren.
 */
const HOECHSTENS_MS = 3500;
/** So lange wird auf die Inhalte der neuen Seite gewartet, bevor es ohne Übergang weitergeht; die alte Seite bleibt dabei bedienbar. */
const LADEN_MS = 3000;
/** Ab hier zeigt der goldene Faden, dass geladen wird. */
const FADEN_MS = 250;

/** Nummer des jüngsten Klicks: Wer während des Ladens woanders hingeht, bekommt nur noch das neue Ziel. */
let klicks = 0;

/**
 * Jüngster Übergang. Nur er räumt das Kennzeichen `data-uebergang` wieder ab: Ein schnellerer Klick dazwischen
 * übernimmt den Zustand, der ältere Übergang darf ihn nicht löschen.
 */
let letzter: ViewTransition | null = null;

/** Kurze Pause über setTimeout: requestAnimationFrame ruft der Browser während der Übergangs-Aktualisierung nicht auf. */
function pause(ms: number): Promise<void> {
  return new Promise((fertig) => setTimeout(fertig, ms));
}

/** Der sichtbare Seiteninhalt (Seitenrahmen, `data-seite` in `main`; auch die Türflügel des Menüs heißen so); verlassene Seiten versteckt Next per Activity. */
function sichtbareSeite(): Element | undefined {
  return [...document.querySelectorAll('main[data-seite], main > [data-seite]')].find((el) => el.getClientRects().length > 0);
}

/**
 * Wartet, bis die Adresse auf das Ziel zeigt und ein neuer Seiteninhalt sichtbar ist (gestreamte Seiten stehen erst
 * nach der Adresse), dann kurz nach. So zeigt der neue Schnappschuss die neue Seite. `false`: Das Ziel kam nicht (langsames Netz,
 * oder jemand ist inzwischen woanders hingegangen).
 */
async function warteAufSeite(ziel: string, alt: Element | undefined, hoechstens = HOECHSTENS_MS): Promise<boolean> {
  const start = performance.now();
  const fertig = () => {
    const jetzt = sichtbareSeite();
    return location.pathname + location.search === ziel && jetzt !== undefined && jetzt !== alt;
  };
  while (!fertig() && performance.now() - start < hoechstens) {
    await pause(16);
  }
  await pause(32);
  return fertig();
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
            { opacity: [0.85, 1], translate: [`${zurueck ? -1.5 : 1.5}rem`, '0'] },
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
 * Was außerhalb des Seiteninhalts im Fenster steht und mit der alten Seite geht (`data-geht`): die Zeile unter dem Kopf, die Tür
 * am Seitenende, Fuß und Daumenleiste. Der Name gilt nur für den alten Schnappschuss; `loese` nimmt ihn weg, bevor die neue Seite aufgenommen wird, und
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
    // Der Bogen der Maske ist 1,35-mal so hoch wie breit: Er sitzt zu Beginn auf der Schwelle, nicht darunter
    '--tor-heb': tor.height / 2 - tor.width * 0.675,
    '--tor-innen-x': innen.left + innen.width / 2,
    '--tor-innen-y': innen.top + innen.height / 2,
  };
  for (const [name, wert] of Object.entries(werte)) stil.setProperty(name, `${Math.round(wert)}px`);
  stil.setProperty('--tor-klein', Math.min(1, tor.height / innen.height).toFixed(3));
}

/**
 * Feste Übergangsnamen (`morphStil`) gelten nur mit einem Partner auf der anderen Seite. Ohne ihn hinge das Teil als Geist über
 * dem Wechsel; so bleibt es Teil seiner Seite. Liefert den Rückweg.
 */
function nurPaare(seite: Element | undefined, paare: ReadonlySet<string>): () => void {
  const einzeln = [...(seite?.querySelectorAll<HTMLElement>('[style*="morph"], [style*="gruppentor"]') ?? [])]
    .map((el) => ({ el, name: el.style.getPropertyValue('view-transition-name') }))
    .filter(({ name }) => name && name !== 'none' && !paare.has(name));
  for (const { el } of einzeln) el.style.setProperty('view-transition-name', 'none');
  return () => {
    for (const { el, name } of einzeln) el.style.setProperty('view-transition-name', name);
  };
}

/** Oberkante der Nischenwand einer Themenseite im Fenster; ohne Wand nichts */
const wandOben = (seite: Element | undefined) => seite?.querySelector('.nischenwand')?.getBoundingClientRect().top;

/** Interner Verweis mit Seitenwechsel: gleiche Herkunft, anderes Ziel, kein Download, kein neues Fenster, nicht in die Verwaltung. */
function internesZiel(e: Event): { link: HTMLAnchorElement; url: URL; ziel: string } | null {
  const link = e.target instanceof Element ? e.target.closest('a[href]') : null;
  if (!(link instanceof HTMLAnchorElement)) return null;
  if ((link.target && link.target !== '_self') || link.hasAttribute('download')) return null;
  const url = new URL(link.href, location.href);
  const ziel = url.pathname + url.search;
  if (url.origin !== location.origin || ziel === location.pathname + location.search || ohneUebergang(url.pathname)) return null;
  return { link, url, ziel };
}

/**
 * Der Verweis antwortet sofort: `data-geht-hin` gibt ihm und seiner Karte das Aussehen, das sie unter dem Zeiger haben (Variante
 * `hover` in globals.css), bis die neue Seite da ist.
 */
function kennzeichne(link: Element): () => void {
  const teile = new Set([link, ...['li', '.group', '[data-morph-karte]'].map((s) => link.closest(s))].filter((el) => el !== null));
  for (const el of teile) el.setAttribute('data-geht-hin', '');
  return () => {
    for (const el of teile) el.removeAttribute('data-geht-hin');
  };
}

/** Verweis auf dieselbe Seite in einer anderen Sprache (Sprachwahl, Telefonmenü, Hinweisfenster): Er nennt sie als `lang` und `hrefLang`. */
const istSprachwahl = (link: HTMLAnchorElement) => link.lang !== '' && link.lang === link.hreflang;

/**
 * Führt der Klick im selben Fenster auf eine andere Seite, die der Browser oder next/link selbst öffnet (Verwaltung, fremde
 * Adresse)? Dann ist ein noch wartender Wechsel überholt.
 */
function verlaesstSeite(e: Event): boolean {
  const link = e.target instanceof Element ? e.target.closest('a[href]') : null;
  if (!(link instanceof HTMLAnchorElement) || (link.target && link.target !== '_self') || link.hasAttribute('download')) return false;
  const url = new URL(link.href, location.href);
  return (
    url.protocol.startsWith('http') && url.origin + url.pathname + url.search !== location.origin + location.pathname + location.search
  );
}

/** Der goldene Faden unter dem Kopf (ohne sichtbaren Kopf am oberen Rand), solange geladen wird. */
function zeigeFaden(alt: Element | undefined) {
  const wurzel = document.documentElement;
  wurzel.style.setProperty('--faden-oben', `${Math.max(0, Math.round(kopfVon(alt)?.getBoundingClientRect().bottom ?? 0))}px`);
  wurzel.dataset.laedt = '';
}

/** Gleich, welcher Klick den Faden gezeigt hat: Nach einem zweiten Tipp räumt der erste nicht mehr auf. */
function loeseFaden() {
  delete document.documentElement.dataset.laedt;
  document.documentElement.style.removeProperty('--faden-oben');
}

/** Kopf oder Zeile darunter: das nächste passende Geschwister vor dem `main` der Seite (verlassene Seiten stehen versteckt daneben) */
function vorherige(seite: Element | undefined, wahl: string): Element | null | undefined {
  let el = seite?.closest('main')?.previousElementSibling;
  while (el && !el.matches(wahl) && !el.matches('header')) el = el.previousElementSibling;
  return el?.matches(wahl) ? el : null;
}
const kopfVon = (seite: Element | undefined) => vorherige(seite, 'header');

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
 */
export function SeitenUebergang() {
  const router = useRouter();

  useEffect(beobachteZurueck, []);
  useEffect(beobachteGlanz, []);
  useEffect(behalteAuswahl, []);
  useEffect(merkeSprungmarken, []);
  useEffect(beobachteAbrufe, []);
  useEffect(() => {
    /**
     * Zwei Sprachen, eine Seite (Welle 19): Der Ort bleibt, nur die Wörter wechseln. Der Baustein kommt erst mit dem Druck auf eine
     * Sprache; ohne `bewegt` (reduzierte Bewegung, alter Browser) geschieht dasselbe sofort.
     */
    async function wechsleSprache(ziel: string, bewegt: boolean) {
      const gehe = () => router.push(ziel, { scroll: false });
      try {
        const { tauscheSprache } = await import('./sprachwechsel');
        await tauscheSprache({
          gehe,
          bewegt,
          seite: sichtbareSeite,
          warte: (alt, hoechstens) => warteAufSeite(ziel, alt, hoechstens),
          ohnePaare: (seite) => nurPaare(seite, new Set()),
          beginnt: (u) => {
            letzter = u;
            return () => letzter === u;
          },
        });
      } catch {
        // Ohne den Baustein (kein Netz) der gewöhnliche Weg
        if (location.pathname + location.search !== ziel) router.push(ziel);
      }
    }

    function starteUebergang(link: HTMLAnchorElement, url: URL, ziel: string): ViewTransition {
      const wurzel = document.documentElement;
      const markiert = benenneKarte(link);
      // B-26: tiefer und seitlich → Fliesenkante von oben, höher → von unten; der Kopf steht
      wurzel.dataset.richtung = richtungZwischen(location.pathname, url.pathname);
      // Durch die Tür (`data-tor` am Verweis, ADR 0055): Die neue Seite wächst aus dem Türbogen, die alte kommt näher
      const tuer = link.closest('[data-weiter]')?.querySelector('[data-tuer]') ?? link;
      const tor = link.dataset.tor === undefined ? null : tuer.getBoundingClientRect();
      const blatt = link.closest('[data-blatt]');
      if (tor) wurzel.dataset.uebergang = 'tor';
      else if (blatt) wurzel.dataset.uebergang = 'blatt';
      else if (markiert.length) wurzel.dataset.uebergang = 'morph';
      else delete wurzel.dataset.uebergang;
      if (blatt) wurzel.style.setProperty('--blatt', link.rel === 'prev' ? '-1' : '1');
      const alt = sichtbareSeite();
      const altOben = alt?.getBoundingClientRect().top ?? 0;
      const altWand = wandOben(alt);
      // Wer gerollt hat, sieht keinen Kopf: Dann kommt der neue von oben herein, statt plötzlich dazustehen
      const kopf = kopfVon(alt);
      if (kopf && kopf.getBoundingClientRect().bottom <= 0) wurzel.dataset.kopf = 'kommt';
      else delete wurzel.dataset.kopf;
      const getrennt = !tor && alt instanceof HTMLElement ? alt : null;
      getrennt?.style.setProperty('view-transition-name', 'seite-alt');
      const namen = (teile: Iterable<HTMLElement>) => [...teile].map((el) => el.style.getPropertyValue('view-transition-name'));
      // Von Tor zu Tor (`data-tore`) stehen alle vier Gruppen auf beiden Seiten
      const tore = link.closest('[data-tore]')?.querySelectorAll<HTMLElement>('[style*="gruppentor"]') ?? [];
      const paare = new Set(namen([...markiert, ...tore]));
      const zurueck = [nurPaare(alt, paare)];
      const loese = benenneBegleiter();
      const uebergang = document.startViewTransition(async () => {
        router.push(ziel + url.hash);
        await warteAufSeite(ziel, alt);
        // Beginn der neuen Seite im Fenster und was von der alten darüber hinausragt (B-26)
        const neu = sichtbareSeite();
        const neuOben = neu?.getBoundingClientRect().top ?? altOben;
        const stil = wurzel.style;
        loese(neuOben);
        // Die Startseite hat keine Zeile unter dem Kopf: Dann weicht die alte mit ihrer Seite, sonst steht gleich die neue da
        const zeile = vorherige(neu, '.kopfzeile');
        if (zeile) wurzel.dataset.weg = 'bleibt';
        else delete wurzel.dataset.weg;
        if (neu !== alt) zurueck.push(nurPaare(neu, paare));
        stil.setProperty('--seite-oben', `${Math.round(neuOben)}px`);
        stil.setProperty('--seite-ueber', `${Math.max(zeile ? 0 : -altOben, Math.round(neuOben - altOben))}px`);
        // Von Thema zu Thema wandert die Wand, und Nischen kommen auf ihrer Höhe an den Rand; sonst gehört sie zur Seite (wissen.css)
        const neuWand = wandOben(neu);
        if (altWand !== undefined && neuWand !== undefined) stil.setProperty('--wand-weg', `${Math.round(altWand - neuWand)}px`);
        else wurzel.dataset.wand = 'fest';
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
        for (const weg of zurueck) weg();
        getrennt?.style.setProperty('view-transition-name', 'seite');
        if (letzter === uebergang) {
          for (const name of ['uebergang', 'richtung', 'kopf', 'wand', 'weg']) delete wurzel.dataset[name];
          for (const name of ['--seite-oben', '--seite-ueber', '--blatt', '--wand-weg']) wurzel.style.removeProperty(name);
          letzter = null;
        }
      });
      return uebergang;
    }

    async function geheZu(link: HTMLAnchorElement, url: URL, ziel: string) {
      const nummer = (klicks += 1);
      const alt = sichtbareSeite();
      const von = location.href;
      const sprache = istSprachwahl(link);
      const loeseLink = kennzeichne(link);
      const uhr = setTimeout(() => {
        if (nummer === klicks) zeigeFaden(alt);
      }, FADEN_MS);
      try {
        router.prefetch(ziel);
        // Für die Sprache geht erst das Menü oder die Liste zu, sonst ist ein Bild lang nur die Antwort auf den Finger zu sehen
        const feld = sprache && link.closest('dialog, .klappfeld');
        for (let bilder = 0; feld && feld.checkVisibility() && bilder < 40; bilder++) await pause(16);
        await Promise.race([new Promise(requestAnimationFrame), pause(50)]);
        const geladen = await warteAufAbrufe(url.pathname, LADEN_MS);
        // Tür mit Flügeln: Erst gehen sie auf, dann geht es hindurch
        if (link.dataset.fluegel !== undefined) {
          await Promise.race([Promise.allSettled(link.getAnimations({ subtree: true }).map((a) => a.finished)), pause(420)]);
        }
        if (nummer !== klicks || location.href !== von) return;
        clearTimeout(uhr);
        if (sprache) {
          await wechsleSprache(ziel, geladen);
        } else if (geladen) {
          await starteUebergang(link, url, ziel).updateCallbackDone;
        } else {
          router.push(ziel + url.hash);
          zeigeFaden(alt);
          await warteAufSeite(ziel, alt, 15_000);
        }
      } finally {
        clearTimeout(uhr);
        if (nummer === klicks) loeseFaden();
        loeseLink();
      }
    }

    function klick(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const weg = internesZiel(e);
      if (!weg) {
        if (verlaesstSeite(e)) {
          klicks += 1;
          loeseFaden();
        }
        return;
      }
      if (typeof document.startViewTransition !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches) {
        if (istSprachwahl(weg.link)) {
          e.preventDefault();
          void wechsleSprache(weg.ziel, false);
          return;
        }
        // Der normale Klick; nur das Kennzeichen bleibt, bis die neue Seite steht
        const loeseLink = kennzeichne(weg.link);
        void warteAufSeite(weg.ziel, sichtbareSeite()).then(loeseLink);
        return;
      }
      e.preventDefault();
      void geheZu(weg.link, weg.url, weg.ziel);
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
