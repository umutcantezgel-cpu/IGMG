'use client';
'use no memo';

import { Check, ChevronDown, House, LogIn, Menu, Search, X } from 'lucide-react';
import NextLink from 'next/link';
import { type CSSProperties, type KeyboardEvent, type MouseEvent, type ReactNode, useLayoutEffect, useRef, useState } from 'react';
import { klassen } from '@/lib/klassen';
import type { Bereich, Menue } from '../navigation';
import { menueGlasur } from './glasur';
import type { SprachEintrag } from './Sprachwahl';

type Texte = {
  menue: string;
  menueOeffnen: string;
  menueSchliessen: string;
  navigation: string;
  spracheGruppe: string;
  mobilNavigation: string;
  suche: string;
  suchePlatzhalter: string;
  anmelden: string;
  aktuelleSeite: string;
};

/** Angemeldetes Konto (nur Konto-Seiten, X-1): Texte, Adresse und das Abmelden-Formular kommen fertig vom Server. */
type MobilKonto = {
  initiale: string;
  vorname: string;
  meinBereichHref: string;
  angemeldetAls: string;
  meinBereich: string;
  abmelden: ReactNode;
};

/** Ziel auf der ersten Ebene (`Header`) */
type Direktweg = { schluessel: string; label: string; href: string };

const MENUE = 'mobil-menue';
/** Der Browser öffnet und schließt die Schublade selbst, solange dieses Programm noch unterwegs ist (React kennt die Attribute noch nicht) */
const befehl = (command: 'show-modal' | 'close') => ({ command, commandfor: MENUE });

/**
 * Telefonmenü (unter 1240 px) nach design/Header.dc.html: Schublade von rechts als natives <dialog>.
 * Escape und inerter Seitenkörper kommen vom Browser (modaler Dialog); Tab und Umschalt+Tab laufen im Menü im Kreis
 * (F-18: ohne das verlässt der Fokus nach dem letzten Ziel das Dokument); Schließen gibt den Fokus an den Menü-Knopf
 * zurück. Öffnen (B-03, K-07): zwei Türflügel gleiten auseinander, dahinter treten die vier Gruppen gestaffelt
 * auf; Schließen: Die Flügel laufen wieder zusammen (`kopfzeile.css`).
 * Zuoberst stehen die vier Wege, für die die meisten kommen (Startseite, Gebetszeiten, Veranstaltungen, Kontakt); in den Bereichen
 * darunter kommen sie nicht noch einmal vor. Ganz unten: ob die Moschee gerade offen ist, dann „Anmelden“ (Welle 21).
 * Bereiche sind Überschriften (h3) mit Aufklapp-Knopf; immer nur einer ist offen. Sein Kopf rollt an den oberen Rand und haftet
 * dort, damit die Unterpunkte auch auf einem Telefon mit 640 px Höhe zu sehen sind.
 * Das Suchfeld öffnet das Suchfenster des Kopfs (`Suchfenster`); dazu geht das Menü zu, weil ein modaler Dialog alles andere sperrt.
 * Mit `konto` (Konto-Seiten) steht oben eine Kontokarte („Angemeldet als …“, Mein Bereich, Abmelden) statt „Anmelden“ unten.
 */
