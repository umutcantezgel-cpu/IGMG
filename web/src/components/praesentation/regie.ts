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
  /** Der Satz läuft ohne Ton (keine Datei, Ladefehler oder vom Browser verweigert) – oder wieder mit Ton. */
  stumm?(an: boolean): void;
};

const LADEN_HOECHSTENS_MS = 25_000;
const PAUSE_NACH_SATZ_MS = 450;

class Abgebrochen extends Error {}

function warte(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((fertig, fehler) => {
    if (signal.aborted) return fehler(new Abgebrochen());
    const abbruch = () => {
      clearTimeout(uhr);
      fehler(new Abgebrochen());
    };
    // Nach normalem Ende abmelden, sonst sammeln sich die Abbruch-Zuhörer je Lauf am Signal
    const uhr = setTimeout(() => {
      signal.removeEventListener('abort', abbruch);
      fertig();
    }, ms);
    signal.addEventListener('abort', abbruch, { once: true });
  });
}

/** `play()` wurde nur unterbrochen (durch `pause()` oder eine neue Quelle), nicht verweigert. */
function wiedergabeUnterbrochen(fehler: unknown): boolean {
  return typeof fehler === 'object' && fehler !== null && (fehler as { name?: unknown }).name === 'AbortError';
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
export function startpunkt(schritte: readonly Pick<AblaufSchritt, 'seite' | 'anmelden' | 'kapitel'>[], index: number): number {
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
  /** Spielt den Satz des laufenden Schritts weiter (`fortsetzen`); gehört dem Lauf, der ihn spricht, sonst `null`. */
  private tonWeiter: (() => void) | null = null;
  private weiterNachPause: (() => void)[] = [];
  private ansichtJetzt: Ansicht = 'voll';
  /** Schritt, den der laufende Ablauf gerade zeigt; `fortsetzen` beginnt ihn bei Bedarf neu. */
  private aktuell: number | null = null;
  /**
   * Ein Seitenwechsel im Rahmen ist angefordert, aber noch nicht geladen (bleibt nach einem Abbruch gesetzt). Startwert
   * `true`: Eine neue Regie kennt den Rahmen nicht (z. B. „Noch einmal“ nach einem Abbruch mitten im Laden) und lädt
   * ihre erste Seite deshalb immer frisch.
   */
  private ladeOffen = true;
  /** Pfad (mit Suchteil) des zuletzt angeforderten Seitenwechsels. */
  private ladeZiel: string | null = null;
  /** Seite des Rahmens beim Anhalten (oder die, die die Regie danach selbst fertig geladen hat). */
  private seiteBeiPause: string | null = null;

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
    this.seiteBeiPause = null;
    this.setzePause(false);
    const ziel = Math.max(0, Math.min(index, this.schritte.length - 1));
    this.aktuell = ziel;
    void this.spiele(startpunkt(this.schritte, ziel), ziel, lauf.signal);
  }

  stopp(): void {
    this.lauf?.abort();
    this.lauf = null;
    this.aktuell = null;
    this.seiteBeiPause = null;
    this.ton.pause();
    this.rueck.markiere(null);
    this.rueck.zeiger(null, false);
    this.rueck.laedt(false);
  }

  pause(): void {
    this.seiteBeiPause = this.pfad();
    this.setzePause(true);
    this.ton.pause();
  }

  /**
   * Geht dort weiter, wo angehalten wurde. Hat jemand angehalten selbst eine andere Seite im Rahmen geöffnet (Link
   * der Website, clientseitig ohne `load`), beginnt der Schritt neu: auf seiner Seite (über `startpunkt`), der Satz
   * von vorn.
   */
  fortsetzen(): void {
    const seite = this.seiteBeiPause;
    this.seiteBeiPause = null;
    const jetzt = this.pfad();
    // Die eigene, noch offene Navigation (angehalten zwischen Übernahme und `load`) ist kein fremder Seitenwechsel
    const eigene = this.ladeOffen && this.ladeZiel !== null && gleicherPfad(jetzt, this.ladeZiel);
    if (this.lauf && this.aktuell !== null && seite !== null && !eigene && !gleicherPfad(jetzt, seite)) {
      this.starte(this.aktuell);
      return;
    }
    this.setzePause(false);
    this.tonWeiter?.();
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
    if (signal.aborted) return Promise.reject(new Abgebrochen());
    if (!this.pausiert) return Promise.resolve();
    return new Promise((fertig, fehler) => {
      const weiter = () => {
        signal.removeEventListener('abort', abbruch);
        fertig();
      };
      const abbruch = () => {
        this.weiterNachPause = this.weiterNachPause.filter((w) => w !== weiter);
        fehler(new Abgebrochen());
      };
      this.weiterNachPause.push(weiter);
      signal.addEventListener('abort', abbruch, { once: true });
    });
  }

  private async spiele(von: number, ziel: number, signal: AbortSignal): Promise<void> {
    try {
      this.rueck.schritt(ziel);
      this.rueck.markiere(null);
      this.rueck.zeiger(null, false);
      for (let i = von; i < ziel; i++) {
        const s = this.schritte[i];
        await this.abgesichert(s, () => this.navigiere(s, signal));
      }
      for (let i = ziel; i < this.schritte.length; i++) {
        await this.abgesichert(this.schritte[i], () => this.schritt(i, signal));
      }
      if (!signal.aborted) {
        this.aktuell = null;
        this.rueck.markiere(null);
        this.rueck.ende();
      }
    } catch (fehler) {
      if (!(fehler instanceof Abgebrochen)) throw fehler;
    }
  }

  /**
   * Ein unerwarteter Fehler (etwa ein SecurityError, wenn der Rahmen eine Fehlerseite fremder Herkunft zeigt) beendet
   * nur diesen Schritt; die Präsentation geht mit dem nächsten weiter, statt stumm stehen zu bleiben.
   */
  private async abgesichert(s: AblaufSchritt, arbeit: () => Promise<void>): Promise<void> {
    try {
      await arbeit();
    } catch (fehler) {
      if (fehler instanceof Abgebrochen) throw fehler;
      console.error(`Präsentation: Schritt „${s.id}“ übersprungen`, fehler);
      this.rueck.laedt(false);
      this.rueck.zeiger(null, false);
    }
  }

  /**
   * Muss die Seite eines Schritts geladen werden? Auch dann, wenn ein früherer Seitenwechsel noch offen ist (z. B. nach
   * einem Sprung während des Ladens): `pfad()` zeigt bis zu dessen Ende noch die alte Seite.
   */
  private mussLaden(seite: string): boolean {
    return this.ladeOffen || !gleicherPfad(this.pfad(), seite);
  }

  /** Nur die Wege eines Schritts (Anmeldung, Seite, Links) – ohne Zeigen und Sprechen; zum Vorspulen. */
  private async navigiere(s: AblaufSchritt, signal: AbortSignal): Promise<void> {
    if (s.anmelden) await this.lade(`/api/vorfuehrung/anmelden?als=${s.anmelden}`, signal);
    if (s.seite && this.mussLaden(s.seite)) await this.lade(s.seite, signal);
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
    await this.wennPausiert(signal);
    (knopf as HTMLElement).click?.();
    await warte(bewegungReduziert() ? 100 : 600, signal);
  }

  private async schritt(index: number, signal: AbortSignal): Promise<void> {
    if (signal.aborted) throw new Abgebrochen();
    const s = this.schritte[index];
    this.aktuell = index;
    this.rueck.schritt(index);
    this.rueck.markiere(null);
    this.rueck.zeiger(null, false);

    // Angehalten wirkt vor jeder sichtbaren Aktion (Ansicht, Laden, Zeiger, Klick, Scrollen, Hervorheben), nicht erst
    // vor dem Satz; `lade`, `drueckeKnopf` und `scrolleZu` warten selbst
    await this.wennPausiert(signal);
    if (s.ansicht !== this.ansichtJetzt) {
      this.ansichtJetzt = s.ansicht;
      this.rueck.ansicht(s.ansicht);
      await warte(bewegungReduziert() ? 50 : 700, signal);
    }

    if (s.anmelden) await this.lade(`/api/vorfuehrung/anmelden?als=${s.anmelden}`, signal);
    if (s.seite && this.mussLaden(s.seite)) await this.lade(s.seite, signal);

    // Links und Knöpfe: Der Zeiger fährt hin und klickt sichtbar; ein Link lädt dann seine Adresse in den Rahmen
    for (const selektor of s.oeffne) {
      const link = await this.finde(selektor, 6000, signal);
      if (!link) continue;
      const adresse = this.adresse(link);
      await this.scrolleZu(link, signal);
      await warte(300, signal);
      await this.wennPausiert(signal);
      this.rueck.zeiger(link, false);
      await warte(bewegungReduziert() ? 100 : 950, signal);
      await this.wennPausiert(signal);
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
        await this.wennPausiert(signal);
        if (s.markiere !== 'keine') this.rueck.markiere(kasten);
      }
    } else if (s.seite) {
      await this.wennPausiert(signal);
      // Über das Dokument statt `contentWindow`: Bei fremder Herkunft (Fehlerseite) ist es `null`, statt zu werfen
      this.dokument()?.defaultView?.scrollTo({ top: 0 });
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
    try {
      const url = new URL(href, dok.baseURI);
      return url.origin === location.origin ? url.href : null;
    } catch {
      return null; // ungültige Adresse
    }
  }

  /**
   * Lädt eine Adresse im Rahmen und wartet auf das Ende (höchstens 25 s – dann geht es trotzdem weiter). Ein Abbruch
   * beendet auch den Seitenwechsel selbst; `ladeOffen` bleibt dann gesetzt, damit der nächste Lauf seine Seite sicher
   * neu lädt, selbst wenn der alte Wechsel doch noch ankommt.
   */
  private async lade(adresse: string, signal: AbortSignal): Promise<void> {
    await this.wennPausiert(signal);
    this.rueck.laedt(true);
    await new Promise<void>((fertig, fehler) => {
      const aufraeumen = () => {
        clearTimeout(uhr);
        this.rahmen.removeEventListener('load', geladen);
        signal.removeEventListener('abort', abbruch);
        this.rueck.laedt(false);
      };
      const weiter = () => {
        aufraeumen();
        // Angehalten: Die Seite, die die Regie selbst fertig geladen hat, gilt als Seite der Pause (`fortsetzen`)
        if (this.pausiert) this.seiteBeiPause = this.pfad();
        this.hinweisSchliessen();
        fertig();
      };
      const geladen = () => {
        this.ladeOffen = false;
        weiter();
      };
      const abbruch = () => {
        aufraeumen();
        try {
          this.rahmen.contentWindow?.stop();
        } catch {
          // fremde Herkunft: Der nächste Lauf lädt ohnehin neu (`ladeOffen`)
        }
        fehler(new Abgebrochen());
      };
      const uhr = setTimeout(weiter, LADEN_HOECHSTENS_MS);
      signal.addEventListener('abort', abbruch, { once: true });
      this.rahmen.addEventListener('load', geladen);
      this.ladeOffen = true;
      try {
        const ziel = new URL(adresse, this.rahmen.ownerDocument.baseURI);
        this.ladeZiel = ziel.pathname + ziel.search;
      } catch {
        this.ladeZiel = null;
      }
      this.rahmen.src = adresse;
    });
    await warte(bewegungReduziert() ? 100 : 600, signal);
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
    await this.wennPausiert(signal);
    // Fenster über das Dokument: Bei fremder Herkunft ist `dokument()` null, statt dass ein Zugriff wirft
    const dok = this.dokument();
    const fenster = dok?.defaultView;
    if (!dok || !fenster) return;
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
    if (s.ton) {
      this.rueck.stumm?.(false);
      if (await this.spieleTon(s.ton.datei, signal)) return;
    }
    // Ohne Ton (keine Datei, Ladefehler, Wiedergabe verweigert): Untertitel mit geschätzter Dauer, Screenreader liest
    this.rueck.stumm?.(true);
    let rest = s.dauer * 1000;
    while (rest > 0) {
      await this.wennPausiert(signal);
      const stueck = Math.min(rest, 200);
      await warte(stueck, signal);
      rest -= stueck;
    }
  }

  /**
   * Spielt eine Tondatei bis zum Ende (`true`) oder bis sie sich nicht abspielen lässt (`false`, stummer Ersatz). Aller
   * Zustand gehört diesem Aufruf: Ein abgebrochener Lauf, dessen `play()` erst später abgewiesen wird, ändert nichts.
   */
  private spieleTon(datei: string, signal: AbortSignal): Promise<boolean> {
    return new Promise<boolean>((fertig, fehler) => {
      if (signal.aborted) return fehler(new Abgebrochen());
      const ton = this.ton;
      let offen = true;
      let versuch = 0;
      const abspielen = () => {
        const nr = ++versuch;
        ton.play().catch((grund: unknown) => {
          // Abgebrochener Lauf, überholter Versuch oder vom Anhalten unterbrochen: kein Defekt – `fortsetzen`
          // spielt den Satz dort weiter, wo er stand. Verweigert (Autoplay, Format): stummer Ersatz.
          if (!offen || signal.aborted || nr !== versuch) return;
          if (wiedergabeUnterbrochen(grund) && this.pausiert) return;
          kaputt();
        });
      };
      const aufraeumen = () => {
        offen = false;
        if (this.tonWeiter === abspielen) this.tonWeiter = null;
        ton.removeEventListener('ended', zuEnde);
        ton.removeEventListener('error', kaputt);
        signal.removeEventListener('abort', abbruch);
      };
      const zuEnde = () => {
        if (!offen) return;
        aufraeumen();
        fertig(true);
      };
      const kaputt = () => {
        if (!offen) return;
        aufraeumen();
        fertig(false);
      };
      const abbruch = () => {
        if (offen) {
          aufraeumen();
          ton.pause();
        }
        fehler(new Abgebrochen());
      };
      signal.addEventListener('abort', abbruch, { once: true });
      ton.addEventListener('ended', zuEnde);
      ton.addEventListener('error', kaputt);
      this.tonWeiter = abspielen;
      ton.src = datei;
      if (!this.pausiert) abspielen();
    });
  }
}
