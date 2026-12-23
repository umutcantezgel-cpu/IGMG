'use client';

import { ChevronDown, ExternalLink, Search } from 'lucide-react';
import { Fragment, type ReactNode, useDeferredValue, useEffect, useRef, useState } from 'react';
import NextLink from 'next/link';
import { usePathname } from 'next/navigation';
import { Nachtschalter } from '@/components/website/Nachtschalter';
import { Gitter } from '@/components/website/ornament/Gitter';
import { cn } from '@/lib/utils';
import { useMenue } from './MenueZustand';
import { type Fach, HANDLUNGS_MODULE, type ModulIcon, type ModulSchluessel, modulZu } from './module';
import { FACHPLATTE, MODUL_SYMBOLE } from './symbole';

const EINTRAG =
  'flex min-h-12 items-center gap-3 rounded-pill px-3 font-bold no-underline transition duration-(--dauer-rueckmeldung) druck';
const RUHE = 'text-tinte hover:bg-gruen-100 hover:text-tinte';

export type SeitenleistenEintrag = {
  schluessel: ModulSchluessel;
  label: string;
  pfad: string;
  icon: ModulIcon;
  fach?: Fach;
  zaehler?: number;
  zaehlerLabel?: string;
};

/** Ein Fach der Leiste; `bild` ist die Zeichnung aus `ornament/Dinge`, fertig vom Server. Leere Fächer zeigen die Leisten nicht. */
export type Fachangabe = { schluessel: Fach; name: string; kurz: string; bild: ReactNode; eintraege: SeitenleistenEintrag[] };

const istVorgang = (e: SeitenleistenEintrag) => (HANDLUNGS_MODULE as readonly string[]).includes(e.schluessel);
/** Einträge eines Fachs, in denen Arbeit wartet */
export const wartende = (liste: SeitenleistenEintrag[]) => liste.filter((e) => istVorgang(e) && (e.zaehler ?? 0) > 0);

/**
 * Seitenleiste der Verwaltung: Übersicht und Gemeinde im Blick zuerst, darunter sechs Fächer wie in einem Schrank – jedes mit
 * seiner Zeichnung, offen ist nur das Fach der laufenden Seite. Ein Griff öffnet ein anderes und schließt dieses; nach dem
 * Seitenwechsel gilt wieder das aktuelle. Am Telefon liegen die Fächer als Platten in zwei Spalten, die Suche steht darüber.
 * Dort ist die Leiste nur sichtbar, wenn der Menüknopf der Kopfzeile sie geöffnet hat (aria-expanded am Knopf). Dazwischen
 * führt die `Familienleiste`. Aktiver Eintrag mit aria-current="page". Zähler nur mit Bedeutung: ab 1 und nie bei 0.
 */