export function MobilMenue({
  menues,
  direkt,
  anmeldenHref,
  konto,
  aktiv,
  aktuell,
  sprache,
  sprachen,
  texte,
  vorabladen = true,
  schmuck,
  nacht,
  moschee,
}: {
  menues: Menue[];
  direkt: Direktweg[];
  /** Konto-Anmeldung (Funktion `konten` an) oder Verwaltungsanmeldung */
  anmeldenHref: string;
  konto?: MobilKonto;
  aktiv: Bereich;
  aktuell: string;
  sprache: string;
  sprachen: SprachEintrag[];
  texte: Texte;
  /** false im Lernbereich: Die Website liegt dort in einem anderen Wurzel-Layout – Vorabladen brächte nur Anfragen */
  vorabladen?: boolean;
  /** Fliesenhimmel am unteren Rand und Türflügel, vom Server gerendert (kein Client-Code) */
  schmuck?: ReactNode;
  /** Schalter der Nachtfassung (`Nachtschalter`), vom Server gerendert */
  nacht?: ReactNode;
  /** Zeile „Fatih-Moschee Wetzlar, jetzt geöffnet“ (`gebetszeiten/MoscheeOffen`), vom Server gerendert */
  moschee?: ReactNode;
}) {
  const prefetch = vorabladen ? undefined : false;
  const dialog = useRef<HTMLDialogElement>(null);
  const obenAktuell = direkt.some((d) => d.schluessel === aktuell);
  const [offen, setOffen] = useState<string | null>(obenAktuell ? null : aktiv);
  const rolle = useRef<HTMLDivElement>(null);
  /** Angetippter Bereich und seine Lage davor: Klappt darüber ein anderer zu, bleibt er unter dem Finger */
  const halt = useRef<{ fach: Element; oben: number } | null>(null);
  const schliessen = () => dialog.current?.close();
  const suchen = () => {
    schliessen();
    document.getElementById('suchfenster')?.showPopover();
  };
  const schalteUm = (schluessel: string, knopf: HTMLElement) => {
    const fach = knopf.closest('li');
    if (fach) halt.current = { fach, oben: fach.getBoundingClientRect().top };
    setOffen((o) => (o === schluessel ? null : schluessel));
  };
  useLayoutEffect(() => {
    const flaeche = rolle.current;
    const h = halt.current;
    halt.current = null;
    if (!flaeche || !h) return;
    const lage = h.fach.getBoundingClientRect().top;
    flaeche.scrollBy({ top: lage - h.oben, behavior: 'instant' });
    if (!offen) return;
    const weg = h.fach.getBoundingClientRect().top - flaeche.getBoundingClientRect().top;
    const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
    flaeche.scrollBy({ top: weg, behavior: ruhig ? 'instant' : 'smooth' });
  }, [offen]);
  /**
   * Erst das gedrückte Bild des Knopfs zeichnen, dann öffnen (INP, Z-08): showModal() macht die übrige Seite inert und
   * berechnet dafür die Stile des ganzen Dokuments synchron neu (≈ 100 ms bei 4× gedrosselter CPU, Spur in
   * protokolle/C3-menue-inp.md). Das Menü steht ein Bild später; Modalität, Fokus und Escape bleiben beim Browser.
   */
  const oeffnen = (e: MouseEvent) => {
    e.preventDefault();
    requestAnimationFrame(() =>
      setTimeout(() => {
        const d = dialog.current;
        if (d && !d.open) d.showModal();
      }, 0),
    );
  };
  /** F-18: Fokus bleibt im Menü – vom letzten sichtbaren Ziel zurück zum ersten und umgekehrt. */
  const fokusImKreis = (e: KeyboardEvent<HTMLDialogElement>) => {
    if (e.key !== 'Tab' || !dialog.current) return;
    const ziele = [...dialog.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')].filter(
      (el) => el.getClientRects().length > 0,
    );
    const erstes = ziele[0];
    const letztes = ziele.at(-1);
    if (!erstes || !letztes) return;
    if (e.shiftKey && document.activeElement === erstes) {
      e.preventDefault();
      letztes.focus();
    } else if (!e.shiftKey && document.activeElement === letztes) {
      e.preventDefault();
      erstes.focus();
    }
  };
  const gruppe = (i: number) => ({ '--i': i }) as CSSProperties;
  const haken = (an: boolean) =>
    an ? (
      <span className="flex">
        <Check aria-hidden className="size-5" />
        <span className="sr-only">{texte.aktuelleSeite}</span>
      </span>
    ) : null;
  const zeile = (an: boolean) =>
    `flex min-h-14 items-center justify-between gap-3 font-display text-30 leading-tight font-semibold tracking-titel text-licht-text no-underline outline-licht-text transition duration-(--dauer-rueckmeldung) hover:text-licht-text ${an ? 'underline decoration-licht-linie decoration-3 underline-offset-8' : ''}`;

  return (
    <div className="menu:hidden">
      <button
        id="menue-knopf"
        type="button"
        {...befehl('show-modal')}
        aria-haspopup="dialog"
        aria-label={texte.menueOeffnen}
        onClick={oeffnen}
        // Unter 640 px nur das Zeichen (Platz für die Lupe); das Wort steht dort in der Daumenleiste
        className="menue-knopf inline-flex min-h-12 min-w-12 shrink-0 druck cursor-pointer items-center justify-center gap-2 rounded-pill border border-licht-text/40 text-18 font-bold text-licht-text outline-licht-text transition duration-(--dauer-rueckmeldung) hover:bg-licht-text hover:text-licht-1 sm:px-4"
      >
        <Menu aria-hidden className="size-6" />
        <span aria-hidden className="max-sm:hidden">
          {texte.menue}
        </span>
      </button>
      <dialog
        ref={dialog}
        id={MENUE}
        aria-labelledby="mobil-menue-titel"
        onKeyDown={fokusImKreis}
        onClick={(e) => {
          // Neben die Schublade getippt oder auf den Weg zur Moschee (vom Server gerendert, ohne eigenes `onClick`)
          if (e.target === dialog.current || (e.target as Element).closest('.menue-moschee a')) schliessen();
        }}
        className="schublade m-0 ml-auto h-dvh max-h-dvh w-full max-w-130 p-0 text-licht-text shadow-s3 outline-licht-text buehne-himmel backdrop:bg-tinte/60"
      >
        {/* Schmuck vom Server (Header): Fliesenhimmel am unteren Rand */}
        {schmuck}
        <div className="relative flex h-full flex-col">
          <div className="flex items-center gap-2 px-4 pt-3 pb-3 sm:px-6">
            <h2 id="mobil-menue-titel" className="sr-only">
              {texte.navigation}
            </h2>
            <div role="group" aria-labelledby="mobil-sprache" className="mr-auto flex rounded-lg border border-licht-text/40 p-0.5">
              <span id="mobil-sprache" className="sr-only">
                {texte.spracheGruppe}
              </span>
              {sprachen.map((s) => {
                const an = s.code === sprache;
                return (
                  <NextLink
                    key={s.code}
                    href={s.href}
                    prefetch={false}
                    lang={s.code}
                    hrefLang={s.code}
                    aria-current={an ? 'true' : undefined}
                    onClick={(e) => {
                      if (an && !e.ctrlKey && !e.metaKey && !e.shiftKey) e.preventDefault();
                      schliessen();
                    }}
                    className={klassen(
                      'grid min-h-12 min-w-13 druck place-items-center rounded-md text-18 font-bold no-underline outline-licht-text transition duration-(--dauer-rueckmeldung)',
                      an ? 'bg-licht-text text-licht-1 hover:text-licht-1' : 'text-licht-text hover:bg-licht-text/15 hover:text-licht-text',
                    )}
                  >
                    <span>
                      {s.kurz}
                      <span className="sr-only"> {s.name}</span>
                    </span>
                  </NextLink>
                );
              })}
            </div>
            {nacht}
            <button
              type="button"
              {...befehl('close')}
              aria-label={texte.menueSchliessen}
              onClick={schliessen}
              className="flex size-12 shrink-0 druck cursor-pointer items-center justify-center rounded-pill border border-licht-text/40 outline-licht-text transition duration-(--dauer-rueckmeldung) hover:bg-licht-text hover:text-licht-1"
            >
              <X aria-hidden className="size-6" />
            </button>
          </div>
          <div ref={rolle} className="menue-rolle flex flex-1 flex-col gap-4 overflow-y-auto px-4 pb-8 sm:px-6">
            {konto ? (
              <div className="schublade-gruppe flex flex-col rounded-lg border border-licht-text/25 p-2" style={gruppe(0)}>
                <div className="flex items-center gap-3 border-b border-licht-text/25 px-3 pt-2 pb-3">
                  <span
                    aria-hidden
                    className="flex size-12 shrink-0 items-center justify-center rounded-pill bg-licht-knopf font-display text-24 leading-none text-licht-knopf-text"
                  >
                    {konto.initiale}
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="text-16 text-licht-text-2">{konto.angemeldetAls}</span>
                    <span className="truncate text-20 font-bold">{konto.vorname}</span>
                  </span>
                </div>
                <ul className="flex flex-col gap-1 pt-2">
                  <li>
                    <NextLink
                      href={konto.meinBereichHref}
                      prefetch={false}
                      onClick={schliessen}
                      className="flex min-h-12 items-center gap-3 rounded-md px-3 text-18 font-bold text-licht-text no-underline outline-licht-text transition duration-(--dauer-rueckmeldung) hover:bg-licht-text/15 hover:text-licht-text"
                    >
                      <House aria-hidden className="size-5 shrink-0" />
                      {konto.meinBereich}
                    </NextLink>
                  </li>
                  <li>{konto.abmelden}</li>
                </ul>
              </div>
            ) : null}
            <button
              type="button"
              onClick={suchen}
              style={gruppe(0)}
              className="schublade-gruppe menue-suche flex min-h-14 w-full shrink-0 druck cursor-pointer items-center gap-3 px-4 text-left text-20 text-tinte-2 outline-licht-text"
            >
              <Search aria-hidden className="size-6 shrink-0 text-tinte" />
              <span className="sr-only">{texte.suche}: </span>
              {texte.suchePlatzhalter}
            </button>
            <nav aria-label={texte.mobilNavigation} className="flex flex-col gap-4">
              <ul className="schublade-gruppe flex flex-col gap-1" style={gruppe(1)}>
                {direkt.map((d) => {
                  const hier = aktuell === d.schluessel;
                  return (
                    <li key={d.schluessel}>
                      <NextLink
                        href={d.href}
                        prefetch={prefetch}
                        onClick={schliessen}
                        aria-current={hier ? 'page' : undefined}
                        className={zeile(hier)}
                      >
                        <span data-titelwort>{d.label}</span>
                        {haken(hier)}
                      </NextLink>
                    </li>
                  );
                })}
              </ul>
              <ul className="schublade-gruppe flex flex-col border-t border-licht-text/25" style={gruppe(2)}>
                {menues.map((m) => {
                  const auf = offen === m.schluessel;
                  const hier = !obenAktuell && aktiv === m.schluessel;
                  const punkte = m.punkte.filter((p) => !direkt.some((d) => d.href === p.href));
                  if (!punkte.length) return null;
                  return (
                    <li
                      key={m.schluessel}
                      data-offen={auf ? '' : undefined}
                      className={klassen('menue-fach', auf && menueGlasur(m.schluessel))}
                    >
                      <h3 className="menue-kopf">
                        <button
                          type="button"
                          aria-expanded={auf}
                          aria-controls={`mobil-${m.schluessel}`}
                          onClick={(e) => schalteUm(m.schluessel, e.currentTarget)}
                          className="flex min-h-16 w-full cursor-pointer items-center justify-between gap-3 text-left font-display text-30 leading-tight font-semibold tracking-titel -outline-offset-4 outline-current"
                        >
                          <span className={hier ? 'menue-hier underline decoration-3 underline-offset-8' : undefined}>{m.label}</span>
                          <ChevronDown aria-hidden className="menue-pfeil size-6 shrink-0" />
                        </button>
                      </h3>
                      <ul
                        id={`mobil-${m.schluessel}`}
                        hidden={!auf}
                        className="relative isolate flex flex-col px-1 pt-1 pb-34 outline-weiss sm:px-3"
                      >
                        {punkte.map((p, i) => {
                          const istAktuell = aktuell === p.schluessel;
                          return (
                            <li key={p.schluessel} className="menue-punkt" style={gruppe(i)}>
                              <NextLink
                                href={p.href}
                                prefetch={prefetch}
                                onClick={schliessen}
                                aria-current={istAktuell ? 'page' : undefined}
                                className={`flex min-h-12 items-center gap-3 rounded-md px-3 py-2 text-20 text-weiss no-underline outline-weiss transition duration-(--dauer-rueckmeldung) hover:bg-weiss/15 hover:text-weiss ${istAktuell ? 'bg-weiss/15 font-bold' : ''}`}
                              >
                                {p.logoBild ? (
                                  // Attribute wie next/image, auf dem Server berechnet (Header.tsx): kein Bild-JavaScript
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img {...p.logoBild} alt="" className="size-8 shrink-0 rounded-sm bg-weiss p-0.5" />
                                ) : null}
                                <span className="flex-1">
                                  <span data-titelwort>{p.label}</span>
                                </span>
                                {haken(istAktuell)}
                              </NextLink>
                            </li>
                          );
                        })}
                        {/* Szene des Bereichs wie im Klappfeld am Desktop; lazy, erst mit der geöffneten Gruppe geholt. Sie kommt zuletzt */}
                        <li aria-hidden style={gruppe(punkte.length + 4)} className="menue-punkt absolute right-0 bottom-0 -z-10 w-48">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={`/gestaltung/menue-${m.schluessel}.svg`}
                            alt=""
                            width={640}
                            height={480}
                            loading="lazy"
                            className="h-auto w-full"
                          />
                        </li>
                      </ul>
                    </li>
                  );
                })}
              </ul>
            </nav>
            {moschee ? (
              <div className="schublade-gruppe menue-moschee mt-auto" style={gruppe(3)}>
                {moschee}
              </div>
            ) : null}
            {konto ? null : (
              <NextLink
                href={anmeldenHref}
                prefetch={false}
                style={gruppe(4)}
                className="schublade-gruppe inline-flex min-h-12 shrink-0 druck items-center justify-center gap-2 rounded-pill border-2 border-licht-text/50 px-6 text-18 font-bold text-licht-text no-underline outline-licht-text transition duration-(--dauer-rueckmeldung) hover:border-licht-text hover:text-licht-text"
              >
                <LogIn aria-hidden className="size-5" />
                {texte.anmelden}
              </NextLink>
            )}
          </div>
        </div>
      </dialog>
    </div>
  );
}
