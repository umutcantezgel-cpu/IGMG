import type { useRouter } from 'next/navigation';
import { warteAufAbrufe } from '@/lib/abrufe';
import { istSprachwahl, richtungZwischen, type Weg } from '@/lib/gestaltung/wege';
import { morphKlasse } from './morph';
import { nimmWort, setzeWort } from './titelwort';

type Router = ReturnType<typeof useRouter>;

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
export function beobachteZurueck(): () => void {
  if (typeof navigation === 'undefined') return () => {};
  let gewischt = false;
  const wechsel = (e: NavigationCurrentEntryChangeEvent) => {
    // Geht ein Verweis zurück (`gehe`), bewegt sich schon der Seitenwechsel
    if (e.navigationType !== 'traverse' || letzter || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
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

/**
 * Gemeinsame Elemente (O-13): Liegt der Link in einer Karte mit `data-morph-karte`, bekommen deren markierte Elemente
 * (`data-morph="feld"`, `"bild"`) jetzt den Namen, den die Detailseite fest trägt (`morphStil`, morph.ts).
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
 * Das offene Klappfeld im Kopf (`.klappblende`) rollt während des Wechsels hinter den Kopf hoch. Mit eigenem Namen ist es nicht mehr
 * Teil des Kopfbildes, das über der neuen Seite steht. `loese` nimmt den Namen weg, `zu` hält das Feld bis zum Ende geschlossen.
 */
function benenneKlappe() {
  const feld = [...document.querySelectorAll<HTMLElement>('header .klappblende')].find((el) => el.checkVisibility());
  feld?.style.setProperty('view-transition-name', 'klappe');
  return {
    feld,
    zu: () => {
      feld?.style.removeProperty('view-transition-name');
      feld?.style.setProperty('transition', 'none');
      feld?.style.setProperty('display', 'none');
    },
    loese: () => {
      for (const name of ['view-transition-name', 'transition', 'display']) feld?.style.removeProperty(name);
    },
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
 * Zwei Sprachen, eine Seite (Welle 19): Der Ort bleibt, nur die Wörter wechseln. Der Baustein kommt erst mit dem Druck auf eine
 * Sprache; ohne `bewegt` (reduzierte Bewegung, alter Browser) geschieht dasselbe sofort.
 */
export async function wechsleSprache(router: Router, ziel: string, bewegt: boolean) {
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

/**
 * Führt ein Verweis im Inhalt nach oben („Zurück zu den Veranstaltungen“) und kam man genau von dort, geht es im Verlauf zurück:
 * Die Liste steht dann wieder auf der Höhe, auf der man sie verlassen hat.
 */
function gehe(router: Router, { link, url, ziel }: Weg) {
  const hier = typeof navigation === 'undefined' ? null : navigation.currentEntry;
  const davor = hier ? navigation.entries()[hier.index - 1]?.url : undefined;
  if (davor === url.href && link.closest('main') && richtungZwischen(location.pathname, url.pathname) === 'hoeher') router.back();
  else router.push(ziel + url.hash);
}

function starteUebergang(router: Router, weg: Weg): ViewTransition {
  const { link, url, ziel } = weg;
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
  const kopf = kopfVon(alt)?.getBoundingClientRect();
  const ohneKopf = kopf !== undefined && kopf.bottom <= 0;
  if (ohneKopf) wurzel.dataset.kopf = 'kommt';
  else delete wurzel.dataset.kopf;
  const getrennt = !tor && alt instanceof HTMLElement ? alt : null;
  getrennt?.style.setProperty('view-transition-name', 'seite-alt');
  const namen = (teile: Iterable<HTMLElement>) => [...teile].map((el) => el.style.getPropertyValue('view-transition-name'));
  // Von Tor zu Tor (`data-tore`) stehen alle vier Gruppen auf beiden Seiten
  const tore = link.closest('[data-tore]')?.querySelectorAll<HTMLElement>('[style*="gruppentor"]') ?? [];
  const paare = new Set(namen([...markiert, ...tore]));
  const zurueck = [nurPaare(alt, paare)];
  const loese = benenneBegleiter();
  const klappe = benenneKlappe();
  // Nach oben deckt die Fliesenkante den Kopf zuletzt auf: Dort stünde die neue Überschrift kurz auf der alten Seite. Aus dem offenen
  // Klappfeld fliegt es nicht: Es zöge über die Wörter daneben, und dort bliebe ein Loch
  const wort = tor || blatt || markiert.length || klappe.feld || wurzel.dataset.richtung === 'hoeher' ? undefined : nimmWort(link);
  let loeseTitel: (() => void) | undefined;
  /** Oberkante der neuen Seite im Fenster, wie sie im Stil steht */
  let steht: number | undefined;
  const messe = (neu: Element | undefined) => {
    const oben = Math.round(neu?.getBoundingClientRect().top ?? altOben);
    if (oben !== steht) wurzel.style.setProperty('--seite-oben', `${(steht = oben)}px`);
    return oben;
  };
  const uebergang = document.startViewTransition(async () => {
    gehe(router, weg);
    await warteAufSeite(ziel, alt);
    // Beginn der neuen Seite im Fenster und was von der alten darüber hinausragt (B-26)
    const neu = sichtbareSeite();
    const neuOben = messe(neu);
    const stil = wurzel.style;
    loese(neuOben);
    klappe.zu();
    // Die Startseite hat keine Zeile unter dem Kopf: Dann weicht die alte mit ihrer Seite, sonst steht gleich die neue da
    const zeile = vorherige(neu, '.kopfzeile');
    if (zeile) wurzel.dataset.weg = 'bleibt';
    else delete wurzel.dataset.weg;
    // Führt der Weg mitten in eine Seite, liegt auch ihr Kopf über dem Fenster: Dann geht der alte nach oben hinaus
    if ((kopfVon(neu)?.getBoundingClientRect().bottom ?? 1) <= 0) {
      delete wurzel.dataset.weg;
      if (ohneKopf) delete wurzel.dataset.kopf;
      else {
        wurzel.dataset.kopf = 'geht';
        stil.setProperty('--kopf-alt', `${Math.round(kopf?.top ?? 0)}px`);
      }
    }
    if (neu !== alt) zurueck.push(nurPaare(neu, paare));
    wort?.loese();
    if (wort && neu !== alt) loeseTitel = setzeWort(neu, wort.text);
    // Kommt der Kopf erst herein, bleibt die alte Seite bis zum oberen Rand stehen: Er schiebt sich deckend darüber
    const ueber = wurzel.dataset.kopf === 'kommt' ? 0 : Math.max(zeile ? 0 : -altOben, Math.round(neuOben - altOben));
    stil.setProperty('--seite-ueber', `${ueber}px`);
    // Von Thema zu Thema wandert die Wand, und Nischen kommen auf ihrer Höhe an den Rand; sonst gehört sie zur Seite (wissen.css)
    const neuWand = wandOben(neu);
    if (altWand !== undefined && neuWand !== undefined) stil.setProperty('--wand-weg', `${Math.round(altWand - neuWand)}px`);
    else wurzel.dataset.wand = 'fest';
    if (tor) setzeTor(stil, tor, link.dataset.tor);
  });
  letzter = uebergang;
  // Rückt die neue Seite noch nach (Sprung zum Vers, späte Schrift), geht das Fenster mit
  uebergang.ready.then(
    () => {
      const neu = sichtbareSeite();
      const folge = () => {
        if (letzter !== uebergang) return;
        messe(neu);
        requestAnimationFrame(folge);
      };
      folge();
    },
    () => undefined,
  );
  // Nach dem Übergang die Namen wieder lösen (Rückweg ohne doppelte Namen)
  void uebergang.finished.finally(() => {
    loese();
    klappe.loese();
    // Vor `nurPaare`: Trägt die Überschrift schon einen festen Namen, bekommt sie ihn danach zurück
    wort?.loese();
    loeseTitel?.();
    for (const el of markiert) {
      el.style.removeProperty('view-transition-name');
      el.style.removeProperty('view-transition-class');
    }
    for (const loeseNamen of zurueck) loeseNamen();
    getrennt?.style.setProperty('view-transition-name', 'seite');
    if (letzter === uebergang) {
      for (const name of ['uebergang', 'richtung', 'kopf', 'wand', 'weg']) delete wurzel.dataset[name];
      for (const name of ['--seite-oben', '--seite-ueber', '--kopf-alt', '--blatt', '--wand-weg']) wurzel.style.removeProperty(name);
      letzter = null;
    }
  });
  return uebergang;
}

/** Ein Klick auf einen Verweis im Haus: laden, dann mit Bewegung hinüber */
export async function geheZu(router: Router, weg: Weg) {
  const { link, url, ziel } = weg;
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
      await wechsleSprache(router, ziel, geladen);
    } else if (geladen) {
      await starteUebergang(router, weg).updateCallbackDone;
    } else {
      gehe(router, weg);
      zeigeFaden(alt);
      await warteAufSeite(ziel, alt, 15_000);
    }
  } finally {
    clearTimeout(uhr);
    if (nummer === klicks) loeseFaden();
    loeseLink();
  }
}

/** Dasselbe ohne Bewegung (reduzierte Bewegung, alter Browser): Der Browser geht selbst, nur das Kennzeichen bleibt, bis die neue Seite steht. */
export function begleite({ link, ziel }: Weg) {
  void warteAufSeite(ziel, sichtbareSeite()).then(kennzeichne(link));
}

/** Jemand geht auf eine Seite, die der Browser selbst öffnet: Ein noch wartender Wechsel gilt nicht mehr. */
export function ueberholt() {
  klicks += 1;
  loeseFaden();
}