export function Seitenleiste({
  oben,
  faecher,
  texte,
}: {
  oben: SeitenleistenEintrag[];
  faecher: Fachangabe[];
  texte: { navName: string; zurWebsite: string; nacht: string; tag: string; suche: string };
}) {
  const pfad = usePathname();
  const { offen, setOffen, sprungwand } = useMenue();
  // INP: Der Knopf zeigt den neuen Zustand sofort; die Navigation erscheint im nächsten, unterbrechbaren Durchlauf.
  const sichtbar = useDeferredValue(offen);
  const navRef = useRef<HTMLDivElement>(null);
  // Randverlauf oben/unten, solange dort weitere Einträge liegen (X-3): die Leiste wirkt sonst unten abgeschnitten
  const [rand, setRand] = useState({ oben: false, unten: false });
  useEffect(() => {
    const k = navRef.current;
    if (!k) return;
    const pruefe = () =>
      setRand((alt) => {
        const neu = { oben: k.scrollTop > 2, unten: k.scrollTop + k.clientHeight < k.scrollHeight - 2 };
        return neu.oben === alt.oben && neu.unten === alt.unten ? alt : neu;
      });
    pruefe();
    k.addEventListener('scroll', pruefe, { passive: true });
    const beobachter = new ResizeObserver(pruefe);
    beobachter.observe(k);
    // Ein geöffnetes Fach verlängert den Inhalt, nicht den Kasten
    if (k.firstElementChild) beobachter.observe(k.firstElementChild);
    return () => {
      k.removeEventListener('scroll', pruefe);
      beobachter.disconnect();
    };
  }, []);
  const hier = modulZu(pfad)?.fach;
  // Von Hand geöffnetes (oder geschlossenes) Fach, nur bis zum nächsten Seitenwechsel
  const [wahl, setWahl] = useState<{ pfad: string; fach: Fach | undefined }>();
  const offenesFach = wahl?.pfad === pfad ? wahl.fach : hier;
  const aktiv = (p: string) => (p === '/verwaltung' ? pfad === p : pfad === p || pfad.startsWith(`${p}/`));
  // Ab 1240 px scrollt die Leiste bei kurzen Fenstern. Liegt der aktive Eintrag außerhalb, rückt er ohne Bewegung in die Mitte.
  useEffect(() => {
    const k = navRef.current;
    const a = k?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!k || !a?.offsetParent || k.scrollHeight <= k.clientHeight) return;
    const kasten = k.getBoundingClientRect();
    const eintrag = a.getBoundingClientRect();
    // 72 px Abstand: Unter dem Randverlauf gilt der Eintrag nicht als sichtbar
    if (eintrag.top >= kasten.top && eintrag.bottom <= kasten.bottom - 72) return;
    const oben = eintrag.top - kasten.top + k.scrollTop;
    k.scrollTop = oben - (k.clientHeight - a.offsetHeight) / 2;
  }, [pfad]);
  const schliessen = () => setOffen(false);
  const volle = faecher.filter((x) => x.eintraege.length > 0);

  const zeile = (e: SeitenleistenEintrag) => {
    const Icon = MODUL_SYMBOLE[e.icon];
    const istAktiv = aktiv(e.pfad);
    const zeigtZaehler = e.zaehler !== undefined && e.zaehler > 0;
    return (
      <li key={e.schluessel}>
        <NextLink
          href={e.pfad}
          aria-current={istAktiv ? 'page' : undefined}
          onClick={schliessen}
          className={cn(EINTRAG, istAktiv ? 'bg-gruen-950 text-weiss hover:text-weiss' : RUHE)}
        >
          <Icon aria-hidden className={cn('size-5 shrink-0', !istAktiv && 'text-gruen-700')} />
          {/* Ein Wort wie „Veranstaltungen“ bleibt in einer Zeile: keine Trennung, Zähler rechts daneben (DP-C1 M1) */}
          <span className="min-w-0 flex-1 leading-tight hyphens-none">{e.label}</span>
          {zeigtZaehler ? (
            <span
              className={cn(
                'inline-flex min-w-7 justify-center rounded-pill px-2 text-16 tabular-nums',
                istAktiv ? 'bg-weiss text-gruen-950' : istVorgang(e) ? 'bg-gold text-tinte' : 'text-tinte-2',
              )}
            >
              <span aria-hidden>{e.zaehler}</span>
              <span className="sr-only">{e.zaehlerLabel}</span>
            </span>
          ) : null}
        </NextLink>
      </li>
    );
  };

  return (
    <aside
      className={cn(
        'flex w-full flex-col self-start max-md:mb-4 menu:sticky menu:top-0 menu:-mt-4 menu:max-h-svh menu:w-64 menu:shrink-0 menu:py-4 print:hidden',
        sichtbar ? 'tritt-auf' : 'max-md:hidden',
        'md:max-menu:hidden',
      )}
    >
      <div className="relative flex flex-col menu:min-h-0">
        <div
          aria-hidden
          className={cn(
            'pointer-events-none absolute inset-x-0 top-0 z-10 h-6 bg-linear-to-b from-papier to-transparent transition-opacity duration-(--dauer-rueckmeldung) motion-reduce:transition-none',
            rand.oben ? 'opacity-100' : 'opacity-0',
          )}
        />
        <div
          aria-hidden
          className={cn(
            'pointer-events-none absolute inset-x-0 bottom-0 z-10 h-16 bg-linear-to-t from-papier via-papier/85 to-transparent transition-opacity duration-(--dauer-rueckmeldung) motion-reduce:transition-none',
            rand.unten ? 'opacity-100' : 'opacity-0',
          )}
        />
        <div ref={navRef} className="flex flex-col menu:min-h-0 menu:overflow-y-auto menu:overscroll-contain">
          {/* Geöffnet tritt die Navigation mit B-03 auf (nur am Telefon); geschlossen bleibt sie ohne Bewegung. */}
          <nav id="verwaltung-navigation" aria-label={texte.navName} className="flex flex-col gap-3">
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => sprungwand.current?.showModal()}
              className="flex min-h-14 druck cursor-pointer items-center gap-3 rounded-md border-2 border-rand bg-weiss px-4 text-18 text-tinte-2 transition duration-(--dauer-rueckmeldung) hover:border-tinte md:hidden"
            >
              <Search aria-hidden className="size-6 text-gruen-700" />
              {texte.suche}
            </button>
            <ul className={cn('flex flex-col max-md:grid max-md:gap-1.5', oben.length > 1 && 'max-md:grid-cols-2')}>{oben.map(zeile)}</ul>
            {volle.length ? (
              <div className="grid grid-flow-row-dense grid-cols-2 gap-1.5 menu:grid-cols-1 menu:gap-0 menu:border-t-2 menu:border-tinte">
                {volle.map(({ schluessel: f, name, bild, eintraege }) => {
                  const auf = offenesFach === f;
                  const platte = FACHPLATTE[f];
                  const wartet = wartende(eintraege);
                  return (
                    <Fragment key={f}>
                      <button
                        type="button"
                        id={`nav-fach-${f}`}
                        aria-expanded={auf}
                        aria-controls={`nav-fach-${f}-inhalt`}
                        data-fach={f}
                        data-hier={hier === f ? '' : undefined}
                        onClick={() => setWahl({ pfad, fach: auf ? undefined : f })}
                        className="fachgriff"
                      >
                        <span aria-hidden className={cn('fachgriff-grund', platte.glasur)}>
                          <Gitter
                            art={platte.art}
                            groesse={150}
                            winkel={platte.winkel}
                            strich={1.6}
                            className={cn('size-full platte-auslauf opacity-35', platte.gitter)}
                          />
                        </span>
                        <span aria-hidden className={cn('fachgriff-bild', platte.glasur)}>
                          {bild}
                        </span>
                        <span className="fachgriff-name">{name}</span>
                        {wartet.length ? (
                          <span className="fachgriff-zahl">
                            <span aria-hidden>{wartet.reduce((n, e) => n + (e.zaehler ?? 0), 0)}</span>
                            <span className="sr-only">{wartet.map((e) => `${e.label}: ${e.zaehlerLabel}`).join(', ')}</span>
                          </span>
                        ) : null}
                        <ChevronDown aria-hidden className="fachgriff-pfeil" />
                      </button>
                      <ul id={`nav-fach-${f}-inhalt`} aria-labelledby={`nav-fach-${f}`} hidden={!auf} data-fach={f} className="fachinhalt">
                        {eintraege.map(zeile)}
                      </ul>
                    </Fragment>
                  );
                })}
              </div>
            ) : null}
            {/* Nur auf dem Telefon: die Rückkehr zur Website und Tag/Nacht stehen im Menü, weil die Kopfzeile dafür zu schmal ist */}
            <ul className="border-t-2 border-tinte pt-1 menu:hidden">
              <li>
                <NextLink href="/" prefetch={false} onClick={schliessen} className={cn(EINTRAG, RUHE)}>
                  <ExternalLink aria-hidden className="size-5 shrink-0" />
                  <span className="min-w-0 flex-1 hyphens-none">{texte.zurWebsite}</span>
                </NextLink>
              </li>
              <li>
                <Nachtschalter texte={texte} beschriftet className={cn(EINTRAG, RUHE, 'w-full cursor-pointer')} />
              </li>
            </ul>
          </nav>
        </div>
      </div>
    </aside>
  );
}
