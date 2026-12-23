/**
 * Zwei Sprachen, eine Seite (Welle 19, A1): Beim Wechsel der Sprache bleibt der Ort. Bilder und Flächen stehen, Überschriften rollen
 * in ihrem Fenster in die neue Sprache, Fließtext blendet über (`gestaltung/sprachwechsel.css`). `SeitenUebergang` lädt diesen
 * Baustein erst, wenn jemand auf eine Sprache drückt: Er zählt nicht zum JavaScript der Seite.
 */

/** Steht das Element im Fenster (`unten`: Anteil der Fensterhöhe)? Was nur für Hilfstechnik da ist, zählt nicht. */
function imBild(el: Element, unten = 1): boolean {
  const r = el.getBoundingClientRect();
  return r.width > 8 && r.height > 8 && r.bottom > 0 && r.top < innerHeight * unten;
}

/** Haftet das Element beim Rollen (es selbst oder ein Rahmen darum)? Dann verrät seine Lage nicht, wo man steht. */
function haftet(el: Element | null): boolean {
  return el !== null && (getComputedStyle(el).position === 'sticky' || haftet(el.parentElement));
}

/**
 * Wo man liest: die oberste Überschrift im Bild, dahinter alles, wodurch die obere Fensterkante läuft, von innen nach außen (Absatz,
 * Eintrag, Abschnitt). Eine Stelle ohne `id` gilt nur, wenn beide Sprachen gleich viele davon haben.
 */
function merkeOrt(seite: Element) {
  const alle = [...seite.querySelectorAll('h1, h2, h3, p, li, article, section, [id]')];
  const titel = alle.find((el) => /^H/.test(el.tagName) && el.getBoundingClientRect().top >= 0 && imBild(el, 0.7) && !haftet(el));
  const drumherum = alle.filter((el) => el.getBoundingClientRect().top < 0 && imBild(el) && !haftet(el)).reverse();
  return [...(titel ? [titel] : []), ...drumherum].map((el) => {
    const gleiche = [...seite.querySelectorAll(el.localName)];
    return { id: el.id, art: el.localName, nummer: gleiche.indexOf(el), zahl: gleiche.length, lage: el.getBoundingClientRect() };
  });
}

/** Rollt ohne Sprung an die gemerkte Stelle: Überschrift auf dieselbe Höhe, Abschnitt auf denselben Anteil. Sonst beginnt die Seite oben. */
function kehreZurueck(seite: Element, ort: ReturnType<typeof merkeOrt>) {
  for (const { id, art, nummer, zahl, lage } of ort) {
    const gleiche = seite.querySelectorAll(art);
    const el = id ? seite.querySelector(`#${CSS.escape(id)}`) : gleiche.length === zahl ? gleiche[nummer] : null;
    const neu = el?.getBoundingClientRect();
    if (!neu?.height) continue;
    scrollBy({ top: neu.top - (lage.top < 0 ? (lage.top * neu.height) / lage.height : lage.top), behavior: 'instant' });
    return;
  }
  scrollTo({ top: 0, behavior: 'instant' });
}

/** Überschriften im Bild (höchstens zwölf) bekommen eigene Namen: Sie rollen in ihrem Fenster. Liefert den Rückweg. */
function benenneWorte(seite: Element, name: string): () => void {
  const worte = [...seite.querySelectorAll<HTMLElement>('h1, h2, h3')]
    .filter((el) => imBild(el))
    .slice(0, 12)
    .map((el) => ({ el, vorher: el.style.cssText }));
  worte.forEach(({ el }, i) => {
    el.style.setProperty('view-transition-name', `${name}-${i}`);
    el.style.setProperty('view-transition-class', 'wort');
  });
  return () => {
    for (const { el, vorher } of worte) el.style.cssText = vorher;
  };
}

/** Der Fokus liegt danach wieder auf der Sprachwahl, am Telefon auf dem Knopf, der zu ihr führt (sichtbar im Bild, sonst im Kopf). */
function fokussiereSprachwahl() {
  const knoepfe = [...document.querySelectorAll<HTMLElement>('[aria-controls="sprachwahl-liste"], #menue-knopf, .daumenleiste button')];
  const da = knoepfe.filter((el) => el.checkVisibility({ visibilityProperty: true }));
  (da.find((el) => imBild(el)) ?? da[0])?.focus({ preventScroll: true });
}

