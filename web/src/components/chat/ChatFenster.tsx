'use client';

import { ChevronDown, CircleAlert, Eye, Flag, Phone } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { Achtstern } from '@/components/website/Icons';
import type { AbrufErgebnis, ChatNachricht } from '@/lib/chat/dienst';
import { verbindeSignal } from '@/lib/echtzeit/signal';
import { chatAbstand } from '@/lib/echtzeit/takt';
import type { SchreibGrund } from '@/lib/chat/regeln';
import { Sternmarke } from '@/components/mein-bereich/Sternmarke';
import { klassen } from '@/lib/klassen';
import {
  bestaetigeChatRegeln,
  entferneChatNachricht,
  meldeChatNachricht,
  pausiereKanal,
  schalteStumm,
  sendeChatNachricht,
} from '@/server/actions/chat';
import { ladeEntwurf, merkeEntwurf, merkeGesehen } from './entwurf';
import { hinweisLage, istSperrGrund, nachAblehnung } from './hinweise';
import { SperrBand } from './SperrBand';

/** Fertig übersetzte Texte (kein next-intl im Browser, MUSTER §4). */
export type ChatTexte = {
  titel: string;
  leer: string;
  laedt: string;
  eingabe: string;
  /** Platzhalter des gesperrten Feldes */
  eingabeGesperrt: string;
  /** Platzhalter des gesperrten Feldes, solange die Regeln nicht bestätigt sind (Grund „regelnFehlen“) */
  eingabeRegeln: string;
  /** Nur im Elternkanal: wer mitliest, steht immer über dem Feld */
  mitleser?: string;
  /** „Schreiben geht wieder ab 08:00 Uhr.“ – fertig mit der Öffnungszeit der Gruppe (Grund „geschlossen“) */
  wiederAb: string;
  senden: string;
  zeichen: string;
  entfernt: string;
  lehrkraft: string;
  du: string;
  melden: string;
  /** „Melden: Nachricht von {name}“ – sichtbarer Text vorn (WCAG 2.5.3) */
  meldenAria: string;
  meldenTitel: string;
  meldenGrund: string;
  /** Fehlermeldung an der Gruppe, wenn beim Senden kein Grund gewählt ist (GM-2: nichts ist vorausgewählt) */
  meldenGrundFehlt: string;
  gruende: Record<'beleidigung' | 'bedrohung' | 'unangemessen' | 'spam' | 'sonstiges', string>;
  meldenFreitext: string;
  meldenSenden: string;
  abbrechen: string;
  gemeldet: string;
  /** Hilfehinweis ohne Nummer (GC-5); die Nummer folgt als Anruf-Link */
  hilfe: string;
  /** „116 111“, für Erwachsene das Elterntelefon „0800 111 0 550“ – das Ziel `tel:` entsteht aus den Ziffern */
  hilfeNummer: string;
  grund: Partial<Record<SchreibGrund | 'leer' | 'zuLang' | 'rate', string>>;
  fehler: string;
  regelnTitel: string;
  /** Je Regel das Stichwort (immer sichtbar) und die Erläuterung (einklappbar); zusammen ergeben sie den Wortlaut der Regel */
  regeln: { stichwort: string; text: string }[];
  regelnBestaetigen: string;
  moderation: { entfernen: string; stumm: string; pausieren: string; fortsetzen: string; begruendung: string };
};

/** Eltern im Elternkanal: Kennung im Gerätespeicher und die Texte zum Vorschreiben */
export type Vorschreiben = {
  kennung: string;
  /** „Senden geht ab 8 Uhr“ */
  sendenAb: string;
  /** Wo der Text bis dahin bleibt; steht im Hinweisband statt der Uhrzeit, die der Knopf nennt */
  bleibt: string;
  /** Ein Entwurf ist noch da und der Kanal ist offen */
  bereit: string;
};

type Zustand = { nachrichten: ChatNachricht[]; schreiben: SchreibGrund | null };

const MAX = 500;
const segmentierer = typeof Intl !== 'undefined' && 'Segmenter' in Intl ? new Intl.Segmenter('de', { granularity: 'grapheme' }) : null;
const zaehle = (t: string) => (segmentierer ? [...segmentierer.segment(t)].length : t.length);

/** Abruf-Takt (ADR 0027, `chatAbstand`): 4 s nach Aktivität, dann 15 s, nach 5 Minuten Ruhe 30 s; verborgener Tab: Pause. */
function abstand(letzteAktivitaet: number): number {
  return chatAbstand(Date.now() - letzteAktivitaet);
}

