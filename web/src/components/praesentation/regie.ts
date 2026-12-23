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
  /**
   * Pfad (mit Suchteil), auf dem der zuletzt angeforderte Seitenwechsel ankommen soll – bei der Anmeldung das Ziel der
   * Weiterleitung.
   */
  private ladeZiel: string | null = null;
  /** `lade` wartet gerade auf einen Seitenwechsel; ein `load` gehört dann ihm. */
  private ladeLaeuft = false;
  /**
   * Eben angehalten auf einen Link geklickt, der die Seite nicht verlässt (Anker, mailto:, tel:, webcal:, Download):
   * Chromium sendet auch dafür `beforeunload` – im selben Klick, danach gilt der Merker nicht mehr.
   */
  private klickBleibt = false;
  /** Seite des Rahmens beim Anhalten (oder die, die die Regie danach selbst fertig geladen hat). */
  private seiteBeiPause: string | null = null;
  /**
   * Während der Pause hat jemand selbst die Seite im Rahmen gewechselt oder damit begonnen: einem Link gefolgt (auch
   * bevor die eigene Seite fertig war), ein Formular abgeschickt, ein neues Dokument geöffnet. `fortsetzen` beginnt den
   * Schritt dann neu.
   */
  private fremderWechsel = false;
  /**
   * Dokument im Rahmen, das die Regie während der Pause kennt (beim Anhalten da oder danach selbst geladen), mit den
   * Zuhörern, die einen Seitenwechsel bemerken (`beobachte`).
   */
  private beobachtet: { dok: Document; fenster: Window } | null = null;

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
    this.fremderWechsel = false;
    // Ein und derselbe Zuhörer: mehrfaches Anmelden bleibt eine Anmeldung
    this.rahmen.addEventListener('load', this.rahmenGeladen);
    this.fokusZurueck();
    this.setzePause(false);
    this.beobachte();
    const ziel = Math.max(0, Math.min(index, this.schritte.length - 1));
    this.aktuell = ziel;
    void this.spiele(startpunkt(this.schritte, ziel), ziel, lauf.signal);
  }

  stopp(): void {
    this.lauf?.abort();
    this.lauf = null;
    this.aktuell = null;
    this.seiteBeiPause = null;
    this.fremderWechsel = false;
    this.beobachte();
    this.rahmen.removeEventListener('load', this.rahmenGeladen);
    this.ton.pause();
    this.rueck.markiere(null);
    this.rueck.zeiger(null, false);
    this.rueck.laedt(false);
  }

  pause(): void {
    this.seiteBeiPause = this.pfad();
    this.fremderWechsel = false;
    this.setzePause(true);
    this.beobachte();
    this.ton.pause();
  }

  /**
   * Geht dort weiter, wo angehalten wurde. Hat jemand angehalten selbst eine andere Seite im Rahmen geöffnet oder damit
   * begonnen (Link der Website, clientseitig ohne `load` oder als neues Dokument; Formular), beginnt der Schritt neu: auf
   * seiner Seite (über `startpunkt`), der Satz von vorn. Ein Wechsel, der noch unterwegs ist, wird dabei abgelöst.
   */
  fortsetzen(): void {
    const seite = this.seiteBeiPause;
    const fremd = this.fremderWechsel;
    this.seiteBeiPause = null;
    this.fremderWechsel = false;
    this.fokusZurueck();
    const jetzt = this.pfad();
    // Die eigene, noch offene Navigation (angehalten zwischen Übernahme und `load`) ist kein fremder Seitenwechsel
    const eigene = this.ladeOffen && this.istLadeZiel(jetzt);
    if (this.lauf && this.aktuell !== null && (fremd || (seite !== null && !eigene && !gleicherPfad(jetzt, seite)))) {
      this.starte(this.aktuell);
      return;
    }
    this.setzePause(false);
    this.beobachte();
    this.tonWeiter?.();
  }

  /**
   * Jedes `load` im Rahmen, solange die Regie läuft; was während `lade` kommt, prüft `lade` selbst (eigene oder fremde
   * Seite). Danach gilt: Die eigene Seite, auf die `lade` nach 25 s nicht mehr gewartet hat, ist doch noch da – sie muss
   * nicht noch einmal geladen werden (eine Anmeldung, deren Ziel angehalten erst nach 25 s kam, wiederholt `fortsetzen`
   * trotzdem: `lade` hat den Wechsel beim Ablauf schon als fremd vermerkt). Kommt angehalten ein anderes Dokument als das bekannte, hat es jemand selbst
   * geöffnet (auch unter derselben Adresse); ein spätes `load` des bekannten Dokuments (Bilder, die lange laden) ist
   * kein Wechsel.
   */
  private readonly rahmenGeladen = (): void => {
    if (this.ladeLaeuft) return;
    const eigene = this.ladeOffen && this.istLadeZiel(this.pfad());
    if (eigene) this.ladeOffen = false;
    if (!this.pausiert) return;
    const dok = this.dokument();
    if (!eigene && (dok === null || dok !== this.beobachtet?.dok)) this.fremderWechsel = true;
    this.beobachte();
  };

  /**
   * Hört angehalten im Dokument des Rahmens mit, ob jemand einen Seitenwechsel beginnt – nicht erst, ob er ankommt: So
   * beginnt `fortsetzen` den Schritt auch dann neu, wenn die neue Seite noch lädt. Erkannt werden ein Klick auf einen
   * Link zu einer anderen Seite (auch clientseitig) und das Verlassen des Dokuments (`beforeunload`, z. B. ein
   * Formular). Läuft die Vorstellung, hört nichts mit; ohne Pause oder bei fremder Herkunft nur abmelden.
   */
  private beobachte(): void {
    const alt = this.beobachtet;
    this.beobachtet = null;
    if (alt) {
      try {
        alt.dok.removeEventListener('click', this.klickImRahmen, true);
        alt.fenster.removeEventListener('beforeunload', this.dokumentGeht);
      } catch {
        // Dokument schon fort
      }
    }
    if (!this.pausiert || !this.lauf) return;
    const dok = this.dokument();
    const fenster = dok?.defaultView;
    if (!dok || !fenster) return;
    dok.addEventListener('click', this.klickImRahmen, true);
    fenster.addEventListener('beforeunload', this.dokumentGeht);
    this.beobachtet = { dok, fenster };
  }

  /** Klick im Rahmen während der Pause: Führt er auf eine andere Seite im selben Rahmen, beginnt dort ein Wechsel. */
  private readonly klickImRahmen = (e: MouseEvent): void => {
    if (!this.pausiert || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    // Ohne `instanceof`: Das Element stammt aus dem Fenster des Rahmens
    const link = (e.target as Partial<Element> | null)?.closest?.('a[href]');
    if (!link) return;
    const zielFenster = link.getAttribute('target');
    if (zielFenster && zielFenster !== '_self') return; // neuer Tab: Der Rahmen bleibt
    if (link.hasAttribute('download') || !this.fuehrtWeg(link.getAttribute('href'))) {
      this.klickBleibt = true;
      setTimeout(() => {
        this.klickBleibt = false;
      }, 0);
      return;
    }
    this.fremderWechsel = true;
    // Der Wechsel kann noch unterwegs sein: Der Neustart lädt die Seite des Schritts in jedem Fall neu und löst ihn ab
    this.ladeOffen = true;
  };

  /**
   * Das Dokument im Rahmen wird verlassen (neues Dokument unterwegs), ohne dass `lade` es angefordert hat. Auch während
   * `lade` läuft: `lade` setzt `src` nur, wenn nicht angehalten ist, und dann hört niemand mit – angehalten kommt das
   * eigene `beforeunload` also nicht hier an (höchstens in WebKit verspätet; dann beginnt der Satz nur unnötig neu).
   */
  private readonly dokumentGeht = (): void => {
    if (!this.pausiert || this.klickBleibt) return;
    this.fremderWechsel = true;
    this.ladeOffen = true;
  };

  /** Führt `href` aus der Seite im Rahmen auf eine andere Seite (nicht nur zu einem Anker derselben Seite)? */
  private fuehrtWeg(href: string | null): boolean {
    const dok = this.dokument();
    if (href === null || !dok) return false;
    try {
      const hier = new URL(this.rahmen.contentWindow?.location.href ?? dok.baseURI);
      const ziel = new URL(href, dok.baseURI);
      if (ziel.protocol !== 'http:' && ziel.protocol !== 'https:') return false; // mailto:, tel:, javascript:
      return ziel.origin !== hier.origin || !gleicherPfad(ziel.pathname + ziel.search, hier.pathname + hier.search);
    } catch {
      return false;
    }
  }

  /** Ist `pfad` das Ziel des letzten eigenen Seitenwechsels (bei der Anmeldung: das Ziel der Weiterleitung)? */
  private istLadeZiel(pfad: string): boolean {
    return this.ladeZiel !== null && gleicherPfad(pfad, this.ladeZiel);
  }

  /**
   * Wer angehalten in die Seite geklickt hat, hat den Tastaturfokus im Rahmen; die Knöpfe der Steuerung nehmen ihn beim
   * Klick nicht (`onMouseDown`). Läuft die Vorstellung wieder, gehört er der Präsentation, sonst wirken die Pfeiltasten
   * nicht.
   */
  private fokusZurueck(): void {
    if (this.rahmen.ownerDocument.activeElement === this.rahmen) this.rahmen.blur();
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
    if (s.anmelden) await this.lade(`/api/vorfuehrung/anmelden?als=${s.anmelden.als}`, signal, s.anmelden.ziel);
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

    if (s.anmelden) await this.lade(`/api/vorfuehrung/anmelden?als=${s.anmelden.als}`, signal, s.anmelden.ziel);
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
   * neu lädt, selbst wenn der alte Wechsel doch noch ankommt. `ziel`: Seite, auf der der Wechsel ankommen soll, wenn der
   * Server weiterleitet (Anmeldung des Testzugangs).
   */
  private async lade(adresse: string, signal: AbortSignal, ziel: string = adresse): Promise<void> {
    await this.wennPausiert(signal);
    this.rueck.laedt(true);
    await new Promise<void>((fertig, fehler) => {
      const aufraeumen = () => {
        clearTimeout(uhr);
        this.ladeLaeuft = false;
        this.rahmen.removeEventListener('load', geladen);
        signal.removeEventListener('abort', abbruch);
        this.rueck.laedt(false);
      };
      const weiter = () => {
        aufraeumen();
        if (this.pausiert) {
          // Angehalten: Die Seite, die die Regie selbst fertig geladen hat, gilt als Seite der Pause (`fortsetzen` geht
          // dort weiter). Kam eine andere (angehalten einem Link gefolgt, bevor die eigene fertig war) oder ist nach
          // 25 s noch keine da – auch bei der Anmeldung –, beginnt `fortsetzen` den Schritt neu.
          const jetzt = this.pfad();
          if (this.istLadeZiel(jetzt)) this.seiteBeiPause = jetzt;
          else this.fremderWechsel = true;
          this.beobachte();
        }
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
      this.ladeLaeuft = true;
      try {
        const url = new URL(ziel, this.rahmen.ownerDocument.baseURI);
        this.ladeZiel = url.pathname + url.search;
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
    // Der Assistent der Startseite lädt hierher ein: Im Rahmen führt schon die Regie
    this.dokument()?.querySelector('[data-assistent]')?.setAttribute('hidden', '');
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

  /**
   * Spricht den Satz. Ohne Ton (Datei fehlt, Ladefehler, Wiedergabe verweigert) laufen die Untertitel so lange, wie der
   * Satz dauert: Länge der Tondatei laut `ton.json`, ohne Eintrag dort geschätzt (`AblaufSchritt.dauer`).
   */
  private async sprich(s: AblaufSchritt, signal: AbortSignal): Promise<void> {
    if (s.ton) {
      this.rueck.stumm?.(false);
      if (await this.spieleTon(s.ton.datei, signal)) return;
    }
    // Ohne Ton (keine Datei, Ladefehler, Wiedergabe verweigert): Untertitel für die Dauer des Satzes, Screenreader liest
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
