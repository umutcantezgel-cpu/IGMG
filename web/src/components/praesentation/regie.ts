/**
 * Regie der Selbstpräsentation (ADR 0053): spielt den Ablauf Schritt für Schritt im Rahmen ab – Seite laden, Links
 * folgen, scrollen, hervorheben, sprechen. Ohne React: Die Komponente `Praesentation` reicht Rahmen, Tonelement und
 * Rückmeldungen herein. Jeder Neustart (weiter, zurück, beenden) bricht den laufenden Schritt ab (AbortSignal).
 */
import { KONZEPTHINWEIS_GESEHEN } from '@/components/website/konzepthinweis-merker';
import type { AblaufSchritt, Ansicht, Markierung } from '@/lib/praesentation/drehbuch';
import { gleicherPfad, scrollZiel } from './geometrie';

export type RegieRueckmeldung = {
  schritt(index: number): void;
  laedt(an: boolean): void;
  ansicht(ansicht: Ansicht): void;
  markiere(element: Element | null): void;
  zeiger(element: Element | null, klick: boolean): void;
  ende(): void;
  /** Höhe in Pixeln, die unten im Rahmen von der Untertitel-Leiste verdeckt ist. */
  verdeckt(): number;
};

const LADEN_HOECHSTENS_MS = 25_000;
const PAUSE_NACH_SATZ_MS = 450;

class Abgebrochen extends Error {}

function warte(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((fertig, fehler) => {
    if (signal.aborted) return fehler(new Abgebrochen());
    const uhr = setTimeout(fertig, ms);
    signal.addEventListener('abort', () => (clearTimeout(uhr), fehler(new Abgebrochen())), { once: true });
  });
}

