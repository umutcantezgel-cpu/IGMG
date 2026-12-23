'use client';

import { LayoutDashboard } from 'lucide-react';
import NextLink from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Gitter } from '@/components/website/ornament/Gitter';
import { cn } from '@/lib/utils';
import { type Fach, zaehlerText } from './module';
import { type Fachangabe, type SeitenleistenEintrag, wartende } from './Seitenleiste';
import { FACHPLATTE, MODUL_SYMBOLE } from './symbole';

const STEIN =
  'relative flex min-h-18 w-full druck cursor-pointer flex-col items-center justify-center gap-1 px-1 text-center text-16 leading-tight font-bold no-underline outline-offset-2 transition duration-(--dauer-rueckmeldung) verwaltung:min-h-21';
const RUHE = 'bg-gruen-950 text-weiss hover:bg-gruen-800 hover:text-weiss';

/**
 * Leiste der Verwaltung auf dem Tablet (768 bis 1239 px, ADR 0055): eine Reihe glasierter Steine, je Fach einer mit seiner
 * Zeichnung. Der Stein des laufenden Bereichs leuchtet in seiner Glasur, die übrigen warten im Dunkeln. Antippen öffnet die
 * Bereiche des Fachs als Platte mit ihren vollen Namen; so bleibt die Fläche der Seite. Bis 900 px liegt die Reihe unter der
 * Kopfzeile, darüber steht sie links. Wartende Vorgänge zählen am Stein.
 */
export function Familienleiste({
  oben,
  faecher,
  texte,
}: {
  oben: SeitenleistenEintrag[];
  faecher: Fachangabe[];
  texte: { navName: string };
}) {
  const pfad = usePathname();
  const [offen, setOffen] = useState<Fach | null>(null);
  const leiste = useRef<HTMLElement>(null);
  const aktiv = (p: string) => (p === '/verwaltung' ? pfad === p : pfad === p || pfad.startsWith(`${p}/`));

  // Escape und ein Griff daneben schließen; nach Escape steht der Fokus wieder auf dem Stein
  useEffect(() => {
    if (!offen) return;
    const taste = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOffen(null);
      leiste.current?.querySelector<HTMLElement>('[aria-expanded="true"]')?.focus();
    };
    const daneben = (e: Event) => {
      if (!leiste.current?.contains(e.target as Node)) setOffen(null);
    };
    document.addEventListener('keydown', taste);
    document.addEventListener('pointerdown', daneben);
    document.addEventListener('focusin', daneben);
    return () => {
      document.removeEventListener('keydown', taste);
      document.removeEventListener('pointerdown', daneben);
      document.removeEventListener('focusin', daneben);
    };
  }, [offen]);

  const uebersicht = oben.find((e) => e.schluessel === 'uebersicht');
  // Hier hat nur die Übersicht einen eigenen Stein; was sonst über den Fächern steht, liegt beim Betrieb
  const weitere = oben.filter((e) => e !== uebersicht);
  const steine = faecher
    .map((x) => (x.schluessel === 'betrieb' ? { ...x, eintraege: [...weitere, ...x.eintraege] } : x))
    .filter((x) => x.eintraege.length > 0);

  return (
    <nav
      ref={leiste}
      aria-label={texte.navName}
      className="familienleiste relative z-(--ebene-kopf) hidden shrink-0 md:max-menu:block verwaltung:w-24 print:hidden"
    >
      <ul className="flex gap-1.5 verwaltung:sticky verwaltung:top-4 verwaltung:flex-col">
        {uebersicht ? (
          <li className="flex-1">
            <NextLink
              href={uebersicht.pfad}
              aria-current={aktiv(uebersicht.pfad) ? 'page' : undefined}
              onClick={() => setOffen(null)}
              className={cn(STEIN, aktiv(uebersicht.pfad) ? 'bg-gold text-tinte hover:text-tinte' : RUHE)}
            >
              <LayoutDashboard aria-hidden className={cn('size-6 verwaltung:size-7', !aktiv(uebersicht.pfad) && 'text-gold')} />
              {uebersicht.label}
            </NextLink>
          </li>
        ) : null}
        {steine.map(({ schluessel: f, name, kurz, bild, eintraege: liste }) => {
          const w = FACHPLATTE[f];
          const hier = liste.some((e) => aktiv(e.pfad));
          const auf = offen === f;
          const wartet = wartende(liste);
          return (
            <li key={f} className="flex-1 verwaltung:relative">
              <button
                type="button"
                aria-expanded={auf}
                aria-controls={`familie-${f}`}
                onClick={() => setOffen(auf ? null : f)}
                className={cn(STEIN, hier || auf ? w.glasur : RUHE, auf && 'z-10')}
              >
                <span aria-hidden className="block size-8 verwaltung:size-11">
                  {bild}
                </span>
                {kurz}
                {wartet.length ? (
                  <span className="absolute top-1.5 right-1.5 grid min-w-6 place-items-center rounded-pill bg-weiss px-1.5 text-16 leading-6 text-tinte tabular-nums">
                    <span aria-hidden>{zaehlerText(wartet.reduce((n, e) => n + (e.zaehler ?? 0), 0))}</span>
                    <span className="sr-only">{wartet.map((e) => `${e.label}: ${e.zaehlerLabel}`).join(', ')}</span>
                  </span>
                ) : null}
              </button>
              {auf ? (
                <div
                  id={`familie-${f}`}
                  className={cn(
                    'familienplatte absolute inset-x-0 top-full isolate overflow-clip shadow-s3 verwaltung:inset-x-auto verwaltung:left-full',
                    // Viele Bereiche stehen in zwei Spalten, sonst reichte die Platte unter den Rand des Tablets
                    liste.length > 7 ? 'verwaltung:w-140' : 'verwaltung:w-88',
                    // Die unteren Steine öffnen nach oben, damit die Platte im Fenster bleibt
                    f === 'betrieb' || f === 'kommunikation' ? 'verwaltung:top-auto verwaltung:bottom-0' : 'verwaltung:top-0',
                    w.glasur,
                  )}
                >
                  <Gitter
                    art={w.art}
                    groesse={180}
                    winkel={w.winkel}
                    strich={1.6}
                    className={cn('absolute inset-0 -z-10 size-full platte-auslauf opacity-35', w.gitter)}
                  />
                  <p className="px-5 pt-4 pb-1 font-display text-24 leading-tight font-bold">{name}</p>
                  <ul className={cn('grid grid-cols-2 gap-x-6 px-2 pb-3', liste.length <= 7 && 'verwaltung:grid-cols-1')}>
                    {liste.map((e) => {
                      const Icon = MODUL_SYMBOLE[e.icon];
                      const zeigtZaehler = e.zaehler !== undefined && e.zaehler > 0;
                      return (
                        <li key={e.schluessel}>
                          <NextLink
                            href={e.pfad}
                            aria-current={aktiv(e.pfad) ? 'page' : undefined}
                            onClick={() => setOffen(null)}
                            className="group flex min-h-12 items-center gap-3 px-3 text-18 font-bold text-current no-underline outline-current hover:text-current hover:underline aria-[current]:bg-weiss aria-[current]:text-tinte"
                          >
                            <Icon aria-hidden className="size-5 shrink-0" />
                            <span className="min-w-0 flex-1">{e.label}</span>
                            {zeigtZaehler ? (
                              <span className="tabular-nums">
                                <span aria-hidden>{zaehlerText(e.zaehler ?? 0)}</span>
                                <span className="sr-only">{e.zaehlerLabel}</span>
                              </span>
                            ) : null}
                          </NextLink>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
