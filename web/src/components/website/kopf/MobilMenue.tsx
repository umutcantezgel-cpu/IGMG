'use client';

import { Check, ChevronDown, ChevronUp, House, LogIn, Menu, X } from 'lucide-react';
import NextLink from 'next/link';
import { type CSSProperties, type KeyboardEvent, type ReactNode, useRef, useState } from 'react';
import type { Bereich, Menue } from '../navigation';
import { menueGlasur } from './glasur';
import type { SprachEintrag } from './Sprachwahl';

type Texte = {
  menue: string;
  menueOeffnen: string;
  menueSchliessen: string;
  navigation: string;
  entdecken: string;
  spracheGruppe: string;
  mobilNavigation: string;
  startseite: string;
  gebetszeiten: string;
  suche: string;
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

/**
 * Telefonmenü (unter 1240 px) nach design/Header.dc.html: Schublade von rechts als natives <dialog>.
 * Escape und inerter Seitenkörper kommen vom Browser (modaler Dialog); Tab und Umschalt+Tab laufen im Menü im Kreis
 * (F-18: ohne das verlässt der Fokus nach dem letzten Ziel das Dokument); Schließen gibt den Fokus an den Menü-Knopf
 * zurück. Öffnen (B-03, K-07): zwei Türflügel gleiten auseinander, dahinter treten die vier Gruppen gestaffelt
 * auf; Aufklapper mit `tritt-auf`; Schließen ohne Animation. Bereiche sind Überschriften (h3) mit Aufklapp-Knopf.
 * Mit `konto` (Konto-Seiten) steht oben eine Kontokarte („Angemeldet als …“, Mein Bereich, Abmelden) statt „Anmelden“ unten.
 */
export function MobilMenue({
  menues,
  startHref,
  gebetszeitenHref,
  sucheHref,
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
}: {
  menues: Menue[];
  startHref: string;
  gebetszeitenHref: string;
  /** Suche: unter 640 px nicht in der Kopfzeile (Platz), deshalb hier */
  sucheHref: string;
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
}) {
  const prefetch = vorabladen ? undefined : false;
  const dialog = useRef<HTMLDialogElement>(null);
  const [offen, setOffen] = useState<Record<string, boolean>>({ [aktiv]: true });
  const schliessen = () => dialog.current?.close();
  /**
   * Erst das gedrückte Bild des Knopfs zeichnen, dann öffnen (INP, Z-08): showModal() macht die übrige Seite inert und
   * berechnet dafür die Stile des ganzen Dokuments synchron neu (≈ 100 ms bei 4× gedrosselter CPU, Spur in
   * protokolle/C3-menue-inp.md). Das Menü steht ein Bild später; Modalität, Fokus und Escape bleiben beim Browser.
   */
  const oeffnen = () =>
    requestAnimationFrame(() =>
      setTimeout(() => {
        const d = dialog.current;
        if (d && !d.open) d.showModal();
      }, 0),
    );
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
        aria-haspopup="dialog"
        aria-label={texte.menueOeffnen}
        onClick={oeffnen}
        className="inline-flex min-h-12 shrink-0 druck cursor-pointer items-center gap-2 rounded-pill border border-licht-text/40 px-4 text-18 font-bold text-licht-text outline-licht-text transition duration-(--dauer-rueckmeldung) hover:bg-licht-text hover:text-licht-1 max-[23.5rem]:px-3"
      >
        <Menu aria-hidden className="size-6" />
        <span aria-hidden className="max-[22rem]:hidden">
          {texte.menue}
        </span>
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="mobil-menue-titel"
        onKeyDown={fokusImKreis}
        onClick={(e) => {
          if (e.target === dialog.current) schliessen();
        }}
        className="schublade m-0 ml-auto h-dvh max-h-dvh w-full max-w-130 p-0 text-licht-text shadow-s3 outline-licht-text buehne-himmel backdrop:bg-tinte/60"
      >
        {/* Schmuck vom Server (Header): Fliesenhimmel am unteren Rand */}
        {schmuck}
        <div className="relative flex h-full flex-col">
          <div className="flex items-center justify-between gap-4 px-6 pt-4 pb-2">
            <div className="flex flex-col gap-0.5">
              <h2 id="mobil-menue-titel" className="text-24 leading-tight font-semibold">
                {texte.navigation}
              </h2>
              <p className="text-16 text-licht-text-2">{texte.entdecken}</p>
            </div>
            <span className="ml-auto">{nacht}</span>
            <button
              type="button"
              aria-label={texte.menueSchliessen}
              onClick={schliessen}
              className="flex size-12 shrink-0 druck cursor-pointer items-center justify-center rounded-pill border border-licht-text/40 outline-licht-text transition duration-(--dauer-rueckmeldung) hover:bg-licht-text hover:text-licht-1"
            >
              <X aria-hidden className="size-6" />
            </button>
          </div>
          <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-6 pt-4 pb-8">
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
            <div role="group" aria-labelledby="mobil-sprache" className="schublade-gruppe flex flex-col gap-2" style={gruppe(0)}>
              <span id="mobil-sprache" className="text-16 font-bold text-licht-text-2">
                {texte.spracheGruppe}
              </span>
              <div className="grid grid-cols-3 gap-2">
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
                      className={`flex min-h-14 druck flex-col items-center justify-center rounded-lg border px-1 py-1.5 text-16 leading-tight font-bold no-underline outline-licht-text transition duration-(--dauer-rueckmeldung) ${an ? 'border-licht-text bg-licht-text text-licht-1 hover:text-licht-1' : 'border-licht-text/40 text-licht-text hover:border-licht-text hover:text-licht-text'}`}
                    >
                      <span>{s.kurz}</span>
                      <span className="font-normal">{s.name}</span>
                    </NextLink>
                  );
                })}
              </div>
            </div>
            <nav aria-label={texte.mobilNavigation} className="flex flex-col gap-4">
              <ul className="schublade-gruppe flex flex-col gap-1" style={gruppe(1)}>
                <li>
                  <NextLink
                    href={startHref}
                    prefetch={prefetch}
                    onClick={schliessen}
                    aria-current={aktuell === 'startseite' ? 'page' : undefined}
                    className={zeile(aktuell === 'startseite')}
                  >
                    {texte.startseite}
                    {haken(aktuell === 'startseite')}
                  </NextLink>
                </li>
                <li>
                  <NextLink
                    href={gebetszeitenHref}
                    prefetch={prefetch}
                    onClick={schliessen}
                    aria-current={aktuell === 'gebetszeiten' ? 'page' : undefined}
                    className={zeile(aktuell === 'gebetszeiten')}
                  >
                    {texte.gebetszeiten}
                    {haken(aktuell === 'gebetszeiten')}
                  </NextLink>
                </li>
                <li className="sm:hidden">
                  <NextLink
                    href={sucheHref}
                    prefetch={false}
                    onClick={schliessen}
                    aria-current={aktuell === 'suche' ? 'page' : undefined}
                    className={zeile(aktuell === 'suche')}
                  >
                    {texte.suche}
                    {haken(aktuell === 'suche')}
                  </NextLink>
                </li>
              </ul>
              <ul className="schublade-gruppe flex flex-col border-t border-licht-text/25 pt-4" style={gruppe(2)}>
                {menues.map((m) => {
                  const auf = Boolean(offen[m.schluessel]);
                  const hier = aktiv === m.schluessel;
                  return (
                    <li key={m.schluessel}>
                      <h3 className="border-b border-licht-text/25">
                        <button
                          type="button"
                          aria-expanded={auf}
                          aria-controls={`mobil-${m.schluessel}`}
                          onClick={() => setOffen((o) => ({ ...o, [m.schluessel]: !auf }))}
                          className={`flex min-h-16 w-full cursor-pointer items-center justify-between gap-3 text-left font-display text-30 leading-tight font-semibold tracking-titel outline-licht-text ${hier ? 'underline decoration-licht-linie decoration-3 underline-offset-8' : ''}`}
                        >
                          <span>{m.label}</span>
                          {auf ? <ChevronUp aria-hidden className="size-5" /> : <ChevronDown aria-hidden className="size-5" />}
                        </button>
                      </h3>
                      <ul
                        id={`mobil-${m.schluessel}`}
                        hidden={!auf}
                        className={`tritt-auf relative isolate -mx-6 flex flex-col px-3 pt-3 pb-34 outline-weiss ${menueGlasur(m.schluessel)}`}
                      >
                        {m.punkte.map((p) => {
                          const istAktuell = aktuell === p.schluessel;
                          return (
                            <li key={p.schluessel}>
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
                                <span className="flex-1">{p.label}</span>
                                {haken(istAktuell)}
                              </NextLink>
                            </li>
                          );
                        })}
                        {/* Szene des Bereichs wie im Klappfeld am Desktop; lazy, erst mit der geöffneten Gruppe geholt */}
                        <li aria-hidden className="absolute right-0 bottom-0 -z-10 w-48">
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
            {konto ? null : (
              <NextLink
                href={anmeldenHref}
                prefetch={false}
                style={gruppe(3)}
                className="schublade-gruppe inline-flex min-h-14 druck items-center justify-center gap-2 rounded-pill bg-licht-knopf px-6 text-20 font-bold text-licht-knopf-text no-underline outline-licht-text transition duration-(--dauer-rueckmeldung) hover:text-licht-knopf-text hover:opacity-90"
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