/**
 * Moderierter Gruppen- bzw. Elternkanal (S-01…S-18): Abruf mit adaptivem Takt, optional Echtzeit-Signal (nur „es gibt
 * Neues“). Keine Lesebestätigungen, keine Online-Anzeige, Links nur als Text, Melden in zwei Schritten mit Hilfehinweis.
 * Gesperrt (Sichtabnahme GC-1): Hinweisband mit Symbol und Wiederöffnungszeit über dem sichtbar gesperrten Feld; auf dem
 * Telefon steht das Feld in voller Breite, „Senden“ darunter. „Melden“ (GC-2, GC-3) steht bei fremden Nachrichten immer
 * rechts oben als ruhiger Knopf; fremde Nachrichten nehmen die volle Spaltenbreite (GC-6), damit der Knopf in jeder
 * Nachricht an derselben Kante steht. Die Nachrichten stehen in Schriftfeldern nach den Kartuschen der Inschriftenfliesen
 * (eingezogene Ecken, zum Namen hin gerade). Der Titel steht nur für Hilfsmittel da (die Seite trägt ihn schon als H1).
 * Eltern können im geschlossenen Elternkanal vorschreiben (`vorschreiben`, Welle 20): Der Text bleibt auf dem Gerät, gesendet wird nur
 * mit einem Tipp, sobald der Kanal offen ist – die Sendesperre prüft weiter der Server. Kinder bekommen das nie.
 */