type Wechsel = {
  /** Geht zur Seite in der neuen Sprache, ohne zu rollen */
  gehe: () => void;
  /** `false`: reduzierte Bewegung, Browser ohne Übergänge oder langsames Netz – dasselbe ohne Bild dazwischen */
  bewegt: boolean;
  seite: () => Element | undefined;
  /** Wartet, bis die neue Seite statt der alten dasteht, höchstens so viele Millisekunden; `false`: Sie kam nicht */
  warte: (alt: Element, hoechstens?: number) => Promise<boolean>;
  /** Nimmt feste Übergangsnamen weg (Bilder und Tore gehören hier zu ihrer Seite), liefert den Rückweg */
  ohnePaare: (seite: Element) => () => void;
  /** Meldet den Übergang an; die Antwort sagt, ob er noch der jüngste ist */
  beginnt: (uebergang: ViewTransition) => () => boolean;
};

export async function tauscheSprache({ gehe, bewegt, seite, warte, ohnePaare, beginnt }: Wechsel): Promise<void> {
  const wurzel = document.documentElement;
  const alt = seite();
  if (!alt) return gehe();
  const ort = merkeOrt(alt);
  const rollstand = scrollY;
  /** Stellt die neue Seite dorthin, wo die alte stand; `undefined`, solange sie noch nicht da ist */
  const stelleHin = () => {
    const neu = seite();
    if (!neu || neu === alt) return;
    if (rollstand > 8) {
      // Lange Listen (Koran) kennen ihre Höhe erst, wenn der Browser sie zeichnet: in den ersten Bildern noch einmal genau hinstellen
      let bilder = 5;
      const stelle = () => {
        kehreZurueck(neu, ort);
        if ((bilder -= 1)) requestAnimationFrame(stelle);
      };
      stelle();
    }
    // Die Seite war schon da: Ihre einmaligen Auftritte sind vorbei
    for (const a of document.getAnimations()) if (Number.isFinite(a.effect?.getComputedTiming().endTime)) a.finish();
    fokussiereSprachwahl();
    return neu;
  };
  /** Ohne Übergang, auch wenn die neue Seite nicht rechtzeitig kam. Wer inzwischen woanders ist, behält dort Rollstand und Fokus. */
  const sofort = async () => {
    if (await warte(alt, 15_000)) stelleHin();
  };
  if (!bewegt) {
    gehe();
    return sofort();
  }
  const altOben = alt.getBoundingClientRect().top;
  // Nie liegen zwei Korantexte durchscheinend übereinander: Dort wechselt der Text auf einmal, nur die Überschriften rollen
  const korantext = [...alt.querySelectorAll('.font-quran')].some((el) => imBild(el));
  wurzel.dataset.uebergang = 'sprache';
  const zurueck = [ohnePaare(alt), benenneWorte(alt, 'wort-alt')];
  let neu: Element | undefined;
  const uebergang = document.startViewTransition(async () => {
    gehe();
    neu = (await warte(alt)) ? stelleHin() : undefined;
    if (!neu) return uebergang.skipTransition();
    zurueck.push(ohnePaare(neu), benenneWorte(neu, 'wort-neu'));
    // Mit der Sprache baut React das <html> neu auf: Das Kennzeichen steht danach nicht mehr da
    wurzel.dataset.uebergang = 'sprache';
    wurzel.style.setProperty('--sprachweg', `${Math.round(altOben - neu.getBoundingClientRect().top)}px`);
    if (korantext) wurzel.style.setProperty('--sprachblende', '0s');
  });
  // Übersprungen heißt nicht misslungen: Der Browser meldet es trotzdem als Fehler
  uebergang.ready.catch(() => undefined);
  const juengster = beginnt(uebergang);
  void uebergang.finished.finally(() => {
    for (const weg of zurueck.reverse()) weg();
    if (!juengster()) return;
    delete wurzel.dataset.uebergang;
    for (const name of ['--sprachweg', '--sprachblende']) wurzel.style.removeProperty(name);
  });
  await uebergang.updateCallbackDone;
  if (!neu) await sofort();
}
