'use client';

import { Check, ChevronDown, Minus, Palette, Play, Plus, SlidersHorizontal, Sun, Volume2 } from 'lucide-react';
import { lazy, Suspense, useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { TAJWID_FAMILIEN } from '@/lib/quran/tajwid';
import { TagNacht } from '../Icons';
import { fuelle, MODI, schreibe, SPEICHER, type LeserAusgabe, type LeserProps, type Modus } from './leser-typen';
import { folgeAdresse } from './verssprung';

/** Teile, die erst nach einer Handlung gebraucht werden, kommen als eigene Chunks nach (K-12). */
const Wortkarte = lazy(() => import('./Wortkarte'));
const TajwidLeiste = lazy(() => import('./TajwidLeiste'));
const Player = lazy(() => import('./Player'));
const OfflineSpeichern = lazy(() => import('./OfflineSpeichern'));

export type WortZiel = { el: HTMLElement; sure: number; vers: number; pos: number };

type Einstellungen = { modus?: Modus; tajwid?: 'an' | 'aus'; groesse?: number; ausgabe?: string | null };

/** Gespeicherte Einstellungen als Text (stabil für useSyncExternalStore); ohne Speicher null. */
function liesEinstellungen(): string | null {
  try {
    return window.localStorage.getItem(SPEICHER.einstellungen);
  } catch {
    return null;
  }
}

/** Änderungen aus anderen Fenstern derselben Seite. */
function abonniereSpeicher(neu: () => void) {
  window.addEventListener('storage', neu);
  return () => window.removeEventListener('storage', neu);
}

/** Nur bekannte Werte übernehmen; eine gespeicherte Ausgabe nur, wenn sie hier sichtbar ist. */
function gueltig(roh: string | null, ausgaben: readonly LeserAusgabe[]): Einstellungen {
  let e: Einstellungen = {};
  try {
    e = roh ? (JSON.parse(roh) as Einstellungen) : {};
  } catch {
    return {};
  }
  return {
    modus: e.modus && MODI.includes(e.modus) ? e.modus : undefined,
    tajwid: e.tajwid === 'an' || e.tajwid === 'aus' ? e.tajwid : undefined,
    groesse: typeof e.groesse === 'number' && e.groesse >= 1 && e.groesse <= 5 ? Math.round(e.groesse) : undefined,
    ausgabe: e.ausgabe && ausgaben.some((a) => a.id === e.ausgabe) ? e.ausgabe : undefined,
  };
}

function zielVon(w: HTMLElement): WortZiel | null {
  const li = w.closest<HTMLElement>('[data-v]');
  const liste = w.closest<HTMLElement>('[data-sure]');
  if (!li || !liste) return null;
  return { el: w, sure: Number(liste.dataset.sure), vers: Number(li.dataset.v), pos: Number(w.dataset.w) };
}

/** Wort fokussierbar machen (nur das gerade erreichte; der Vers bleibt der eine Tab-Halt) und fokussieren. */
function fokussiere(w: HTMLElement) {
  w.tabIndex = -1;
  w.setAttribute('role', 'button');
  w.setAttribute('aria-haspopup', 'dialog');
  w.focus();
}

/**
 * Insel des Koran-Lesers (O-Q01): Werkzeugleiste (Lesemodus, Ausgabe, Tajwid mit Legende, Schriftgröße, Abspielen) und
 * die Bedienung der statischen Verse – ein Tab-Halt je Vers, Pfeiltasten durch die Wörter (rechtsläufig: links =
 * weiter), Eingabe öffnet die Wortkarte. Wortkarte, Regel-Seitenleiste, Player und Ausgabewechsel laden erst bei
 * Bedarf. Einstellungen, Weiterlesen und Lesezeichen nur im Gerät (localStorage). Ohne JavaScript bleibt der Text voll
 * lesbar; die Leiste ist dann ausgeblendet.
 */
export function QuranLeser(props: LeserProps) {
  const { texte, ausgaben, rezitationen } = props;
  const t = texte.leser;
  const leiste = useRef<HTMLDivElement>(null);
  /** Der Vers im oberen Drittel des Fensters: gemerkt zum Weiterlesen, und beim Umschalten bleibt er an seinem Platz */
  const leseVers = useRef<HTMLElement | null>(null);
  // Gespeicherte Ansicht (Server und Hydrierung: keine), dazu die Wahl in dieser Sitzung
  const gespeichert = gueltig(
    useSyncExternalStore(abonniereSpeicher, liesEinstellungen, () => null),
    ausgaben,
  );
  const [eigene, setEigene] = useState<Einstellungen>({});
  const gewaehlt = eigene.modus ?? gespeichert.modus ?? 'beide';
  const tajwid = (eigene.tajwid ?? gespeichert.tajwid ?? 'an') === 'an';
  const groesse = eigene.groesse ?? gespeichert.groesse ?? 2;
  const ausgabe = eigene.ausgabe !== undefined ? eigene.ausgabe : (gespeichert.ausgabe ?? props.ausgabe);
  /** Ohne Übersetzung gibt es nur den arabischen Text: Die Wahl bleibt gespeichert, wirkt aber erst mit einer Ausgabe */
  const modus = ausgabe ? gewaehlt : 'beide';
  const [offen, setOffen] = useState(false);
  const [wort, setWort] = useState<WortZiel | null>(null);
  const [regel, setRegel] = useState<{ schluessel: string; wort: WortZiel } | null>(null);
  const [spielt, setSpielt] = useState<HTMLElement | null>(null);
  const [meldung, setMeldung] = useState('');
  const panelId = useId();
  const hinweisId = useId();

  /** Einstellung ändern: für diese Sitzung und im Gerät. */
  const setze = (neu: Einstellungen) => {
    setEigene((alt) => ({ ...alt, ...neu }));
    schreibe(SPEICHER.einstellungen, { modus: gewaehlt, tajwid: tajwid ? 'an' : 'aus', groesse, ausgabe, ...neu });
  };

  // Einhängen: Verse bedienbar machen, lange Suren nachsetzen, Weiterlesen merken
  useEffect(() => {
    const c = leiste.current?.closest<HTMLElement>('.leser');
    if (!c) return;
    c.classList.add('leser-bereit');
    for (const p of c.querySelectorAll<HTMLElement>('.vers-ar')) {
      p.tabIndex = 0;
      p.setAttribute('aria-describedby', hinweisId);
    }
    // Sehr lange Suren kommen als schlichter Text: Wörter und Tajwid nach dem ersten Zeichnen ergänzen
    if (c.querySelector('.vers-ar[data-roh]')) {
      const spaeter = window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 200));
      spaeter(() => void import('./anreichern').then(({ reichereAn }) => reichereAn(c, props.pfade.woerter)).catch(() => undefined));
    }

    const oeffne = (w: HTMLElement) => {
      const z = zielVon(w);
      if (!z) return;
      // Auch beim Antippen: aria-expanded nur an einem Element mit Rolle (wie beim Erreichen per Tastatur)
      w.setAttribute('role', 'button');
      w.setAttribute('aria-haspopup', 'dialog');
      w.setAttribute('aria-expanded', 'true');
      setWort(z);
    };
    const klick = (ev: MouseEvent) => {
      const w = (ev.target as Element).closest<HTMLElement>('.vers-ar [data-w]');
      if (w && c.contains(w)) oeffne(w);
    };
    const taste = (ev: KeyboardEvent) => {
      const ziel = ev.target as HTMLElement;
      const vers = ziel.closest<HTMLElement>('.vers-ar');
      if (!vers || !c.contains(vers)) return;
      const liste = [...vers.querySelectorAll<HTMLElement>('[data-w]')];
      if (!liste.length) return;
      const istWort = ziel.hasAttribute('data-w');
      const i = istWort ? liste.indexOf(ziel) : -1;
      let n: number | null = null;
      if (ev.key === 'ArrowLeft') n = istWort ? Math.min(i + 1, liste.length - 1) : 0;
      else if (ev.key === 'ArrowRight') n = istWort ? Math.max(i - 1, 0) : liste.length - 1;
      else if (ev.key === 'Home') n = 0;
      else if (ev.key === 'End') n = liste.length - 1;
      else if ((ev.key === 'Enter' || ev.key === ' ') && istWort) {
        ev.preventDefault();
        oeffne(ziel);
      } else if (ev.key === 'Enter') n = 0;
      else if (ev.key === 'Escape' && istWort) {
        ev.preventDefault();
        vers.focus();
      }
      if (n !== null) {
        ev.preventDefault();
        fokussiere(liste[n]);
      }
    };
    c.addEventListener('click', klick);
    c.addEventListener('keydown', taste);

    // Weiterlesen: der Vers im oberen Drittel des Fensters, gespeichert nach kurzer Ruhe
    let uhr: ReturnType<typeof setTimeout> | undefined;
    const beobachter = new IntersectionObserver(
      (eintraege) => {
        for (const ein of eintraege) if (ein.isIntersecting) leseVers.current = ein.target as HTMLElement;
        clearTimeout(uhr);
        uhr = setTimeout(() => {
          const aktuell = leseVers.current;
          const s = aktuell?.closest<HTMLElement>('[data-sure]')?.dataset.sure;
          if (aktuell && s)
            schreibe(SPEICHER.weiterlesen, { sure: Number(s), vers: Number(aktuell.dataset.v), cuz: props.cuz, zeit: Date.now() });
        }, 1500);
      },
      { rootMargin: '-15% 0px -60% 0px' },
    );
    for (const li of c.querySelectorAll('.vers')) beobachter.observe(li);
    const adresseLos = folgeAdresse(c);
    return () => {
      adresseLos();
      c.removeEventListener('click', klick);
      c.removeEventListener('keydown', taste);
      beobachter.disconnect();
      clearTimeout(uhr);
    };
  }, [hinweisId, props.cuz, props.pfade.woerter]);

  // Einstellungen am Behälter: das CSS setzt Lesemodus, Tajwid-Farben und Schriftgröße um. Dabei ändert sich der Satz der ganzen
  // Seite; der gelesene Vers bleibt stehen, wo er stand, und das Blatt blendet einmal weich auf
  useEffect(() => {
    const c = leiste.current?.closest<HTMLElement>('.leser');
    if (!c) return;
    const neu = { modus, tajwid: tajwid ? 'an' : 'aus', groesse: String(groesse) };
    const satz = c.dataset.modus !== neu.modus || c.dataset.groesse !== neu.groesse;
    const vers = satz && leseVers.current?.isConnected ? leseVers.current : null;
    const oben = vers?.getBoundingClientRect().top ?? 0;
    // Ist der Vers aus dem Bild gerollt (Seitenanfang, Quellen), gilt der Rollstand
    const halten = vers && oben > -window.innerHeight && oben < window.innerHeight && window.scrollY > 0;
    Object.assign(c.dataset, neu);
    if (!satz) return;
    if (halten) {
      const halte = () => window.scrollBy({ top: vers.getBoundingClientRect().top - oben, behavior: 'instant' });
      halte();
      requestAnimationFrame(halte);
    }
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      c.querySelector('.buch')?.animate({ opacity: [0.15, 1] }, { duration: 320, easing: 'ease-out' });
  }, [modus, tajwid, groesse]);

  // Andere Ausgabe: Text je Sure nachladen (eigener Chunk); `gezeigt` ist die Ausgabe, die gerade im Dokument steht
  const gezeigt = useRef(props.ausgabe);
  useEffect(() => {
    const c = leiste.current?.closest<HTMLElement>('.leser');
    if (!c || !ausgabe || ausgabe === gezeigt.current) return;
    let aktiv = true;
    void import('./ausgabe').then(({ setzeAusgabe }) =>
      setzeAusgabe(c, ausgabe, props.pfade.uebersetzung, texte, () => aktiv, setMeldung).then((ok) => {
        if (ok && aktiv) gezeigt.current = ausgabe;
      }),
    );
    return () => {
      aktiv = false;
    };
  }, [ausgabe, props.pfade.uebersetzung, texte]);

  const schliesseWort = () => {
    if (!wort) return;
    wort.el.removeAttribute('aria-expanded');
    fokussiere(wort.el);
    setWort(null);
  };

  /** Knopf der Nachtfassung (ADR 0056): nennt, was er tut; das Skript aus `LichtDerZeit` hört auf `data-nachtwahl` */
  const nachtwort = (
    <>
      <TagNacht aria-hidden className="nur-tags size-5" />
      <span className="nur-tags">{t.nacht}</span>
      <Sun aria-hidden className="nur-nachts size-5" />
      <span className="nur-nachts">{t.tag}</span>
    </>
  );
  const knopf =
    'inline-flex min-h-12 items-center gap-2 rounded-pill border-2 px-4 text-18 font-bold transition duration-(--dauer-rueckmeldung) druck';

  return (
    <div
      ref={leiste}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && offen) {
          setOffen(false);
          leiste.current?.querySelector<HTMLElement>('[aria-controls]')?.focus();
        }
      }}
      className="leser-leiste nur-mit-skript sticky top-0 z-(--ebene-kopf) bg-zypresse text-weiss"
    >
      <div
        role="group"
        aria-label={t.werkzeuge}
        className="mx-auto flex max-w-(--container-inhalt) items-center gap-2 px-4 py-2 md:px-8 xl:px-0"
      >
        <button
          type="button"
          aria-expanded={offen}
          aria-controls={panelId}
          onClick={() => setOffen(!offen)}
          className={`${knopf} outline-weiss ${offen ? 'border-weiss bg-weiss text-tinte' : 'border-weiss text-weiss hover:bg-weiss hover:text-tinte'}`}
        >
          <SlidersHorizontal aria-hidden className="size-5" />
          {t.ansicht}
          <ChevronDown aria-hidden className={`size-4 transition duration-(--dauer-rueckmeldung) ${offen ? 'rotate-180' : ''}`} />
        </button>
        <button
          type="button"
          aria-pressed={tajwid}
          onClick={() => setze({ tajwid: tajwid ? 'aus' : 'an' })}
          className={`${knopf} outline-weiss ${tajwid ? 'border-gold bg-gold text-tinte' : 'border-weiss text-weiss hover:bg-weiss hover:text-tinte'}`}
        >
          <Palette aria-hidden className="size-5" />
          {t.tajwid}
          {/* Zustand nicht nur über die Farbe (WCAG 1.4.1): an = Häkchen */}
          {tajwid ? <Check aria-hidden className="size-4" /> : null}
        </button>
        {/* Am Telefon steht „Nacht“ in der Ansicht: Neben „Abspielen“ passte die Leiste sonst nicht */}
        <button
          type="button"
          data-nachtwahl="um"
          className={`${knopf} border-weiss text-weiss outline-weiss hover:bg-weiss hover:text-tinte max-md:hidden`}
        >
          {nachtwort}
        </button>
        {rezitationen.length ? null : <span aria-hidden className="leiste-ort" />}
        {rezitationen.length ? (
          // Unter sm nur das Symbol (Name bleibt „Abspielen“): mit Ansicht und Tajwid passte die Leiste bei 390 px sonst
          // nicht in die Breite (Player-E2E, Z-16)
          <button
            type="button"
            onClick={() => setSpielt(leiste.current?.closest<HTMLElement>('.leser') ?? null)}
            className={`${knopf} border-koralle bg-koralle text-weiss outline-weiss hover:border-tinte hover:bg-tinte`}
          >
            <Play aria-hidden className="size-5" />
            <span className="max-sm:sr-only">{t.abspielen}</span>
          </button>
        ) : (
          <span className="inline-flex items-center gap-2 text-16 max-md:hidden">
            <Volume2 aria-hidden className="size-5 shrink-0" />
            {t.rezitationFolgt}
          </span>
        )}
      </div>
      <p id={hinweisId} hidden>
        {t.tastatur}
      </p>
      <p role="status" className="sr-only">
        {meldung}
      </p>

      {/* Rollt wie die Klappfelder im Kopf unter der Leiste hervor und wieder zurück; der Text darunter bleibt stehen */}
      <div id={panelId} hidden={!offen} className="klappblende absolute inset-x-0 top-full">
        <div className="leser-tafel klappbahn mx-auto max-h-[calc(100svh-5rem)] max-w-(--container-inhalt) overflow-y-auto bg-papier px-4 pt-2 pb-5 text-tinte shadow-s3 md:px-8">
          <div className="grid gap-8 pt-4 pb-3 md:grid-cols-3">
            <fieldset hidden={!ausgabe} className="flex flex-col gap-2 md:col-span-3">
              <legend className="mb-2 text-18 font-bold">{t.lesemodus}</legend>
              <div className="flex flex-wrap gap-2">
                {MODI.map((m) => (
                  <label
                    key={m}
                    className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-pill border-2 border-tinte bg-weiss px-4 text-18 has-checked:border-zypresse has-checked:bg-zypresse has-checked:font-bold has-checked:text-weiss has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-gruen-950"
                  >
                    <input
                      type="radio"
                      name={`${panelId}-modus`}
                      checked={modus === m}
                      onChange={() => setze({ modus: m })}
                      className="size-4 accent-gold"
                    />
                    {t.modus[m]}
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 md:col-span-3">
              <button type="button" data-nachtwahl="um" className={`${knopf} border-tinte hover:bg-tinte hover:text-weiss`}>
                {nachtwort}
              </button>
              <p className="max-w-text flex-1 basis-64 text-18 text-tinte-2">{t.nachtText}</p>
            </div>

            <>
              {ausgaben.length ? (
                <label className="flex min-w-0 flex-col gap-2 md:col-span-2">
                  <span className="text-18 font-bold">{t.ausgabe}</span>
                  <select
                    value={ausgabe ?? ''}
                    onChange={(e) => setze({ ausgabe: e.target.value })}
                    className="min-h-12 w-full rounded-md border-2 border-tinte bg-weiss px-3 text-18"
                  >
                    {ausgabe ? null : <option value="">{t.ausgabeKeine}</option>}
                    {ausgaben.map((a) => (
                      <option key={a.id} value={a.id}>
                        {`${a.titel} (${a.sprache.toUpperCase()})${a.ausstehend ? ` – ${t.ausstehend}` : ''}`}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
              <div role="group" aria-label={t.schrift} className="flex flex-wrap items-center gap-x-3 gap-y-2 md:self-end">
                <span className="text-18 font-bold md:w-full">{t.schrift}</span>
                <button
                  type="button"
                  aria-label={t.kleiner}
                  disabled={groesse <= 1}
                  onClick={() => setze({ groesse: groesse - 1 })}
                  className="inline-flex size-12 shrink-0 items-center justify-center rounded-pill border-2 border-tinte bg-weiss disabled:opacity-40"
                >
                  <Minus aria-hidden className="size-5" />
                </button>
                <span aria-hidden className="flex shrink-0 gap-1">
                  {[1, 2, 3, 4, 5].map((g) => (
                    <span key={g} className={`size-3 rounded-pill ${g <= groesse ? 'bg-zypresse' : 'bg-linie'}`} />
                  ))}
                </span>
                <button
                  type="button"
                  aria-label={t.groesser}
                  disabled={groesse >= 5}
                  onClick={() => setze({ groesse: groesse + 1 })}
                  className="inline-flex size-12 shrink-0 items-center justify-center rounded-pill border-2 border-tinte bg-weiss disabled:opacity-40"
                >
                  <Plus aria-hidden className="size-5" />
                </button>
              </div>
            </>

            <div className="flex flex-col gap-2 md:col-span-3">
              <h2 className="font-text text-18 font-bold">{t.legende}</h2>
              <ul className="grid grid-cols-2 gap-x-4 gap-y-3 md:grid-cols-3">
                {TAJWID_FAMILIEN.map((f) => (
                  <li key={f} className="flex flex-col items-start gap-y-1 text-18">
                    {/* Der Name trägt die Linie seiner Familie selbst, wie auf der Tajwid-Seite */}
                    <span className={`tj tj-${f} font-bold`}>{texte.familien[f]}</span>
                    <span className="text-tinte-2">{texte.muster[f]}</span>
                  </li>
                ))}
              </ul>
              <a href={props.pfade.tajwid} className="inline-flex min-h-12 items-center self-start text-18 font-bold">
                {t.legendeLink}
              </a>
            </div>
            <div className="flex flex-col gap-2 md:col-span-3">
              <h2 className="font-text text-18 font-bold">{texte.offline.titel}</h2>
              {offen ? (
                <Suspense fallback={null}>
                  <OfflineSpeichern
                    texte={texte.offline}
                    pfade={props.pfade}
                    ausgabe={ausgabe}
                    htmlAusgabe={props.ausgabe}
                    rezitationen={rezitationen}
                    behaelter={() => leiste.current?.closest<HTMLElement>('.leser') ?? null}
                  />
                </Suspense>
              ) : null}
            </div>
            {rezitationen.length ? null : (
              <p className="inline-flex items-center gap-2 text-16 text-tinte-2 md:hidden">
                <Volume2 aria-hidden className="size-5 shrink-0 text-gruen-700" />
                {t.rezitationFolgt}
              </p>
            )}
          </div>
        </div>
      </div>

      <Suspense fallback={null}>
        {wort ? (
          <Wortkarte
            ziel={wort}
            texte={texte}
            sprache={props.sprache}
            pfadWoerter={props.pfade.woerter}
            onSchliessen={schliesseWort}
            onRegel={(schluessel) => {
              wort.el.removeAttribute('aria-expanded');
              setWort(null);
              setRegel({ schluessel, wort });
            }}
            onLesezeichen={() => {
              schreibe(SPEICHER.lesezeichen, { sure: wort.sure, vers: wort.vers, cuz: props.cuz, zeit: Date.now() });
              setMeldung(fuelle(t.lesezeichenGesetzt, { nr: wort.vers }));
            }}
          />
        ) : null}
        {regel ? (
          <TajwidLeiste
            schluessel={regel.schluessel}
            wort={regel.wort}
            texte={texte}
            sprache={props.sprache}
            pfadWoerter={props.pfade.woerter}
            pfadTajwid={props.pfade.tajwid}
            onSchliessen={() => {
              fokussiere(regel.wort.el);
              setRegel(null);
            }}
          />
        ) : null}
        {spielt ? (
          <Player
            rezitationen={rezitationen}
            texte={texte}
            pfadZeiten={props.pfade.zeiten}
            behaelter={spielt}
            onSchliessen={() => setSpielt(null)}
          />
        ) : null}
      </Suspense>
    </div>
  );
}