export function ChatFenster({
  kanalId,
  texte,
  istLeitung,
  zeitformat,
  echtzeit = true,
  vorschreiben,
}: {
  kanalId: string;
  texte: ChatTexte;
  istLeitung: boolean;
  zeitformat: string;
  /** Echtzeit-Signal versuchen (Schalter `echtzeit` und Konfiguration); sonst nur Abruf, ohne 404 im Protokoll. */
  echtzeit?: boolean;
  vorschreiben?: Vorschreiben;
}) {
  const [z, setZ] = useState<Zustand>({ nachrichten: [], schreiben: null });
  const [geladen, setGeladen] = useState(false);
  const [text, setText] = useState('');
  const [meldung, setMeldung] = useState<string | null>(null);
  const [sendet, setSendet] = useState(false);
  const [melden, setMelden] = useState<ChatNachricht | null>(null);
  const [neuAb, setNeuAb] = useState<number>(Number.MAX_SAFE_INTEGER);
  const letzteId = useRef<number | undefined>(undefined);
  /** Erste angezeigte Nachricht: Der Abruf meldet ab hier entfernte Nachrichten (S-09), damit der Platzhalter erscheint. */
  const ersteId = useRef<number | undefined>(undefined);
  /** Zeitpunkt der letzten Aktivität (eigene oder fremde Nachricht); 0 = noch keine, gesetzt beim ersten Abruf. */
  const aktivitaet = useRef(0);
  /** Verweis auf den jüngsten Abruf, damit der Zeitgeber sich selbst neu planen kann. */
  const naechsterAbruf = useRef<() => void>(() => undefined);
  const zeitgeber = useRef<number | undefined>(undefined);
  const gesperrt = z.schreiben !== 'ok';
  const liste = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const feld = useRef<HTMLTextAreaElement>(null);
  const meldungRef = useRef<HTMLParagraphElement>(null);
  const sperrBand = useRef<HTMLDivElement>(null);
  /** Nach „Regeln bestätigen“ verschwindet der Knopf (Z-07): Fokus danach ins Feld bzw. auf den Grund der Sperre. */
  const fokusNachRegeln = useRef(false);
  /** Senden abgelehnt, weil der Kanal sperrt: Fokus auf das Hinweisband, sobald es steht. */
  const fokusAufSperre = useRef(false);
  /** Der Text im Feld liegt als Entwurf auf dem Gerät: Jede Änderung geht mit. */
  const [entwurf, setEntwurf] = useState(false);
  const kennung = vorschreiben?.kennung;
  const uhr = new Intl.DateTimeFormat(zeitformat, { hour: '2-digit', minute: '2-digit' });
  const tag = new Intl.DateTimeFormat(zeitformat, { weekday: 'long', day: 'numeric', month: 'long' });

  const abrufen = useCallback(async () => {
    window.clearTimeout(zeitgeber.current);
    if (document.hidden) return;
    try {
      const nach =
        letzteId.current !== undefined ? `?nach=${letzteId.current}${ersteId.current !== undefined ? `&ab=${ersteId.current}` : ''}` : '';
      const antwort = await fetch(`/api/mein/chat/${kanalId}${nach}`, { cache: 'no-store' });
      if (antwort.status === 401 || antwort.status === 404) {
        setMeldung(texte.fehler);
        return;
      }
      if (antwort.ok) {
        const daten = (await antwort.json()) as AbrufErgebnis;
        const erstes = letzteId.current === undefined;
        if (daten.nachrichten.length) {
          letzteId.current = daten.nachrichten.at(-1)!.id;
          if (erstes || ersteId.current === undefined) ersteId.current = daten.nachrichten[0].id;
          if (!erstes) aktivitaet.current = Date.now();
        }
        const entfernt = new Set(daten.entfernt ?? []);
        // Zwei Abrufe können sich überholen (Sichtbarkeit, Signal, Neustart des Effekts): nur unbekannte Nachrichten anhängen.
        // Inzwischen entfernte Nachrichten (S-09) bekommen den Platzhalter, auch wenn sie schon angezeigt werden.
        setZ((alt) => {
          const bekannt = new Set(alt.nachrichten.map((n) => n.id));
          const liste = erstes ? daten.nachrichten : [...alt.nachrichten, ...daten.nachrichten.filter((n) => !bekannt.has(n.id))];
          return {
            nachrichten: entfernt.size ? liste.map((n) => (entfernt.has(n.id) && n.text !== null ? { ...n, text: null } : n)) : liste,
            schreiben: daten.schreiben,
          };
        });
        // „Gesehen“ weiß nur dieses Gerät (Umschlag auf der Startseite), nie der Server
        if (kennung && daten.nachrichten.length) merkeGesehen(kennung, Date.parse(daten.nachrichten.at(-1)!.zeit));
        if (erstes) {
          setNeuAb((letzteId.current ?? 0) + 1);
          setGeladen(true);
        }
        // Solange der Kanal leer ist, gilt jeder Abruf als erster: Was schon im Feld steht, geht vor
        const imFeld = feld.current?.value ?? '';
        const da = kennung ? ladeEntwurf(kennung) : '';
        if (da && erstes && !imFeld) {
          setEntwurf(true);
          setText(da);
        } else if (kennung && imFeld.trim() && imFeld !== da && daten.schreiben === 'geschlossen') {
          // Während des Schreibens geschlossen worden: Der Text bleibt als Entwurf, wie es das Hinweisband sagt
          setEntwurf(true);
          merkeEntwurf(kennung, imFeld);
        }
      }
    } catch {
      // Netz weg: nächster Versuch im normalen Takt
    }
    if (!aktivitaet.current) aktivitaet.current = Date.now();
    zeitgeber.current = window.setTimeout(() => naechsterAbruf.current(), abstand(aktivitaet.current));
  }, [kanalId, texte.fehler, kennung]);

  useEffect(() => {
    naechsterAbruf.current = () => void abrufen();
  }, [abrufen]);

  useEffect(() => {
    // Abgleich mit einem externen System (Server-Abruf); der Zustand ändert sich erst nach der Antwort.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void abrufen();
    const sichtbar = () => {
      if (!document.hidden) void abrufen();
    };
    document.addEventListener('visibilitychange', sichtbar);
    return () => {
      document.removeEventListener('visibilitychange', sichtbar);
      window.clearTimeout(zeitgeber.current);
    };
  }, [abrufen]);

  // Echtzeit-Signal (K-A, ADR 0027): nur „Kanal hat Neues“ → sofort abrufen. Ohne Konfiguration 404 → nur Abruf.
  useEffect(() => {
    if (!echtzeit) return;
    let trennen: (() => void) | null = null;
    let aus = false;
    (async () => {
      const antwort = await fetch(`/api/mein/echtzeit?kanal=${kanalId}`, { cache: 'no-store' }).catch(() => null);
      if (!antwort?.ok || aus) return;
      const t = (await antwort.json()) as { url: string; kanal: string; verbindung: string; abo: string };
      trennen = verbindeSignal({ url: t.url, verbindung: t.verbindung, abos: [{ kanal: t.kanal, abo: t.abo }] }, () => void abrufen());
    })();
    return () => {
      aus = true;
      trennen?.();
    };
  }, [kanalId, abrufen, echtzeit]);

  useEffect(() => {
    const el = liste.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [z.nachrichten.length]);

  function halteFest(neu: string) {
    if (!kennung) return;
    setEntwurf(true);
    merkeEntwurf(kennung, neu);
  }

  async function senden() {
    const inhalt = text.trim();
    if (!inhalt || sendet || gesperrt) return;
    // Fokus halten (Z-07 F-1, WCAG 2.4.3): Der Knopf „Senden“ wird gleich gesperrt (während des Sendens, danach wegen des
    // leeren Feldes) und verlöre den Fokus an <body>. Der Fokus geht deshalb vorher ins Feld – dorthin, wo es weitergeht.
    feld.current?.focus();
    setSendet(true);
    setMeldung(null);
    const r = await sendeChatNachricht(kanalId, inhalt).catch(() => null);
    setSendet(false);
    if (!r) return setMeldung(texte.fehler);
    if (!r.ok) {
      const folge = nachAblehnung(r.grund);
      // Hinweise zum Text (leer, zu lang, zu schnell): Meldung in der Statuszeile, der Fokus bleibt im Feld
      if (folge.art === 'hinweis') return setMeldung(texte.grund[r.grund] ?? texte.fehler);
      if (istSperrGrund(folge.grund)) {
        // Kanal sperrt (Zeitfenster, Pause …): Feld gleich sperren; den Grund nennt allein das Hinweisband, das den Fokus
        // bekommt (Effekt unten) – der nächste Abruf bestätigt den Zustand vom Server
        fokusAufSperre.current = true;
        // Gerade geschlossen worden: Was geschrieben ist, bleibt als Entwurf
        if (folge.grund === 'geschlossen') halteFest(text);
        setZ((alt) => ({ ...alt, schreiben: folge.grund }));
        return;
      }
      // Regeln fehlen: Der Kasten mit den Regeln erscheint mit dem nächsten Abruf; der Grund steht in der Statuszeile
      setMeldung(texte.grund[r.grund] ?? texte.fehler);
      meldungRef.current?.focus();
      return;
    }
    setText('');
    if (kennung) merkeEntwurf(kennung, '');
    setEntwurf(false);
    aktivitaet.current = Date.now();
    void abrufen();
  }

  async function regelnOk() {
    fokusNachRegeln.current = true;
    await bestaetigeChatRegeln().catch(() => null);
    void abrufen();
  }

  async function moderiere(art: 'entfernen' | 'stumm', n: ChatNachricht) {
    const begruendung = window.prompt(texte.moderation.begruendung)?.trim();
    if (!begruendung || begruendung.length < 3) return;
    const r =
      art === 'entfernen'
        ? await entferneChatNachricht(n.id, begruendung).catch(() => null)
        : n.absender
          ? await schalteStumm(kanalId, n.absender, 30, begruendung).catch(() => null)
          : null;
    setMeldung(r && 'ok' in r ? null : texte.fehler);
    letzteId.current = undefined;
    ersteId.current = undefined;
    void abrufen();
  }

  async function pause(an: boolean) {
    const begruendung = window.prompt(texte.moderation.begruendung)?.trim();
    if (!begruendung || begruendung.length < 3) return;
    await pausiereKanal(kanalId, an, begruendung).catch(() => null);
    void abrufen();
  }

  const zeichen = zaehle(text);
  const lage = hinweisLage(z.schreiben, meldung, texte);
  // Außerhalb der Zeiten bleibt das Feld für Eltern offen, nur „Senden“ ist zu
  const vor = z.schreiben === 'geschlossen' ? vorschreiben : undefined;
  const feldZu = gesperrt && !vor;

  useEffect(() => {
    if (!fokusNachRegeln.current || z.schreiben === null || z.schreiben === 'regelnFehlen') return;
    fokusNachRegeln.current = false;
    (gesperrt ? sperrBand.current : feld.current)?.focus();
  }, [z.schreiben, gesperrt]);

  useEffect(() => {
    if (!fokusAufSperre.current || !istSperrGrund(z.schreiben)) return;
    fokusAufSperre.current = false;
    sperrBand.current?.focus();
  }, [z.schreiben]);

  return (
    <section aria-labelledby="chat-titel" className="flex min-h-0 flex-col max-sm:-mx-4">
      {/* Titel nur für Hilfsmittel (Benennung des Abschnitts): sichtbar steht „Gruppenchat“ schon als H1 darüber */}
      <h2 id="chat-titel" className="sr-only">
        {texte.titel}
      </h2>
      {istLeitung ? (
        <header className="flex justify-end border-t-2 border-tinte bg-gruen-100 px-4 pt-4 md:px-8">
          <button
            type="button"
            onClick={() => void pause(z.schreiben !== 'pausiert')}
            className="min-h-12 druck cursor-pointer rounded-pill border-2 border-gruen-950 px-5 text-18 font-bold text-gruen-950 transition-colors duration-(--dauer-rueckmeldung) hover:bg-gruen-950 hover:text-weiss"
          >
            {z.schreiben === 'pausiert' ? texte.moderation.fortsetzen : texte.moderation.pausieren}
          </button>
        </header>
      ) : null}

      {/* Verlauf: role="log" am scrollenden Rahmen, darin eine echte Liste (ein <ol role="log"> verliert die Listensemantik) */}
      <div
        ref={liste}
        role="log"
        aria-live="polite"
        aria-relevant="additions"
        className={klassen(
          'relative max-h-(--hoehe-chat) min-h-80 overflow-y-auto bg-gruen-100 px-4 py-6 md:px-8',
          !istLeitung && 'border-t-2 border-tinte',
        )}
      >
        <ol className="flex flex-col gap-6">
          {!geladen ? <Leerlauf text={texte.laedt} laedt /> : null}
          {geladen && !z.nachrichten.length ? <Leerlauf text={texte.leer} /> : null}
          {z.nachrichten.map((n, i) => {
            const tagesWechsel = i === 0 || tag.format(new Date(n.zeit)) !== tag.format(new Date(z.nachrichten[i - 1].zeit));
            return (
              <li
                key={n.id}
                className={klassen('flex flex-col gap-6', n.id >= neuAb && 'tritt-auf')}
                style={{ '--dauer': 'var(--dauer-wechsel)' } as CSSProperties}
              >
                {/* Tageswechsel wie im Takvim: der Tag zwischen zwei Linien */}
                {tagesWechsel ? (
                  <p className="flex items-center gap-4 font-display text-18 font-bold before:h-0.5 before:flex-1 before:bg-tinte after:h-0.5 after:flex-1 after:bg-tinte">
                    {tag.format(new Date(n.zeit))}
                  </p>
                ) : null}
                <div
                  className={klassen('grid max-w-text gap-x-3 gap-y-1.5', n.eigen ? 'justify-items-end self-end' : 'w-full raster-symbol')}
                >
                  {n.eigen ? null : <Sternmarke name={n.name} className="size-12 text-18 md:row-span-3 md:size-16 md:text-24" />}
                  {n.eigen || n.text === null ? (
                    <span className="flex flex-wrap items-center gap-x-2 text-16 text-tinte-2">
                      <span className="font-bold text-tinte">{n.eigen ? texte.du : n.name}</span>
                      {n.leitung ? <Plakette text={texte.lehrkraft} /> : null}
                      <time dateTime={n.zeit}>{uhr.format(new Date(n.zeit))}</time>
                    </span>
                  ) : (
                    /* Kopf fremder Nachrichten (GC-3): links Name, Plakette und Zeit (dürfen umbrechen), rechts immer „Melden“
                       als ruhiger Knopf (GC-2). Die erste Zeile ist so hoch wie der Knopf, damit Name und Knopf auf einer
                       Linie stehen – auch wenn die Zeit in die zweite Zeile rückt. */
                    <div className="grid raster-aktion items-start gap-x-3">
                      <span data-namenszeile className="flex min-w-0 flex-wrap items-center gap-x-2 text-16 text-tinte-2">
                        <span className="inline-flex min-h-12 items-center text-18 font-bold text-tinte">{n.name}</span>
                        {n.leitung ? <Plakette text={texte.lehrkraft} /> : null}
                        <time dateTime={n.zeit}>{uhr.format(new Date(n.zeit))}</time>
                      </span>
                      <button
                        type="button"
                        onClick={() => setMelden(n)}
                        aria-label={texte.meldenAria.replace('{name}', n.name)}
                        className="inline-flex min-h-12 min-w-12 cursor-pointer items-center justify-center gap-1.5 rounded-pill px-3 text-16 whitespace-nowrap text-gruen-950 transition-colors duration-(--dauer-rueckmeldung) hover:bg-gruen-950 hover:text-weiss"
                      >
                        <Flag aria-hidden className="size-4 shrink-0" />
                        {texte.melden}
                      </button>
                    </div>
                  )}
                  <p
                    className={klassen(
                      'schriftfeld w-fit px-6 py-4 text-18 wrap-anywhere whitespace-pre-wrap md:text-20',
                      n.eigen ? 'schriftfeld-eigen' : 'max-md:col-span-2 md:col-start-2',
                      n.text === null ? 'bg-gruen-100 text-tinte-2 italic' : n.eigen ? 'bg-zypresse text-weiss' : 'bg-weiss text-tinte',
                    )}
                  >
                    {n.text ?? texte.entfernt}
                  </p>
                  {istLeitung && !n.eigen && n.text !== null ? (
                    <span className="flex gap-1 max-md:col-span-2 md:col-start-2">
                      <button
                        type="button"
                        onClick={() => void moderiere('entfernen', n)}
                        className="min-h-12 cursor-pointer rounded-pill px-3 text-16 font-bold text-fehler transition-colors duration-(--dauer-rueckmeldung) hover:bg-fehler hover:text-weiss"
                      >
                        {texte.moderation.entfernen}
                      </button>
                      {n.absender ? (
                        <button
                          type="button"
                          onClick={() => void moderiere('stumm', n)}
                          className="min-h-12 cursor-pointer rounded-pill px-3 text-16 font-bold text-gruen-950 transition-colors duration-(--dauer-rueckmeldung) hover:bg-gruen-950 hover:text-weiss"
                        >
                          {texte.moderation.stumm}
                        </button>
                      ) : null}
                    </span>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Schreibpult: der dunkle Sockel unter dem Verlauf */}
      <div className="flex flex-col gap-3 bg-gruen-950 px-4 py-5 text-weiss md:px-8 md:py-6">
        {z.schreiben === 'regelnFehlen' ? (
          <div className="mb-2 flex flex-col gap-3 border-t-6 border-gold bg-weiss p-5 text-tinte max-sm:-mx-4 md:p-7">
            <h3 className="text-24 font-bold">{texte.regelnTitel}</h3>
            <Regeln regeln={texte.regeln} />
            <Hilfe text={texte.hilfe} nummer={texte.hilfeNummer} className="max-w-text" />
            <button
              type="button"
              onClick={() => void regelnOk()}
              className="min-h-12 druck cursor-pointer self-start rounded-pill bg-gruen-950 px-6 text-18 font-bold text-weiss transition-colors duration-(--dauer-rueckmeldung) hover:bg-gruen-800"
            >
              {texte.regelnBestaetigen}
            </button>
          </div>
        ) : lage.band ? (
          <SperrBand ref={sperrBand} {...lage.band} wiederAb={vor ? vor.bleibt : texte.wiederAb} />
        ) : null}
        {texte.mitleser ? (
          <p id="chat-mitleser" className="flex items-start gap-2 text-16 leading-snug font-bold">
            <Eye aria-hidden className="size-5 shrink-0 text-gold" />
            {texte.mitleser}
          </p>
        ) : null}
        <form
          className="grid raster-aktion items-center gap-x-2 gap-y-1.5 sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            void senden();
          }}
        >
          <label className="col-span-2 flex min-w-0 flex-col sm:col-span-1">
            <span className="sr-only">{texte.eingabe}</span>
            <textarea
              ref={feld}
              value={text}
              onChange={(e) => {
                const neu = e.currentTarget.value;
                setText(neu);
                if (vor || entwurf) halteFest(neu);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !vor) {
                  e.preventDefault();
                  void senden();
                }
              }}
              disabled={feldZu}
              rows={2}
              placeholder={z.schreiben === 'regelnFehlen' ? texte.eingabeRegeln : feldZu ? texte.eingabeGesperrt : texte.eingabe}
              aria-describedby={[texte.mitleser && 'chat-mitleser', !feldZu && 'chat-zeichen'].filter(Boolean).join(' ') || undefined}
              className="min-h-12 w-full resize-y rounded-md border-2 border-weiss bg-weiss px-4 py-3 text-18 text-tinte outline-weiss disabled:cursor-not-allowed disabled:resize-none disabled:border-dashed disabled:border-gruen-100 disabled:bg-gruen-950 disabled:text-gruen-100 disabled:placeholder:text-gruen-100"
            />
          </label>
          {/* Gesperrt wie das Feld (GC-9): gestrichelt statt halb durchsichtig; der Rand ist immer da, die Breite bleibt */}
          <button
            type="submit"
            disabled={gesperrt || sendet || !text.trim() || zeichen > MAX}
            className="col-start-2 row-start-2 min-h-12 druck cursor-pointer rounded-pill border-2 border-transparent bg-gold px-7 text-18 font-bold text-tinte outline-weiss hover:bg-weiss disabled:cursor-not-allowed disabled:border-dashed disabled:border-gruen-100 disabled:bg-gruen-950 disabled:text-gruen-100 sm:row-start-1"
          >
            {vor ? vor.sendenAb : texte.senden}
          </button>
          {feldZu ? null : (
            <span
              id="chat-zeichen"
              className={klassen('col-start-1 row-start-2 text-16', zeichen > MAX ? 'font-bold text-lampe' : 'text-gruen-100')}
            >
              {texte.zeichen.replace('{anzahl}', String(zeichen)).replace('{max}', String(MAX))}
            </span>
          )}
        </form>
        {vorschreiben && entwurf && text && !gesperrt ? <p className="text-16 text-gruen-100">{vorschreiben.bereit}</p> : null}
        {/* Statuszeile: Live-Region nur, solange kein Hinweisband steht (dann meldet das Band, hinweisLage) */}
        <p
          ref={meldungRef}
          role={lage.band ? undefined : 'status'}
          tabIndex={-1}
          className={klassen('min-h-6 text-16 font-bold', meldung === texte.gemeldet ? 'text-gruen-100' : 'text-lampe')}
        >
          {lage.status}
        </p>
      </div>

      {melden ? (
        <MeldeDialog
          ref={dialog}
          texte={texte}
          onSchliessen={() => setMelden(null)}
          onSenden={async (grund, freitext) => {
            const r = await meldeChatNachricht({ nachrichtId: melden.id, grund, freitext }).catch(() => null);
            setMelden(null);
            setMeldung(r?.ok ? texte.gemeldet : texte.fehler);
          }}
        />
      ) : null}
    </section>
  );
}

function MeldeDialog({
  ref,
  texte,
  onSchliessen,
  onSenden,
}: {
  ref: RefObject<HTMLDialogElement | null>;
  texte: ChatTexte;
  onSchliessen: () => void;
  onSenden: (grund: keyof ChatTexte['gruende'], freitext: string | null) => Promise<void>;
}) {
  // GM-2: kein Grund vorausgewählt – fehlt die Wahl beim Senden, steht die Fehlermeldung an der Gruppe
  const [grund, setGrund] = useState<keyof ChatTexte['gruende'] | null>(null);
  const [grundFehlt, setGrundFehlt] = useState(false);
  const [freitext, setFreitext] = useState('');
  const ersterGrund = useRef<HTMLInputElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, [ref]);
  return (
    // GM-1: wie die übrigen Dialoge 1 rem Abstand zum Fensterrand (`breite-dialog`), höchstens `max-w-dialog`
    <dialog
      ref={ref}
      onClose={onSchliessen}
      aria-labelledby="melden-titel"
      className="m-auto breite-dialog max-w-dialog border-t-6 border-gold bg-weiss p-6 shadow-s3 backdrop:bg-tinte/55 md:p-8"
    >
      <form
        method="dialog"
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!grund) {
            setGrundFehlt(true);
            ersterGrund.current?.focus();
            return;
          }
          void onSenden(grund, freitext.trim() || null);
        }}
      >
        <h2 id="melden-titel" className="text-30 font-bold">
          {texte.meldenTitel}
        </h2>
        <fieldset
          aria-describedby={grundFehlt ? 'melden-grund-fehler' : undefined}
          aria-invalid={grundFehlt || undefined}
          className="flex flex-col gap-2"
        >
          <legend className="mb-1 font-bold">{texte.meldenGrund}</legend>
          {(Object.keys(texte.gruende) as (keyof ChatTexte['gruende'])[]).map((g, i) => (
            <label key={g} className="flex min-h-11 items-center gap-3">
              <input
                ref={i === 0 ? ersterGrund : undefined}
                type="radio"
                name="grund"
                value={g}
                checked={grund === g}
                onChange={() => {
                  setGrund(g);
                  setGrundFehlt(false);
                }}
                className="size-5 accent-gruen-700"
              />
              {texte.gruende[g]}
            </label>
          ))}
          {grundFehlt ? (
            <p id="melden-grund-fehler" role="alert" className="flex items-start gap-1.5 text-16 font-bold text-fehler">
              <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
              <span>{texte.meldenGrundFehlt}</span>
            </p>
          ) : null}
        </fieldset>
        <label className="flex flex-col gap-1">
          <span className="font-bold">{texte.meldenFreitext}</span>
          <textarea
            value={freitext}
            onChange={(e) => setFreitext(e.currentTarget.value)}
            maxLength={1000}
            rows={3}
            className="rounded-md border-2 border-rand px-3 py-2"
          />
        </label>
        <Hilfe text={texte.hilfe} nummer={texte.hilfeNummer} />
        {/* Im schmaleren Dialog (GM-1) passen beide Knöpfe auf dem Telefon nicht nebeneinander: dort untereinander in voller Breite */}
        <div className="flex flex-wrap gap-3 max-sm:flex-col">
          <button
            type="submit"
            className="min-h-12 druck cursor-pointer rounded-pill bg-gruen-950 px-6 text-18 font-bold text-weiss transition-colors duration-(--dauer-rueckmeldung) hover:bg-gruen-800"
          >
            {texte.meldenSenden}
          </button>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            className="min-h-12 druck cursor-pointer rounded-pill border-2 border-gruen-950 px-6 text-18 font-bold text-gruen-950 transition-colors duration-(--dauer-rueckmeldung) hover:bg-gruen-950 hover:text-weiss"
          >
            {texte.abbrechen}
          </button>
        </div>
      </form>
    </dialog>
  );
}

