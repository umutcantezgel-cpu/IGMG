'use client';

import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  CircleAlert,
  CircleCheck,
  Download,
  EllipsisVertical,
  FileUp,
  Filter,
  FilterX,
  Keyboard,
  Maximize2,
  Minimize2,
  Search,
  UserPlus,
  UsersRound,
} from 'lucide-react';
import { flushSync } from 'react-dom';
import NextLink from 'next/link';
import { useTranslations } from 'next-intl';
import {
  Suspense,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type RefObject,
} from 'react';
import { Button } from '@/components/ui/button';
import { AbmeldenDialog, ElternDialog, NeuDialog, NotizDialog, type DialogErgebnis } from '@/components/verwaltung/lernen/SchuelerDialoge';
import { schlageAuf, zieheGitter } from '@/components/verwaltung/lernen/aufschlagen';
import { GitterZeichen, useGitter } from '@/components/verwaltung/lernen/Kafes';
import { Klassenbuch, Klassenregister, type Blick, type Griffmarke } from '@/components/verwaltung/lernen/Klassenbuch';
import {
  editorWert,
  SchuelerZeile as Zeile,
  SPALTEN_ART,
  SPALTEN_BREITE,
  vergleichsWert,
  FESTE_SPALTE,
  VERTRAULICH,
  type Richtung,
} from '@/components/verwaltung/lernen/SchuelerZeile';
import { LeerBild } from '@/components/verwaltung/leer/LeerBild';
import { menueZeile } from '@/components/verwaltung/register/menuezeile';
import { karte, pilleGut, pilleNeutral, pilleWarnung } from '@/components/verwaltung/lernen/stil';
import type { KlasseVerwaltung } from '@/lib/lernen/schueler';
import {
  anzahlJeReiter,
  ansichtAlsAbfrage,
  ansichtFuerExport,
  AUSWAHL_FILTER,
  datumDe,
  exportWeichtAb,
  feldAus,
  hatFilter,
  imReiter,
  istAuswahlSpalte,
  kachelKlassen,
  naechsteSortierung,
  REITER,
  sichtbareSpalten,
  wendeAnsichtAn,
  zaehleKlassen,
  type Ansicht,
  type GeschlechtTabelle,
  type LehrkraftZeile,
  type Reiter,
  type SchuelerZeile,
  type Spalte,
} from '@/lib/lernen/tabelle';
import { gleite } from '@/lib/gestaltung/gleiten';
import { cn } from '@/lib/utils';
import type { NeueZeile } from '@/lib/validierung/schuelertabelle';
import {
  fuegeNotizHinzu,
  legeSchuelerAn,
  setzeAbmeldung,
  speichereZelle,
  type NotizAntwort,
  type TabellenAntwort,
} from '@/server/actions/schuelertabelle';

/**
 * Schülertabelle der Verwaltung (ADR 0054) – fühlt sich an wie die bisherige Google-Tabelle der Gemeinde: Reiter
 * (Alle, Kindergarten, Jungen, Mädchen, Abgemeldet, Lehrkräfte), Zähler je Klasse als Schnellfilter, Sortieren per
 * Klick auf den Spaltenkopf, Filter je Spalte, Suche über alles und Bearbeiten direkt in der Zelle.
 *
 * Tastatur wie in einer Tabellenkalkulation (Muster „Grid“ der WAI-ARIA Authoring Practices): genau eine Zelle ist
 * Tab-Stopp (roving tabindex), Pfeiltasten, Pos1/Ende, Bild auf/ab wechseln die Zelle; Enter oder F2 bearbeitet, Enter
 * oder Tab speichert, Esc bricht ab; Lostippen überschreibt. Gespeichert wird sofort und optimistisch – bei einem
 * Fehler steht der alte Wert wieder da und eine Meldung sagt warum. Die Ansicht steht in der Adresse
 * (`history.replaceState`), damit Neu laden, Lesezeichen und der CSV-Export genau sie treffen.
 */

type Rechte = { bearbeiten: boolean; aufnehmen: boolean };
type Offen =
  { art: 'neu' } | { art: 'eltern'; id: string; nr: 1 | 2 } | { art: 'notiz'; id: string } | { art: 'abmelden'; id: string } | null;
type Rueckmeldung = { art: 'erfolg' | 'fehler'; text: string; n: number } | null;
type Bearbeitung = { id: string; spalte: Spalte; anfang?: string } | null;
type Fehlerschluessel =
  'pruefen' | 'pflicht' | 'zuLang' | 'datum' | 'telefon' | 'ungueltig' | 'nichtGefunden' | 'nrVergeben' | 'nichtVerfuegbar' | 'unbekannt';

const FEHLER = new Set<string>([
  'pruefen',
  'pflicht',
  'zuLang',
  'datum',
  'telefon',
  'ungueltig',
  'nichtGefunden',
  'nrVergeben',
  'nichtVerfuegbar',
  'unbekannt',
]);

/** Fehlerschlüssel aus einer Antwort: bei „pruefen“ der genauere Grund aus Zod (z. B. „datum“, „telefon“). */
function grundAus(r: { fehler: string; grund?: string }): Fehlerschluessel {
  const g = r.fehler === 'pruefen' && r.grund ? r.grund : r.fehler;
  return (FEHLER.has(g) ? g : 'pruefen') as Fehlerschluessel;
}

/** Zeilen ohne Editor bekommen stabile Rückrufe – so zeichnet beim Speichern nur die betroffene Zeile neu. */
const nichts = () => undefined;

/** Seiten-Sprung für Bild auf/ab. */
const SEITE = 10;

/** Telefon: Vor- und Nachname stehen gemeinsam in der festen Spalte */
const SCHMAL = '(width < 48rem)';
function abonniereBreite(melde: () => void) {
  const m = window.matchMedia(SCHMAL);
  m.addEventListener('change', melde);
  return () => m.removeEventListener('change', melde);
}
const istSchmal = () => window.matchMedia(SCHMAL).matches;
const aufDemServer = () => false;

/**
 * Reihenfolge auf dem Bildschirm: der Name zuerst, die Mitgliedsnummer (oft noch leer) ganz hinten. Am Telefon rückt auch
 * der Nachname nach hinten – zu lesen ist er schon in der festen Spalte, bearbeiten lässt er sich dort.
 */
function geordnet(spalten: readonly Spalte[], schmal: boolean): Spalte[] {
  const hinten: readonly Spalte[] = schmal ? ['nachname', 'nr'] : ['nr'];
  return [...spalten.filter((s) => !hinten.includes(s)), ...hinten.filter((s) => spalten.includes(s))];
}

const zeilenName = (z: SchuelerZeile) => `${z.vorname} ${z.nachname}`.trim();