function bewegungReduziert(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Element, das hervorgehoben wird: der umgebende Abschnitt (Standard) oder das Element selbst. */
export function markierungsElement(element: Element, art: Markierung): Element {
  if (art !== 'abschnitt') return element;
  return element.closest('section, [role="region"], form') ?? element;
}

/**
 * Ab welchem Schritt still vorgespult wird, wenn die Präsentation bei `index` einsteigt (Zurück, Weiter): Ein Schritt
 * ohne eigene Seite steht auf der Seite seines Vorgängers – samt der Links, denen dieser gefolgt ist. Gespult wird ab dem
 * letzten Schritt mit Seite; liegt in derselben Szene davor eine Anmeldung, ab dieser.
 */
export function startpunkt(
  schritte: readonly Pick<AblaufSchritt, 'seite' | 'anmelden' | 'kapitel'>[],
  index: number,
): number {
  let start = index;
  while (start > 0 && !schritte[start].seite) start -= 1;
  for (let j = index; j >= 0 && schritte[j].kapitel === schritte[index].kapitel; j--) {
    if (schritte[j].anmelden) return Math.min(start, j);
  }
  return start;
}

export class Regie {
  private lauf: AbortController | null = null;
  private pausiert = false;
  private tonAktiv = false;
  private weiterNachPause: (() => void)[] = [];
  private ansichtJetzt: Ansicht = 'voll';

  constructor(
    private readonly rahmen: HTMLIFrameElement,
    private readonly ton: HTMLAudioElement,
    private readonly schritte: readonly AblaufSchritt[],
    private readonly rueck: RegieRueckmeldung,
  ) {
    // Der Konzept-Hinweis der Testversion (Dialog beim ersten Besuch) soll die Präsentation nicht unterbrechen
    try {
      localStorage.setItem(KONZEPTHINWEIS_GESEHEN, '1');
    } catch {
      // ohne Speicher schließt `hinweisSchliessen` den Dialog nach dem Laden
    }
  }

  /** Spielt ab `index` bis zum Ende. Ein laufender Ablauf wird vorher abgebrochen. */
  starte(index: number): void {
    this.lauf?.abort();
    this.ton.pause();
    const lauf = new AbortController();
    this.lauf = lauf;
    this.setzePause(false);
    const ziel = Math.max(0, Math.min(index, this.schritte.length - 1));
    void this.spiele(startpunkt(this.schritte, ziel), ziel, lauf.signal);
  }

  stopp(): void {
    this.lauf?.abort();
    this.lauf = null;
    this.ton.pause();
    this.rueck.markiere(null);
    this.rueck.zeiger(null, false);
    this.rueck.laedt(false);
  }

  pause(): void {
    this.setzePause(true);
    this.ton.pause();
  }

  fortsetzen(): void {
    this.setzePause(false);
    if (this.tonAktiv) void this.ton.play().catch(() => undefined);
  }

  private setzePause(an: boolean): void {
    this.pausiert = an;
    if (!an) {
      const warten = this.weiterNachPause;
      this.weiterNachPause = [];
      for (const w of warten) w();
    }
  }

  private wennPausiert(signal: AbortSignal): Promise<void> {
    if (!this.pausiert) return Promise.resolve();
    return new Promise((fertig, fehler) => {
      this.weiterNachPause.push(fertig);
      signal.addEventListener('abort', () => fehler(new Abgebrochen()), { once: true });
    });
  }

  private async spiele(von: number, ziel: number, signal: AbortSignal): Promise<void> {
    try {
      this.rueck.schritt(ziel);
      this.rueck.markiere(null);
      this.rueck.zeiger(null, false);
      for (let i = von; i < ziel; i++) await this.navigiere(this.schritte[i], signal);
      for (let i = ziel; i < this.schritte.length; i++) await this.schritt(i, signal);
      if (!signal.aborted) {
        this.rueck.markiere(null);
        this.rueck.ende();
      }
    } catch (fehler) {
      if (!(fehler instanceof Abgebrochen)) throw fehler;
    }
  }

  /** Nur die Wege eines Schritts (Anmeldung, Seite, Links) – ohne Zeigen und Sprechen; zum Vorspulen. */
  private async navigiere(s: AblaufSchritt, signal: AbortSignal): Promise<void> {
    if (s.anmelden) await this.lade(`/api/vorfuehrung/anmelden?als=${s.anmelden}`, signal);
    if (s.seite && !gleicherPfad(this.pfad(), s.seite)) await this.lade(s.seite, signal);
    for (const selektor of s.oeffne) {
      const link = await this.finde(selektor, 6000, signal);
      if (!link) continue;
      const adresse = this.adresse(link);
      if (adresse) await this.lade(adresse, signal);
      else await this.drueckeKnopf(link, signal);
    }
  }

  /** Ein Knopf ohne Adresse (z. B. ein Reiter) wird an Ort und Stelle gedrückt; die Seite bleibt. */
  private async drueckeKnopf(knopf: Element, signal: AbortSignal): Promise<void> {
    (knopf as HTMLElement).click?.();
    await warte(bewegungReduziert() ? 100 : 600, signal);
  }

  private async schritt(index: number, signal: AbortSignal): Promise<void> {
    const s = this.schritte[index];
    this.rueck.schritt(index);
    this.rueck.markiere(null);
    this.rueck.zeiger(null, false);

    if (s.ansicht !== this.ansichtJetzt) {
      this.ansichtJetzt = s.ansicht;
      this.rueck.ansicht(s.ansicht);
      await warte(bewegungReduziert() ? 50 : 700, signal);
    }

    if (s.anmelden) await this.lade(`/api/vorfuehrung/anmelden?als=${s.anmelden}`, signal);
    if (s.seite && !gleicherPfad(this.pfad(), s.seite)) await this.lade(s.seite, signal);

    // Links und Knöpfe: Der Zeiger fährt hin und klickt sichtbar; ein Link lädt dann seine Adresse in den Rahmen
    for (const selektor of s.oeffne) {
      const link = await this.finde(selektor, 6000, signal);
      if (!link) continue;
      const adresse = this.adresse(link);
      await this.scrolleZu(link, signal);
      await warte(300, signal);
      this.rueck.zeiger(link, false);
      await warte(bewegungReduziert() ? 100 : 950, signal);
      this.rueck.zeiger(link, true);
      await warte(450, signal);
      if (adresse) await this.lade(adresse, signal);
      else await this.drueckeKnopf(link, signal);
      this.rueck.zeiger(null, false);
    }

    if (s.ziel) {
      const element = await this.finde(s.ziel, 4000, signal);
      if (element) {
        const kasten = markierungsElement(element, s.markiere);
        await this.scrolleZu(kasten, signal);
        if (s.markiere !== 'keine') this.rueck.markiere(kasten);
      }
    } else if (s.seite) {
      this.rahmen.contentWindow?.scrollTo({ top: 0 });
    }

    await this.wennPausiert(signal);
    await this.sprich(s, signal);
    await warte(PAUSE_NACH_SATZ_MS, signal);
    await this.wennPausiert(signal);
  }

  private pfad(): string {
    try {
      const ort = this.rahmen.contentWindow?.location;
      return ort && ort.href !== 'about:blank' ? `${ort.pathname}${ort.search}` : '';
    } catch {
      return '';
    }
  }

  private dokument(): Document | null {
    try {
      return this.rahmen.contentDocument;
    } catch {
      return null;
    }
  }

  /** Ziel eines Links im Rahmen als volle Adresse (nur gleiche Herkunft), sonst `null`. */
  private adresse(link: Element): string | null {
    const href = link.getAttribute('href');
    const dok = this.dokument();
    if (!href || !dok) return null;
    const url = new URL(href, dok.baseURI);
    return url.origin === location.origin ? url.href : null;
  }

  /** Lädt eine Adresse im Rahmen und wartet auf das Ende (höchstens 25 s – dann geht es trotzdem weiter). */
  private lade(adresse: string, signal: AbortSignal): Promise<void> {
    this.rueck.laedt(true);
    return new Promise<void>((fertig, fehler) => {
      const aufraeumen = () => {
        clearTimeout(uhr);
        this.rahmen.removeEventListener('load', geladen);
        this.rueck.laedt(false);
      };
      const geladen = () => {
        aufraeumen();
        this.hinweisSchliessen();
        fertig();
      };
      const uhr = setTimeout(geladen, LADEN_HOECHSTENS_MS);
      signal.addEventListener('abort', () => (aufraeumen(), fehler(new Abgebrochen())), { once: true });
      this.rahmen.addEventListener('load', geladen);
      this.rahmen.src = adresse;
    }).then(() => warte(bewegungReduziert() ? 100 : 600, signal));
  }

  private hinweisSchliessen(): void {
    const dialog = this.dokument()?.querySelector<HTMLDialogElement>('dialog#konzepthinweis');
    if (dialog?.open) dialog.close();
  }

  /** Erster Treffer eines Selektors im Rahmen; wartet, bis die Seite ihn zeigt (z. B. nach dem Nachladen). */
  private async finde(selektor: string, hoechstensMs: number, signal: AbortSignal): Promise<Element | null> {
    const ende = Date.now() + hoechstensMs;
    while (Date.now() < ende) {
      try {
        const treffer = this.dokument()?.querySelector(selektor);
        if (treffer) return treffer;
      } catch {
        return null; // ungültiger Selektor: Schritt ohne Hervorhebung
      }
      await warte(150, signal);
    }
    return null;
  }

  private async scrolleZu(element: Element, signal: AbortSignal): Promise<void> {
    const fenster = this.rahmen.contentWindow;
    const dok = this.dokument();
    if (!fenster || !dok) return;
    let oben = 0;
    if (!element.closest('header')) {
      const kasten = element.getBoundingClientRect();
      oben = scrollZiel({
        elementOben: kasten.top + fenster.scrollY,
        elementHoehe: kasten.height,
        fensterHoehe: fenster.innerHeight,
        seitenHoehe: dok.documentElement.scrollHeight,
        kopf: this.kopfHoehe(dok),
        unten: this.ansichtJetzt === 'voll' ? this.rueck.verdeckt() : 0,
        aktuell: fenster.scrollY,
      });
    }
    if (Math.abs(fenster.scrollY - oben) < 4) return;
    const sanft = !bewegungReduziert();
    fenster.scrollTo({ top: oben, behavior: sanft ? 'smooth' : 'auto' });
    await warte(sanft ? 750 : 50, signal);
  }

  /** Höhe eines festen Seitenkopfs (sticky oder fixed) im Rahmen, sonst 0. */
  private kopfHoehe(dok: Document): number {
    const kopf = dok.querySelector('header');
    if (!kopf) return 0;
    const stil = dok.defaultView?.getComputedStyle(kopf);
    return stil && (stil.position === 'sticky' || stil.position === 'fixed') ? kopf.getBoundingClientRect().height : 0;
  }

  /** Spricht den Satz; ohne Ton (Datei fehlt, Wiedergabe verweigert) laufen die Untertitel für die geschätzte Dauer. */
  private async sprich(s: AblaufSchritt, signal: AbortSignal): Promise<void> {
    if (s.ton && (await this.spieleTon(s.ton.datei, signal))) return;
    let rest = s.dauer * 1000;
    while (rest > 0) {
      await this.wennPausiert(signal);
      const stueck = Math.min(rest, 200);
      await warte(stueck, signal);
      rest -= stueck;
    }
  }

  private spieleTon(datei: string, signal: AbortSignal): Promise<boolean> {
    return new Promise<boolean>((fertig, fehler) => {
      const ton = this.ton;
      const aufraeumen = () => {
        this.tonAktiv = false;
        ton.removeEventListener('ended', zuEnde);
        ton.removeEventListener('error', kaputt);
      };
      const zuEnde = () => (aufraeumen(), fertig(true));
      const kaputt = () => (aufraeumen(), fertig(false));
      signal.addEventListener('abort', () => (aufraeumen(), ton.pause(), fehler(new Abgebrochen())), { once: true });
      ton.addEventListener('ended', zuEnde);
      ton.addEventListener('error', kaputt);
      this.tonAktiv = true;
      ton.src = datei;
      if (this.pausiert) return;
      ton.play().catch(() => kaputt());
    });
  }
}