/**
 * Chat-Regeln kurz (GC-4): je Regel das Stichwort fett mit Achtstern als Aufzählungszeichen, die Erläuterung klappt auf
 * (`details`, ohne JavaScript). Der Wortlaut bleibt unverändert: Stichwort und Erläuterung ergeben zusammen die Regel
 * (lange erste Sätze sind am Satzglied geteilt, damit die Stichworte kurz bleiben – Regelblock bei 390 px um 600 px; die Zielgröße von 44 px je Regelzeile geht vor).
 */
function Regeln({ regeln }: { regeln: ChatTexte['regeln'] }) {
  return (
    <ul className="flex max-w-text flex-col text-16">
      {regeln.map((r) => (
        <li key={r.stichwort} data-regel>
          <details className="group">
            <summary className="flex min-h-11 cursor-pointer list-none items-start gap-2 py-2.5 font-bold text-tinte hover:text-gruen-800">
              <Achtstern size={16} className="mt-1 shrink-0 text-gruen-700" />
              <span className="min-w-0 flex-1">{r.stichwort}</span>
              <ChevronDown
                aria-hidden
                className="mt-0.5 size-5 shrink-0 text-gruen-700 transition-transform duration-(--dauer-wechsel) group-open:rotate-180 motion-reduce:transition-none"
              />
            </summary>
            <p className="ps-6 pb-2 text-tinte-2">{r.text}</p>
          </details>
        </li>
      ))}
    </ul>
  );
}