export function SchuelerTabelle({
  zeilen: anfangsZeilen,
  lehrkraefte,
  start,
  heute,
  mitBeitrag,
  rechte,
}: {
  zeilen: SchuelerZeile[];
  /** null: Reiter „Lehrkräfte“ ausgeblendet (ohne Recht `gemeindekonto.lesen`) */
  lehrkraefte: LehrkraftZeile[] | null;
  start: Ansicht;
  heute: string;
  /** Schalter `anmeldung_beitrag`: Spalten Gesundheit und SEPA */
  mitBeitrag: boolean;
  rechte: Rechte;
}) {
  const t = useTranslations('verwaltung.schuelertabelle');
  const kennung = useId();
  const schmal = useSyncExternalStore(abonniereBreite, istSchmal, aufDemServer);
  const spalten = geordnet(sichtbareSpalten(mitBeitrag), schmal);
  /** Spalten im Raster: die Datenspalten und „Ansehen“ */
  const breite = spalten.length + 1;
  const bearbeitbar: ReadonlySet<Spalte> = new Set(rechte.bearbeiten ? spalten.filter((s) => SPALTEN_ART[s] !== 'fest') : []);
  const reiterListe = REITER.filter((r) => r !== 'lehrkraefte' || lehrkraefte);

  const [daten, setDaten] = useState(anfangsZeilen);
  const [ansicht, setAnsicht] = useState<Ansicht>(() =>
    start.reiter === 'lehrkraefte' && !lehrkraefte ? { ...start, reiter: 'alle' } : start,
  );
  // Stabile Reihenfolge: Sie ändert sich nur, wenn die Ansicht wechselt oder eine Zeile dazukommt – nicht beim
  // Bearbeiten, damit eine Zeile nicht unter der Hand wegspringt (wie in einer Tabellenkalkulation).
  const [reihenfolge, setReihenfolge] = useState<string[]>(() => wendeAnsichtAn(anfangsZeilen, ansicht, heute, spalten).map((z) => z.id));
  const [aktiv, setAktiv] = useState({ zi: 0, si: spalten.indexOf('vorname') });
  const [bearbeitung, setBearbeitung] = useState<Bearbeitung>(null);
  const [laufend, setLaufend] = useState<Record<string, Spalte[]>>({});
  const [gespeichert, setGespeichert] = useState<{ id: string; spalte: Spalte } | null>(null);
  const [neueZeile, setNeueZeile] = useState<string | null>(null);
  const [offen, setOffen] = useState<Offen>(null);
  const [rueckmeldung, setRueckmeldung] = useState<Rueckmeldung>(null);
  /** Nur Telefon: Die Filterzeile im Tabellenkopf erscheint auf Wunsch */
  const [filterOffen, setFilterOffen] = useState(false);
  /** „Gitter zu“: Vertrauliche Spalten sind verdeckt (Beamer, Videogespräch) */
  const { verdeckt: gitter, an: gitterAn, setze: setzeGitter } = useGitter();

  /** Aufgeschlagen: ohne Navigation, die Tabelle füllt den Schirm. Das Zeichen steht am `html` und geht mit der Seite. */
  const [aufgeschlagen, setAufgeschlagen] = useState(false);
  useLayoutEffect(() => {
    if (!aufgeschlagen) return;
    document.documentElement.dataset.buch = 'auf';
    return () => {
      delete document.documentElement.dataset.buch;
    };
  }, [aufgeschlagen]);

  const werkzeuge = useRef<HTMLDivElement>(null);
  const schalteBuch = () => schlageAuf(() => setAufgeschlagen(!aufgeschlagen), werkzeuge.current);
  const tabelle = useRef<HTMLTableElement>(null);
  /** Scrollbarer Rahmen um die Tabelle */
  const rahmen = useRef<HTMLDivElement>(null);
  const hinzufuegenKnopf = useRef<HTMLButtonElement>(null);
  const leerHinzufuegenKnopf = useRef<HTMLButtonElement>(null);
  const reiterKnoepfe = useRef<Map<Reiter, HTMLButtonElement>>(new Map());
  /** Wohin der Fokus nach einem Dialog zurückgeht */
  const fokusNachDialog = useRef<{ id: string; spalte: Spalte } | 'hinzufuegen' | 'leerHinzufuegen' | null>(null);
  const zeigerAufAktiv = useRef<{ zelle: string; art: string } | null>(null);
  const haekchenUhr = useRef<ReturnType<typeof setTimeout>>(undefined);
  const meldungsUhr = useRef<ReturnType<typeof setTimeout>>(undefined);

  const nachId = new Map(daten.map((z) => [z.id, z]));
  const sichtbar = reihenfolge.map((id) => nachId.get(id)).filter((z): z is SchuelerZeile => !!z);
  const jeReiter = anzahlJeReiter(daten);
  const imReiterAlle = ansicht.reiter === 'lehrkraefte' ? [] : daten.filter((z) => imReiter(z, ansicht.reiter));
  const zaehler = zaehleKlassen(imReiterAlle);
  const lehrkraefteZeigen = ansicht.reiter === 'lehrkraefte' && lehrkraefte !== null;
  // Aktive Zelle, an die aktuelle Zeilenzahl angepasst (ohne Zeilen bleibt der Tab-Stopp im Kopf)
  const letzteZeile = sichtbar.length - 1;
  const fokusZi = aktiv.zi >= 0 && letzteZeile < 0 ? -2 : Math.min(aktiv.zi, letzteZeile);
  const fokusSi = Math.min(aktiv.si, breite - 1);
  const offeneZeile = offen && offen.art !== 'neu' ? (nachId.get(offen.id) ?? null) : null;
  const reiterName = (r: Reiter) => t(`reiter.${r}`);

  /* -------------------------------------------------------------------------------------------------------------- */
  /* Ansicht                                                                                                          */
  /* -------------------------------------------------------------------------------------------------------------- */

  function zeigeAnsicht(neu: Ansicht) {
    const wechsle = () =>
      flushSync(() => {
        setAnsicht(neu);
        setReihenfolge(neu.reiter === 'lehrkraefte' ? [] : wendeAnsichtAn(daten, neu, heute, spalten).map((z) => z.id));
        setBearbeitung(null);
      });
    // Sortiert, gefiltert oder gesucht: Die Zeilen rücken an ihren neuen Platz. Ein anderer Reiter ist ein anderes Blatt.
    if (neu.reiter === ansicht.reiter) gleite(tabelle.current, wechsle, { abbild: false });
    else wechsle();
    const q = ansichtAlsAbfrage(neu).toString();
    // Native History-API: Next.js gleicht useSearchParams an, ohne die Seite neu vom Server zu laden
    window.history.replaceState(null, '', q ? `?${q}` : window.location.pathname);
  }

  const setzeFilter = (s: Spalte, wert: string) => zeigeAnsicht({ ...ansicht, filter: { ...ansicht.filter, [s]: wert } });
  const zuruecksetzen = () => zeigeAnsicht({ ...ansicht, suche: '', filter: {} });

  function waehleReiter(r: Reiter, fokus = false) {
    const { klasse: _klasse, ...filter } = ansicht.filter;
    zeigeAnsicht({ ...ansicht, reiter: r, filter });
    if (fokus) reiterKnoepfe.current.get(r)?.focus();
  }

  function reiterTaste(e: KeyboardEvent<HTMLButtonElement>, r: Reiter) {
    const i = reiterListe.indexOf(r);
    const ziel =
      e.key === 'ArrowRight'
        ? reiterListe[(i + 1) % reiterListe.length]
        : e.key === 'ArrowLeft'
          ? reiterListe[(i - 1 + reiterListe.length) % reiterListe.length]
          : e.key === 'Home'
            ? reiterListe[0]
            : e.key === 'End'
              ? reiterListe.at(-1)
              : undefined;
    if (!ziel) return;
    e.preventDefault();
    waehleReiter(ziel, true);
  }

  /* -------------------------------------------------------------------------------------------------------------- */
  /* Fokus                                                                                                            */
  /* -------------------------------------------------------------------------------------------------------------- */

  /**
   * Fokus setzen und ins Bild holen. Kopf- und Filterzeile (`waagerecht`) nur seitlich: Senkrecht kleben sie oben, und
   * `scrollIntoView` spränge wegen `scroll-padding-top` (Platz für die Kopfzeile über den Datenzeilen) an den Anfang.
   */
  function fokussiere(el: HTMLElement | null | undefined, blaettern: 'ganz' | 'waagerecht' = 'ganz') {
    if (!el) return;
    el.focus({ preventScroll: true });
    if (blaettern === 'ganz') el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    else blaettereWaagerecht(el);
  }

  /** Wie `inline: 'nearest'`, nur im Rahmen der Tabelle; die klebende Vornamen-Spalte (`scroll-padding-left`) bleibt frei. */
  function blaettereWaagerecht(el: HTMLElement) {
    const r = rahmen.current;
    const z = el.closest<HTMLElement>('th, td') ?? el;
    if (!r || getComputedStyle(z).position === 'sticky') return;
    const aussen = r.getBoundingClientRect();
    const e = z.getBoundingClientRect();
    const links = aussen.left + r.clientLeft + (Number.parseFloat(getComputedStyle(r).scrollPaddingLeft) || 0);
    const rechts = aussen.left + r.clientLeft + r.clientWidth;
    if (e.left < links) r.scrollLeft -= links - e.left;
    else if (e.right > rechts) r.scrollLeft += Math.min(e.right - rechts, e.left - links);
  }

  const zelle = (zi: number, si: number) => tabelle.current?.querySelector<HTMLElement>(`[data-zelle="${zi}:${si}"]`);

  function fokusAuf(id: string, spalte: Spalte) {
    const si = spalten.indexOf(spalte);
    fokussiere(tabelle.current?.querySelector<HTMLElement>(`tr[data-id="${id}"] [data-zelle$=":${si}"]`));
  }

  function zurueckNachDialog() {
    const ziel = fokusNachDialog.current;
    fokusNachDialog.current = null;
    if (ziel === 'hinzufuegen') hinzufuegenKnopf.current?.focus();
    else if (ziel === 'leerHinzufuegen') leerHinzufuegenKnopf.current?.focus();
    else if (ziel) fokusAuf(ziel.id, ziel.spalte);
  }

  /** Nach dem Speichern weiter: Enter nach unten, Tab nach rechts (mit Umschalt zurück). */
  function weiter(zi: number, si: number, richtung: Richtung) {
    if (!richtung) return;
    const ziel =
      richtung === 'runter'
        ? [Math.min(zi + 1, letzteZeile), si]
        : richtung === 'hoch'
          ? [Math.max(zi - 1, 0), si]
          : richtung === 'rechts'
            ? [zi, Math.min(si + 1, breite - 1)]
            : [zi, Math.max(si - 1, 0)];
    fokussiere(zelle(ziel[0], ziel[1]));
  }

  /* -------------------------------------------------------------------------------------------------------------- */
  /* Speichern                                                                                                        */
  /* -------------------------------------------------------------------------------------------------------------- */

  const aendere = (id: string, teil: Partial<SchuelerZeile>) => setDaten((alt) => alt.map((z) => (z.id === id ? { ...z, ...teil } : z)));

  const laeuft = (id: string, spalte: Spalte, an: boolean) =>
    setLaufend((alt) => {
      const rest = (alt[id] ?? []).filter((s) => s !== spalte);
      return { ...alt, [id]: an ? [...rest, spalte] : rest };
    });

  function haekchen(id: string, spalte: Spalte) {
    setGespeichert({ id, spalte });
    clearTimeout(haekchenUhr.current);
    haekchenUhr.current = setTimeout(() => setGespeichert(null), 2000);
  }

  /** Erfolg verschwindet nach kurzer Zeit wieder (er liegt über der Tabelle), ein Fehler bleibt bis zur nächsten Meldung. */
  function melde(art: 'erfolg' | 'fehler', text: string) {
    setRueckmeldung((alt) => ({ art, text, n: (alt?.n ?? 0) + 1 }));
    clearTimeout(meldungsUhr.current);
    if (art === 'erfolg') meldungsUhr.current = setTimeout(() => setRueckmeldung((alt) => (alt?.art === 'erfolg' ? null : alt)), 6000);
  }
  const meldeFehler = (grund: Fehlerschluessel) => melde('fehler', t('rueckmeldung.fehler', { grund: t(`fehler.${grund}`) }));

  /** Eine Zelle sofort anzeigen, dann speichern; bei einem Fehler nur dieses Feld zurück auf den alten Wert. */
  async function speichereFeld(z: SchuelerZeile, spalte: Spalte, eingabe: unknown, optimistisch: Partial<SchuelerZeile>) {
    const vorher = feldAus(z, spalte);
    aendere(z.id, optimistisch);
    laeuft(z.id, spalte, true);
    let r: TabellenAntwort | { fehler: 'unbekannt' };
    try {
      r = await speichereZelle(eingabe);
    } catch {
      r = { fehler: 'unbekannt' };
    }
    laeuft(z.id, spalte, false);
    if ('ok' in r && r.ok) {
      aendere(z.id, feldAus(r.zeile, spalte));
      haekchen(z.id, spalte);
      const name = zeilenName(r.zeile);
      // „Formular zurück“ ist ein Schalter: Die Meldung nennt den neuen Zustand
      melde(
        'erfolg',
        spalte !== 'formular'
          ? t('rueckmeldung.gespeichert', { spalte: t(`spalte.${spalte}`), name })
          : r.zeile.formularZurueckAm
            ? t('rueckmeldung.formularAn', { name, datum: datumDe(r.zeile.formularZurueckAm) })
            : t('rueckmeldung.formularAus', { name }),
      );
    } else {
      aendere(z.id, vorher);
      meldeFehler(grundAus(r as { fehler: string; grund?: string }));
    }
  }

  /**
   * Wert aus dem Editor in der Zelle übernehmen. Unverändert – gegenüber dem Wert beim Öffnen (`null` vom Editor) oder dem
   * jetzigen Wert der Zeile, beide gleich normalisiert (`vergleichsWert`) – wird nichts gespeichert.
   */
  function fertigeBearbeitung(wert: string | null, richtung: Richtung) {
    const b = bearbeitung;
    if (!b) return;
    setBearbeitung(null);
    weiter(reihenfolge.indexOf(b.id), spalten.indexOf(b.spalte), richtung);
    const z = nachId.get(b.id);
    if (!z || wert === null) return;
    const neu = vergleichsWert(b.spalte, wert);
    if (neu === vergleichsWert(b.spalte, editorWert(z, b.spalte))) return;
    const optimistisch: Partial<SchuelerZeile> =
      b.spalte === 'vorname' || b.spalte === 'nachname'
        ? { [b.spalte]: neu }
        : b.spalte === 'klasse'
          ? { klasse: (neu || null) as KlasseVerwaltung | null }
          : b.spalte === 'geschlecht'
            ? { geschlecht: (neu || null) as GeschlechtTabelle | null }
            : { [b.spalte]: neu || null };
    void speichereFeld(z, b.spalte, { id: z.id, feld: b.spalte, wert: neu }, optimistisch);
  }

  /** Esc: Fokus zurück auf die Zelle. Verlassen mit unvollständigem Datum: nichts gespeichert, Meldung, Fokus bleibt. */
  function brichBearbeitungAb(ungueltigesDatum = false) {
    const b = bearbeitung;
    setBearbeitung(null);
    if (ungueltigesDatum) meldeFehler('datum');
    else if (b) fokusAuf(b.id, b.spalte);
  }

  function schalteFormular(z: SchuelerZeile) {
    const zurueck = !z.formularZurueckAm;
    void speichereFeld(z, 'formular', { id: z.id, feld: 'formular', wert: zurueck }, { formularZurueckAm: zurueck ? heute : null });
  }

  /** Die Aktion einer Zelle: Editor, Haken, Dialog. false = hier gibt es nichts zu bearbeiten. */
  function bearbeite(z: SchuelerZeile, s: Spalte, anfang?: string): boolean {
    if (!bearbeitbar.has(s)) return false;
    const art = SPALTEN_ART[s];
    // Hinter dem Gitter öffnet sich kein Editor und kein Dialog: Beide zeigten, was verdeckt sein soll
    if (gitter && (VERTRAULICH.has(s) || art === 'eltern')) {
      melde('fehler', t('gitter.gesperrt'));
      return true;
    }
    if (art === 'text' || art === 'datum' || art === 'auswahl') {
      setBearbeitung({ id: z.id, spalte: s, anfang: art === 'text' || anfang === '' ? anfang : undefined });
    } else if (art === 'haken') {
      schalteFormular(z);
    } else {
      fokusNachDialog.current = { id: z.id, spalte: s };
      setOffen(
        art === 'eltern'
          ? { art: 'eltern', id: z.id, nr: s === 'eltern1' ? 1 : 2 }
          : art === 'notiz'
            ? { art: 'notiz', id: z.id }
            : { art: 'abmelden', id: z.id },
      );
    }
    return true;
  }

  /* -------------------------------------------------------------------------------------------------------------- */
  /* Dialoge                                                                                                          */
  /* -------------------------------------------------------------------------------------------------------------- */

  async function legeAn(w: NeueZeile): Promise<DialogErgebnis> {
    let r: TabellenAntwort;
    try {
      r = await legeSchuelerAn(w);
    } catch {
      return { grund: 'unbekannt' };
    }
    if (!r.ok) return { grund: grundAus(r), felder: r.feldFehler };
    const neu = r.zeile;
    setDaten((alt) => [neu, ...alt]);
    setReihenfolge((alt) => [neu.id, ...alt]);
    setNeueZeile(neu.id);
    fokusNachDialog.current = { id: neu.id, spalte: neu.geburtsdatum ? 'eltern1' : 'geburtsdatum' };
    setOffen(null);
    melde('erfolg', t('rueckmeldung.angelegt', { name: zeilenName(neu) }));
    return null;
  }

  async function speichereEltern(z: SchuelerZeile, nr: 1 | 2, wert: { name: string; telefon: string; rolle: string }) {
    const spalte = nr === 1 ? 'eltern1' : 'eltern2';
    laeuft(z.id, spalte, true);
    let r: TabellenAntwort | { fehler: 'unbekannt' };
    try {
      r = await speichereZelle({ id: z.id, feld: spalte, wert });
    } catch {
      r = { fehler: 'unbekannt' };
    }
    laeuft(z.id, spalte, false);
    if (!('ok' in r) || !r.ok) return { grund: grundAus(r as { fehler: string; grund?: string }) };
    aendere(z.id, feldAus(r.zeile, spalte));
    haekchen(z.id, spalte);
    melde('erfolg', t('rueckmeldung.gespeichert', { spalte: t(`spalte.${spalte}`), name: zeilenName(r.zeile) }));
    setOffen(null);
    return null;
  }

  async function speichereNotiz(z: SchuelerZeile, text: string): Promise<DialogErgebnis> {
    let r: NotizAntwort | { fehler: 'unbekannt' };
    try {
      r = await fuegeNotizHinzu({ id: z.id, text });
    } catch {
      r = { fehler: 'unbekannt' };
    }
    if (!('ok' in r) || !r.ok) return { grund: grundAus(r as { fehler: string; grund?: string }) };
    aendere(z.id, feldAus(r.zeile, 'notiz'));
    haekchen(z.id, 'notiz');
    melde('erfolg', t('rueckmeldung.notiz', { name: zeilenName(r.zeile) }));
    setOffen(null);
    return null;
  }

  async function bestaetigeAbmeldung(z: SchuelerZeile, abmelden: boolean): Promise<DialogErgebnis> {
    let r: TabellenAntwort | { fehler: 'unbekannt' };
    try {
      r = await setzeAbmeldung({ id: z.id, abmelden });
    } catch {
      r = { fehler: 'unbekannt' };
    }
    if (!('ok' in r) || !r.ok) return { grund: grundAus(r as { fehler: string; grund?: string }) };
    aendere(z.id, feldAus(r.zeile, 'status'));
    haekchen(z.id, 'status');
    melde('erfolg', t(abmelden ? 'rueckmeldung.abgemeldet' : 'rueckmeldung.wiederaufgenommen', { name: zeilenName(r.zeile) }));
    setOffen(null);
    return null;
  }

  /* -------------------------------------------------------------------------------------------------------------- */
  /* Tastatur und Zeiger im Raster (Ereignis-Delegation über data-zelle)                                              */
  /* -------------------------------------------------------------------------------------------------------------- */

  function lies(el: Element | null): [number, number] | null {
    const w = el?.closest<HTMLElement>('[data-zelle]')?.dataset.zelle;
    if (!w) return null;
    const [zi, si] = w.split(':').map(Number);
    return [zi, si];
  }

  function rasterTaste(e: KeyboardEvent<HTMLTableElement>) {
    const ort = lies(e.target as Element);
    if (!ort) return;
    const [zi, si] = ort;
    const ziel = e.target as HTMLElement;
    const textfeld = ziel instanceof HTMLInputElement ? ziel : null;
    const auswahl = ziel instanceof HTMLSelectElement;
    const am = (pos: 'anfang' | 'ende') =>
      !textfeld ||
      (textfeld.selectionStart === textfeld.selectionEnd &&
        (pos === 'anfang' ? textfeld.selectionStart === 0 : textfeld.selectionEnd === textfeld.value.length));
    const obersteZeile = -2;
    let nach: [number, number] | null = null;
    switch (e.key) {
      case 'ArrowDown':
        nach = [Math.min(zi + 1, Math.max(letzteZeile, -1)), si];
        break;
      case 'ArrowUp':
        nach = [Math.max(zi - 1, obersteZeile), si];
        break;
      case 'ArrowRight':
        if (!am('ende')) return;
        nach = [zi, Math.min(si + 1, breite - 1)];
        break;
      case 'ArrowLeft':
        if (!am('anfang')) return;
        nach = [zi, Math.max(si - 1, 0)];
        break;
      case 'Home':
        if (textfeld) return;
        nach = e.ctrlKey || e.metaKey ? [letzteZeile >= 0 ? 0 : obersteZeile, 0] : [zi, 0];
        break;
      case 'End':
        if (textfeld) return;
        nach = e.ctrlKey || e.metaKey ? [letzteZeile >= 0 ? letzteZeile : obersteZeile, breite - 1] : [zi, breite - 1];
        break;
      case 'PageDown':
        if (zi < 0 || auswahl) return;
        nach = [Math.min(zi + SEITE, letzteZeile), si];
        break;
      case 'PageUp':
        if (zi < 0 || auswahl) return;
        nach = [Math.max(zi - SEITE, 0), si];
        break;
    }
    // Ausgeblendete Filterzeile (Telefon) überspringen
    if (nach?.[0] === -1 && !zelle(-1, nach[1])?.getClientRects().length) nach = [zi === -2 ? Math.min(0, letzteZeile) : -2, nach[1]];
    if (nach) {
      if (auswahl && (e.key === 'ArrowDown' || e.key === 'ArrowUp') && e.altKey) return; // Alt+Pfeil öffnet die Auswahl
      e.preventDefault();
      fokussiere(zelle(nach[0], nach[1]), nach[0] >= 0 ? 'ganz' : 'waagerecht');
      return;
    }
    // Filterzeile: Enter springt in die erste Zeile, Esc leert den Filter
    if (zi === -1 && textfeld) {
      const s = spalten[si];
      if (e.key === 'Enter' && letzteZeile >= 0) {
        e.preventDefault();
        fokussiere(zelle(0, si));
      } else if (e.key === 'Escape' && s && textfeld.value) {
        e.preventDefault();
        setzeFilter(s, '');
      }
      return;
    }
    // Datenzeilen: nur, wenn die Zelle selbst den Fokus hat (nicht ein Feld oder der Link darin)
    if (zi < 0 || si >= spalten.length || ziel.dataset.zelle === undefined) return;
    const z = sichtbar[zi];
    const s = spalten[si];
    if (!z || !s) return;
    const art = SPALTEN_ART[s];
    const ohneZusatz = !e.ctrlKey && !e.metaKey && !e.altKey;
    if ((e.key === 'Enter' || e.key === 'F2') && ohneZusatz) {
      if (bearbeite(z, s)) e.preventDefault();
    } else if (e.key === ' ' && ohneZusatz) {
      e.preventDefault();
      if (art === 'haken') bearbeite(z, s);
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && (art === 'text' || art === 'datum' || art === 'auswahl')) {
      if (bearbeite(z, s, '')) e.preventDefault();
    } else if (e.key.length === 1 && ohneZusatz && (art === 'text' || art === 'datum' || art === 'auswahl')) {
      if (bearbeite(z, s, e.key)) e.preventDefault();
    }
  }

  function rasterFokus(e: FocusEvent<HTMLTableElement>) {
    const ort = lies(e.target);
    if (!ort) return;
    const [zi, si] = ort;
    setAktiv((a) => (a.zi === zi && a.si === si ? a : { zi, si }));
  }

  /** Merkt, ob die Zelle schon aktiv war: Ein zweites Antippen am Telefon öffnet den Editor (wie ein Doppelklick). */
  function rasterZeiger(e: PointerEvent<HTMLTableElement>) {
    const el = (e.target as Element).closest<HTMLElement>('[data-zelle]');
    zeigerAufAktiv.current = el && document.activeElement === el ? { zelle: el.dataset.zelle ?? '', art: e.pointerType } : null;
  }

  function datenZelle(e: MouseEvent<HTMLTableElement>): [SchuelerZeile, Spalte, number, number] | null {
    if ((e.target as Element).closest('input, select, textarea, a, button')) return null;
    const ort = lies(e.target as Element);
    if (!ort || ort[0] < 0 || ort[1] >= spalten.length) return null;
    const z = sichtbar[ort[0]];
    const s = spalten[ort[1]];
    return z && s ? [z, s, ort[0], ort[1]] : null;
  }

  function rasterKlick(e: MouseEvent<HTMLTableElement>) {
    const treffer = datenZelle(e);
    if (!treffer) return;
    const [z, s, zi, si] = treffer;
    const art = SPALTEN_ART[s];
    const ziel = e.target as Element;
    const zweitesAntippen = zeigerAufAktiv.current?.zelle === `${zi}:${si}` && zeigerAufAktiv.current.art !== 'mouse';
    if (art === 'haken' && ziel.closest('[data-haken]')) bearbeite(z, s);
    else if (art === 'notiz' || ziel.closest('[data-angebot]')) bearbeite(z, s);
    else if (zweitesAntippen && art !== 'haken') bearbeite(z, s);
  }

  function rasterDoppelklick(e: MouseEvent<HTMLTableElement>) {
    const treffer = datenZelle(e);
    if (!treffer) return;
    const [z, s] = treffer;
    if (SPALTEN_ART[s] !== 'haken' && SPALTEN_ART[s] !== 'notiz') bearbeite(z, s);
  }

  /* -------------------------------------------------------------------------------------------------------------- */
  /* Darstellung                                                                                                      */
  /* -------------------------------------------------------------------------------------------------------------- */

  const exportAdresse = (() => {
    const q = ansichtAlsAbfrage(ansichtFuerExport(ansicht));
    q.set('format', 'csv');
    return `/verwaltung/lernende/export?${q}`;
  })();
  /** Suche oder Filter über Gesundheit/Notiz gelten im Export nicht (Art. 9 DSGVO): Zeilen der Datei, sonst null */
  const zeilenImExport = lehrkraefteZeigen ? null : exportWeichtAb(daten, ansicht, heute, mitBeitrag);

  const kopfZelle = (s: Spalte) =>
    cn(
      'px-1 text-left align-bottom text-16 font-bold',
      SPALTEN_BREITE[s],
      FESTE_SPALTE[s],
      s === 'vorname' && 'pl-3',
      s === 'nachname' && !schmal && 'max-md:hidden',
    );

  const filterOptionen = (s: Spalte): { wert: string; text: string }[] => {
    if (!istAuswahlSpalte(s)) return [];
    return (AUSWAHL_FILTER[s] as readonly string[]).map((w) => ({
      wert: w,
      text:
        s === 'klasse'
          ? w === 'ohne'
            ? t('klasse.ohne')
            : t(`klasseKurz.${w as KlasseVerwaltung}`)
          : s === 'geschlecht'
            ? t(`geschlecht.${w as GeschlechtTabelle | 'ohne'}`)
            : s === 'status'
              ? t(`status.${w as SchuelerZeile['status']}`)
              : t(`filter.${w as 'ja' | 'nein'}`),
    }));
  };

  const marken: Griffmarke[] = [
    ...kachelKlassen(ansicht.reiter).map((k) => ({
      wert: k,
      name: t(`klasseKurz.${k}`),
      zusatz: k === 'oo' ? undefined : t(`klasseTuerkisch.${k}`),
      anzahl: zaehler[k],
    })),
    ...(zaehler.ohne > 0 && ansicht.reiter !== 'kindergarten'
      ? [{ wert: 'ohne' as const, name: t('kacheln.ohne'), anzahl: zaehler.ohne }]
      : []),
  ];
  /** Formulare und Mandate auf einen Blick; antippen filtert auf die fehlenden */
  const blicke: Blick[] = (['formular', 'sepa'] as const)
    .filter((s) => spalten.includes(s))
    .map((s) => ({
      schluessel: s,
      name: t(`blick.${s}`),
      da: imReiterAlle.filter((z) => (s === 'formular' ? z.formularZurueckAm : z.sepa)).length,
      gedrueckt: ansicht.filter[s] === 'nein',
    }));

  const filterAktiv = hatFilter(ansicht);
  // Klasse, Formular und Mandat filtert man über Register und Klassenbuch; jeder andere Filter zeigt seine Zeile auch am Telefon
  const spaltenFilter = spalten.some((s) => ansicht.filter[s] && s !== 'klasse' && s !== 'formular' && s !== 'sepa');
  const filterZeile = filterOffen || spaltenFilter;
  const werkzeugId = `${kennung}-werkzeuge`;
  const panelId = `${kennung}-panel`;
  const hilfeId = `${kennung}-hilfe`;
  const exportHinweisId = `${kennung}-export`;

  return (
    <div className="flex min-w-0 flex-col md:-mt-6">
      {/* Reiter wie unten in der Google-Tabelle; der gewählte geht in den Rücken des Klassenbuchs über */}
      <div role="tablist" aria-label={t('reiter.beschriftung')} className="relative flex gap-x-1 overflow-x-auto max-md:-mx-4 max-md:px-4">
        {reiterListe.map((r) => {
          const gewaehlt = ansicht.reiter === r;
          const anzahl = r === 'lehrkraefte' ? (lehrkraefte?.length ?? 0) : jeReiter[r];
          return (
            <button
              key={r}
              ref={(el) => {
                if (el) reiterKnoepfe.current.set(r, el);
                else reiterKnoepfe.current.delete(r);
              }}
              type="button"
              role="tab"
              id={`${kennung}-reiter-${r}`}
              aria-selected={gewaehlt}
              aria-controls={panelId}
              tabIndex={gewaehlt ? 0 : -1}
              onClick={() => waehleReiter(r)}
              onKeyDown={(e) => reiterTaste(e, r)}
              className={cn(
                'flex min-h-14 shrink-0 cursor-pointer flex-col items-start justify-center rounded-t-md px-4 py-1.5 text-left leading-tight -outline-offset-4 transition-colors motion-reduce:transition-none',
                gewaehlt ? 'bg-gruen-950 text-weiss outline-weiss' : 'text-tinte hover:bg-gruen-100',
              )}
            >
              <span className="flex items-center gap-2 font-bold">
                {reiterName(r)}
                <span className={cn('zeit text-20 leading-none', gewaehlt ? 'text-gold' : 'text-tinte-2')}>{anzahl}</span>
              </span>
              <span lang="tr" className={cn('text-16', gewaehlt ? 'text-gruen-100' : 'text-tinte-2')}>
                {t(`reiter.tuerkisch.${r}`)}
              </span>
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={panelId}
        aria-labelledby={`${kennung}-reiter-${ansicht.reiter}`}
        className={cn('flex min-w-0 flex-col', lehrkraefteZeigen && 'border-t-2 border-gruen-950 pt-5')}
      >
        {lehrkraefteZeigen ? (
          <Lehrkraefte zeilen={lehrkraefte} />
        ) : (
          <>
            {daten.length > 0 ? (
              <Klassenbuch
                gesamt={{ name: t('kacheln.gesamt'), anzahl: zaehler.gesamt }}
                alleGewaehlt={!ansicht.filter.klasse}
                onAlle={() => setzeFilter('klasse', '')}
                blicke={blicke}
                onBlick={(s) => setzeFilter(s, ansicht.filter[s] === 'nein' ? '' : 'nein')}
              />
            ) : null}

            {/* Werkzeuge in einer Zeile: Suche, hinzufügen, importieren, exportieren (bis 1024 px
                alles nach dem Hinzufügen im Menü, bis 1280 px in zweiter Reihe) */}
            <div
              ref={werkzeuge}
              role="group"
              aria-label={t('werkzeuge.beschriftung')}
              className="schuelerwerkzeug mt-4 flex items-center gap-2 md:mt-2 lg:max-xl:flex-wrap"
            >
              <label className="relative flex min-w-0 flex-1 lg:max-xl:min-w-80">
                <span className="sr-only">{t('suche.label')}</span>
                <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-tinte-2" />
                <input
                  type="search"
                  value={ansicht.suche}
                  onChange={(e) => zeigeAnsicht({ ...ansicht, suche: e.currentTarget.value })}
                  placeholder={t('suche.platzhalter')}
                  maxLength={100}
                  autoComplete="off"
                  className="min-h-12 w-full min-w-0 rounded-md border border-rand bg-weiss pr-3 pl-10 text-18 font-normal"
                />
              </label>
              {rechte.aufnehmen ? (
                <Button
                  ref={hinzufuegenKnopf}
                  type="button"
                  className="max-md:size-12 max-md:px-0"
                  onClick={() => {
                    fokusNachDialog.current = 'hinzufuegen';
                    setOffen({ art: 'neu' });
                  }}
                >
                  <UserPlus aria-hidden />
                  <span className="max-md:sr-only">{t('werkzeuge.hinzufuegen')}</span>
                </Button>
              ) : null}
              {daten.length > 0 || rechte.aufnehmen ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    popoverTarget={werkzeugId}
                    aria-haspopup="dialog"
                    className="lg:hidden"
                  >
                    <EllipsisVertical aria-hidden className="size-6" />
                    <span className="sr-only">{t('werkzeuge.mehr')}</span>
                  </Button>
                  <div id={werkzeugId} popover="auto" className="zeilenmenue tabellenwerkzeug">
                    {daten.length > 0 ? (
                      <button
                        type="button"
                        popoverTarget={werkzeugId}
                        popoverTargetAction="hide"
                        disabled={spaltenFilter}
                        onClick={() => setFilterOffen(!filterZeile)}
                        className={cn(menueZeile, 'disabled:cursor-not-allowed disabled:text-tinte-2 md:hidden')}
                      >
                        <Filter aria-hidden />
                        {t(filterZeile ? 'werkzeuge.filterVerbergen' : 'werkzeuge.filterZeigen')}
                      </button>
                    ) : null}
                    {daten.length > 0 ? (
                      <Button
                        type="button"
                        variant="outline"
                        aria-pressed={gitterAn}
                        className="lg:aria-pressed:bg-gruen-950 lg:aria-pressed:text-weiss lg:aria-pressed:hover:bg-gruen-800"
                        onClick={() => zieheGitter(rahmen.current, !gitterAn, () => setzeGitter(!gitterAn))}
                      >
                        <GitterZeichen />
                        {t('gitter.knopf')}
                        <span className="sr-only">: {t('gitter.zweck')}</span>
                        {gitterAn ? <Check aria-hidden className="ml-auto lg:hidden" strokeWidth={3} /> : null}
                      </Button>
                    ) : null}
                    {daten.length > 0 ? (
                      <button
                        type="button"
                        aria-pressed={aufgeschlagen}
                        popoverTarget={werkzeugId}
                        popoverTargetAction="hide"
                        onClick={schalteBuch}
                        className={cn(menueZeile, 'lg:hidden')}
                      >
                        {aufgeschlagen ? <Minimize2 aria-hidden /> : <Maximize2 aria-hidden />}
                        {t('werkzeuge.aufschlagen')}
                        {aufgeschlagen ? <Check aria-hidden className="ml-auto" strokeWidth={3} /> : null}
                      </button>
                    ) : null}
                    {rechte.aufnehmen ? (
                      <Button asChild variant="outline">
                        <NextLink href="/verwaltung/lernende/import" aria-label={t('werkzeuge.importieren')}>
                          <FileUp aria-hidden />
                          <span className="lg:hidden">{t('werkzeuge.importieren')}</span>
                          <span className="max-lg:hidden">{t('werkzeuge.importierenKurz')}</span>
                        </NextLink>
                      </Button>
                    ) : null}
                    {daten.length > 0 ? (
                      <Button asChild variant="outline">
                        <a
                          href={exportAdresse}
                          download
                          aria-label={t('werkzeuge.exportierenLabel')}
                          aria-describedby={zeilenImExport === null ? undefined : exportHinweisId}
                        >
                          <Download aria-hidden />
                          <span className="lg:hidden">{t('werkzeuge.exportieren')}</span>
                          <span className="max-lg:hidden">{t('werkzeuge.exportierenKurz')}</span>
                        </a>
                      </Button>
                    ) : null}
                  </div>
                </>
              ) : null}
            </div>

            {zeilenImExport === null ? null : (
              <p id={exportHinweisId} className="mt-3 flex items-start gap-2 text-16 text-tinte-2">
                <Download aria-hidden className="mt-0.5 size-5 shrink-0" />
                {t('werkzeuge.exportHinweis', { anzahl: zeilenImExport })}
              </p>
            )}

            {gitterAn && daten.length > 0 && !aufgeschlagen ? (
              <p className="mt-3 flex items-start gap-2 text-16 text-tinte-2">
                <GitterZeichen className="mt-0.5 size-5 shrink-0" />
                {t(mitBeitrag ? 'gitter.hinweis' : 'gitter.hinweisOhneBeitrag')}
              </p>
            ) : null}

            {daten.length === 0 ? (
              <LeererAnfang
                aufnehmen={rechte.aufnehmen}
                knopfRef={leerHinzufuegenKnopf}
                onHinzufuegen={() => {
                  // Abbrechen führt zurück auf diesen Knopf; nach dem Anlegen setzt `legeAn` die neue Zeile als Ziel
                  fokusNachDialog.current = 'leerHinzufuegen';
                  setOffen({ art: 'neu' });
                }}
              />
            ) : (
              <>
                {/* Register auf der Tabellenkante, daneben die Treffer */}
                <div className="schuelerregister mt-3 flex min-w-0 flex-col gap-x-6 gap-y-2 max-md:-mx-4 md:mt-2 lg:flex-row-reverse lg:items-end lg:justify-between">
                  <div className="flex shrink-0 flex-wrap items-center gap-x-3 max-md:px-4 lg:justify-end lg:text-right">
                    <p role="status" className={cn('text-16 leading-tight text-tinte-2', !filterAktiv && 'max-md:sr-only')}>
                      {t('suche.treffer', { anzahl: sichtbar.length, gesamt: imReiterAlle.length, reiter: reiterName(ansicht.reiter) })}
                    </p>
                    {filterAktiv ? (
                      <button
                        type="button"
                        onClick={zuruecksetzen}
                        className="inline-flex min-h-6 cursor-pointer items-center gap-1 font-bold text-gruen-700 underline underline-offset-4 hover:text-gruen-800 max-md:min-h-12"
                      >
                        <FilterX aria-hidden className="size-5" />
                        {t('werkzeuge.zuruecksetzen')}
                      </button>
                    ) : null}
                    <button
                      type="button"
                      aria-pressed={aufgeschlagen}
                      onClick={schalteBuch}
                      className="inline-flex min-h-12 druck cursor-pointer items-center gap-2 rounded-t-md px-4 font-bold text-tinte hover:bg-gruen-100 aria-pressed:bg-gruen-950 aria-pressed:text-weiss max-lg:hidden"
                    >
                      {aufgeschlagen ? <Minimize2 aria-hidden className="size-5" /> : <Maximize2 aria-hidden className="size-5" />}
                      {t('werkzeuge.aufschlagen')}
                    </button>
                  </div>
                  <Klassenregister marken={marken} gewaehlt={ansicht.filter.klasse ?? ''} onKlasse={(w) => setzeFilter('klasse', w)} />
                </div>
                <div ref={rahmen} className="schuelerraster relative min-w-0 border-b-2 border-tinte bg-weiss max-md:-mx-4">
                  <table
                    ref={tabelle}
                    role="grid"
                    aria-label={t('tabelle.beschriftung', { reiter: reiterName(ansicht.reiter) })}
                    aria-describedby={hilfeId}
                    aria-readonly={rechte.bearbeiten ? undefined : true}
                    className="w-max min-w-full border-separate border-spacing-0 text-left"
                    onKeyDown={rasterTaste}
                    onFocus={rasterFokus}
                    onPointerDown={rasterZeiger}
                    onClick={rasterKlick}
                    onDoubleClick={rasterDoppelklick}
                  >
                    <thead className="sticky top-0 z-2">
                      <tr>
                        {spalten.map((s, si) => {
                          const sortiert = ansicht.sortierung?.spalte === s ? ansicht.sortierung : null;
                          const Pfeil = sortiert ? (sortiert.absteigend ? ArrowDown : ArrowUp) : ArrowUpDown;
                          return (
                            <th
                              key={s}
                              scope="col"
                              aria-sort={sortiert ? (sortiert.absteigend ? 'descending' : 'ascending') : undefined}
                              className={cn(kopfZelle(s), 'bg-gruen-950 text-weiss')}
                            >
                              <button
                                type="button"
                                data-zelle={`-2:${si}`}
                                tabIndex={fokusZi === -2 && fokusSi === si ? 0 : -1}
                                onClick={() => zeigeAnsicht({ ...ansicht, sortierung: naechsteSortierung(ansicht.sortierung, s) })}
                                className="flex min-h-12 w-full cursor-pointer items-center justify-between gap-2 rounded-md px-2 text-left font-bold whitespace-nowrap outline-weiss hover:bg-gruen-800"
                              >
                                {s === 'vorname' ? (
                                  <>
                                    <span className="max-md:hidden">{t('spalte.vorname')}</span>
                                    <span className="md:hidden">{t('tabelle.name')}</span>
                                  </>
                                ) : (
                                  t(`spalte.${s}`)
                                )}
                                <span className="sr-only">, {t('sortieren')}</span>
                                <Pfeil
                                  aria-hidden
                                  className={cn('size-4 shrink-0', sortiert ? 'text-gold' : 'text-gruen-100 opacity-70')}
                                />
                              </button>
                            </th>
                          );
                        })}
                        <th
                          scope="col"
                          data-zelle={`-2:${spalten.length}`}
                          tabIndex={fokusZi === -2 && fokusSi === spalten.length ? 0 : -1}
                          className="bg-gruen-950 px-4 align-middle text-16 font-bold whitespace-nowrap text-weiss -outline-offset-4 outline-weiss"
                        >
                          {t('tabelle.oeffnen')}
                        </th>
                      </tr>
                      <tr className={filterZeile ? undefined : 'max-md:hidden'}>
                        {spalten.map((s, si) => {
                          const wert = ansicht.filter[s] ?? '';
                          const gemeinsam = {
                            'data-zelle': `-1:${si}`,
                            tabIndex: fokusZi === -1 && fokusSi === si ? 0 : -1,
                            'aria-label': t('filter.label', { spalte: t(`spalte.${s}`) }),
                            className: cn(
                              'min-h-12 w-full min-w-0 rounded-md border bg-weiss px-2 text-16 font-normal',
                              wert ? 'border-gruen-700' : 'border-rand',
                            ),
                          };
                          return (
                            <td key={s} className={cn(kopfZelle(s), 'border-b-2 border-b-tinte bg-gruen-100 py-1')}>
                              {istAuswahlSpalte(s) ? (
                                <select {...gemeinsam} value={wert} onChange={(e) => setzeFilter(s, e.currentTarget.value)}>
                                  <option value="">{t('filter.alle')}</option>
                                  {filterOptionen(s).map((o) => (
                                    <option key={o.wert} value={o.wert}>
                                      {o.text}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <input
                                  {...gemeinsam}
                                  type="text"
                                  value={wert}
                                  maxLength={100}
                                  autoComplete="off"
                                  placeholder={
                                    s === 'alter'
                                      ? t('filter.alterHinweis')
                                      : s === 'vorname' && schmal
                                        ? t('spalte.vorname')
                                        : t('filter.text')
                                  }
                                  onChange={(e) => setzeFilter(s, e.currentTarget.value)}
                                />
                              )}
                            </td>
                          );
                        })}
                        <td
                          data-zelle={`-1:${spalten.length}`}
                          tabIndex={fokusZi === -1 && fokusSi === spalten.length ? 0 : -1}
                          className="border-b-2 border-b-tinte bg-gruen-100 px-2 py-1"
                        />
                      </tr>
                    </thead>
                    <tbody>
                      {sichtbar.length === 0 ? (
                        <tr>
                          <td colSpan={breite} className="px-6 py-10 text-center text-18 text-tinte-2">
                            <span className="sticky left-6 inline-flex flex-col items-center gap-3">
                              <UsersRound aria-hidden className="size-8 text-tinte-3" />
                              {filterAktiv ? t('leer.keineTreffer') : t('leer.reiterLeer')}
                              {filterAktiv ? (
                                <Button type="button" variant="outline" onClick={zuruecksetzen}>
                                  <FilterX aria-hidden />
                                  {t('werkzeuge.zuruecksetzen')}
                                </Button>
                              ) : null}
                            </span>
                          </td>
                        </tr>
                      ) : (
                        sichtbar.map((z, zi) => (
                          <Zeile
                            key={z.id}
                            zeile={z}
                            zi={zi}
                            spalten={spalten}
                            aktivSi={fokusZi === zi ? fokusSi : null}
                            bearbeitung={bearbeitung?.id === z.id ? { spalte: bearbeitung.spalte, anfang: bearbeitung.anfang } : null}
                            laufend={(laufend[z.id] ?? []).join(',')}
                            gespeichert={gespeichert?.id === z.id ? gespeichert.spalte : null}
                            neu={neueZeile === z.id}
                            heute={heute}
                            bearbeitbar={bearbeitbar}
                            gitter={gitter}
                            onFertig={bearbeitung?.id === z.id ? fertigeBearbeitung : nichts}
                            onAbbruch={bearbeitung?.id === z.id ? brichBearbeitungAb : nichts}
                          />
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Rückmeldungen (Live-Regionen stehen immer im Dokument) */}
                <div className="tabellenmeldung">
                  <p role="status">
                    {rueckmeldung?.art === 'erfolg' ? (
                      <span
                        key={rueckmeldung.n}
                        className="blendet-ein flex items-center gap-2 rounded-md bg-gruen-800 px-4 py-3 text-16 leading-tight font-bold text-weiss"
                      >
                        <CircleCheck aria-hidden className="size-5 shrink-0 text-gold" />
                        {rueckmeldung.text}
                      </span>
                    ) : null}
                  </p>
                  <p role="alert">
                    {rueckmeldung?.art === 'fehler' ? (
                      // key: Auch eine gleichlautende Meldung wird neu eingehängt und erneut angesagt
                      <span
                        key={rueckmeldung.n}
                        className="flex items-center gap-2 rounded-md bg-fehler px-4 py-3 text-16 leading-tight font-bold text-weiss"
                      >
                        <CircleAlert aria-hidden className="size-5 shrink-0" />
                        {rueckmeldung.text}
                      </span>
                    ) : null}
                  </p>
                </div>

                <p id={hilfeId} className={cn('mt-5 flex items-start gap-2 text-16 text-tinte-2', rechte.bearbeiten && 'max-md:sr-only')}>
                  <Keyboard aria-hidden className="mt-0.5 size-5 shrink-0" />
                  {rechte.bearbeiten ? t('tabelle.tastatur') : t('tabelle.nurLesen')}
                </p>
              </>
            )}
          </>
        )}
      </div>

      <NeuDialog offen={offen?.art === 'neu'} onSchliessen={() => setOffen(null)} zurueck={zurueckNachDialog} onAnlegen={legeAn} />
      <ElternDialog
        zeile={offen?.art === 'eltern' ? offeneZeile : null}
        nr={offen?.art === 'eltern' ? offen.nr : 1}
        onSchliessen={() => setOffen(null)}
        zurueck={zurueckNachDialog}
        onSpeichern={(w) => (offeneZeile && offen?.art === 'eltern' ? speichereEltern(offeneZeile, offen.nr, w) : Promise.resolve(null))}
      />
      <NotizDialog
        zeile={offen?.art === 'notiz' ? offeneZeile : null}
        onSchliessen={() => setOffen(null)}
        zurueck={zurueckNachDialog}
        onSpeichern={(text) => (offeneZeile ? speichereNotiz(offeneZeile, text) : Promise.resolve(null))}
      />
      <AbmeldenDialog
        zeile={offen?.art === 'abmelden' ? offeneZeile : null}
        onSchliessen={() => setOffen(null)}
        zurueck={zurueckNachDialog}
        onBestaetigen={(ab) => (offeneZeile ? bestaetigeAbmeldung(offeneZeile, ab) : Promise.resolve(null))}
      />
    </div>
  );
}

/** Noch niemand in der Tabelle: freundlicher Anfang mit den zwei Wegen hinein. */
function LeererAnfang({
  aufnehmen,
  knopfRef,
  onHinzufuegen,
}: {
  aufnehmen: boolean;
  knopfRef: RefObject<HTMLButtonElement | null>;
  onHinzufuegen: () => void;
}) {
  const t = useTranslations('verwaltung.schuelertabelle');
  return (
    <section className="tritt-auf flex items-center gap-x-14 gap-y-6 py-8 max-sm:flex-col max-sm:items-start">
      <Suspense>
        <LeerBild />
      </Suspense>
      <div className="flex min-w-0 flex-col items-start gap-5">
        <h2 className="font-display text-24 font-bold text-balance md:text-36">{t('leer.titel')}</h2>
        <p className="max-w-(--container-text) text-18 text-tinte-2">{t('leer.text')}</p>
        {aufnehmen ? (
          <div className="flex flex-wrap gap-2">
            <Button asChild className="druck">
              <NextLink href="/verwaltung/lernende/import">
                <FileUp aria-hidden />
                {t('werkzeuge.importieren')}
              </NextLink>
            </Button>
            <Button ref={knopfRef} type="button" variant="secondary" className="druck" onClick={onHinzufuegen}>
              <UserPlus aria-hidden />
              {t('werkzeuge.hinzufuegen')}
            </Button>
          </div>
        ) : null}
      </div>
    </section>
  );
}

/** Reiter „Lehrkräfte“ (Eğitimciler): Konten mit der Rolle Lehrkraft und ihre Gruppen – nur lesen. */
function Lehrkraefte({ zeilen }: { zeilen: LehrkraftZeile[] }) {
  const t = useTranslations('verwaltung.schuelertabelle');
  const ts = useTranslations('verwaltung.shell');
  if (zeilen.length === 0) {
    return (
      <p className={cn(karte, 'text-18 text-tinte-2')}>
        <span>{t('lehrkraefte.leer')}</span>
      </p>
    );
  }
  // Scrollbarer Rahmen wie TabellenRahmen (Muster 7): per Tastatur erreichbar, benannt, Hinweis unter 768 px
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <p className="text-16 text-tinte-2 md:hidden">{ts('wischen')}</p>
      <div role="region" aria-label={t('lehrkraefte.beschriftung')} tabIndex={0} className="relative min-w-0 overflow-x-auto flaeche">
        <table className="w-full min-w-200 border-separate border-spacing-0 text-left">
          <caption className="sr-only">{t('lehrkraefte.beschriftung')}</caption>
          <thead>
            <tr>
              {(['name', 'email', 'gruppen', 'zugang'] as const).map((s) => (
                <th key={s} scope="col" className="border-b border-linie bg-papier px-4 py-3 text-16 font-bold">
                  {t(`lehrkraefte.${s}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {zeilen.map((l) => (
              <tr key={l.id} className="even:bg-papier">
                <th scope="row" className="border-b border-linie px-4 py-3 align-top font-bold">
                  <NextLink href={`/verwaltung/gemeinde-konten/${l.id}`} className="inline-flex min-h-12 items-center">
                    {l.name}
                  </NextLink>
                </th>
                <td className="border-b border-linie px-4 py-3 align-top break-all">{l.email}</td>
                <td className="border-b border-linie px-4 py-3 align-top">
                  {l.gruppen.length ? (
                    <ul className="flex flex-wrap gap-2">
                      {l.gruppen.map((g) => (
                        <li key={g.id}>
                          <NextLink
                            href={`/verwaltung/gruppen/${g.id}`}
                            className={cn(pilleNeutral, 'min-h-12 no-underline hover:bg-gruen-50')}
                          >
                            {g.name}
                            {g.rolle === 'aufsicht' ? ` · ${t('lehrkraefte.aufsicht')}` : ''}
                          </NextLink>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <span className="text-tinte-2">{t('lehrkraefte.keineGruppe')}</span>
                  )}
                </td>
                <td className="border-b border-linie px-4 py-3 align-top">
                  <span className={l.zugang === 'aktiv' ? pilleGut : l.zugang === 'gesperrt' ? pilleNeutral : pilleWarnung}>
                    {t(`lehrkraefte.zugangWert.${l.zugang}`)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