/**
 * Hilfehinweis (GC-5) über „Ich habe die Regeln gelesen“ und im Melde-Dialog: Text in Zweitfarbe, die Nummer fett in
 * Grundtextfarbe als Anruf-Link mit Telefonsymbol (Ziel 48 px hoch). Die Nummer steht als eigene Zeile unter
 * dem Text (X-13), damit die hohe Zielfläche keine Textzeile aufweitet.
 */
function Hilfe({ text, nummer, className }: { text: string; nummer: string; className?: string }) {
  return (
    <p role="note" className={klassen('border-t-2 border-tinte pt-3 text-16 text-pretty text-tinte-2', className)}>
      {text}{' '}
      <a
        href={`tel:${nummer.replace(/[^\d+]/g, '')}`}
        className="flex min-h-12 w-fit items-center gap-2 text-18 font-bold whitespace-nowrap text-gruen-800 underline decoration-minze decoration-2 underline-offset-6 hover:text-gruen-950 hover:decoration-current"
      >
        <Phone aria-hidden className="size-5 shrink-0 text-gruen-700" />
        {nummer}
      </a>
    </p>
  );
}

/** Plakette „Lehrkraft“ im Nachrichtenkopf. */
function Plakette({ text }: { text: string }) {
  return <span className="rounded-pill bg-gruen-950 px-2.5 text-16 text-weiss">{text}</span>;
}

/** Noch nichts im Verlauf: drei leere Schriftfelder, darunter der Hinweis (auch beim Laden, dann gestrichelt). */
function Leerlauf({ text, laedt = false }: { text: string; laedt?: boolean }) {
  return (
    <li className="flex flex-col gap-3">
      <span aria-hidden className={klassen('schriftfeld h-14 w-3/5 bg-weiss', laedt && 'opacity-50')} />
      <span aria-hidden className={klassen('schriftfeld schriftfeld-eigen h-14 w-2/5 self-end bg-salbei', laedt && 'opacity-50')} />
      <span aria-hidden className={klassen('schriftfeld h-14 w-1/2 bg-weiss', laedt && 'opacity-50')} />
      <span className="mt-3 max-w-text font-display text-24 font-bold text-balance">{text}</span>
    </li>
  );
}
