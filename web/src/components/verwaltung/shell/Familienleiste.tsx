'use client';

import { BookText, GraduationCap, LayoutDashboard, Mail, PanelsTopLeft, Settings2, type LucideIcon } from 'lucide-react';
import NextLink from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Gitter } from '@/components/website/ornament/Gitter';
import type { OrnamentArt } from '@/lib/ornament/geometrie';
import { cn } from '@/lib/utils';
import { HANDLUNGS_MODULE } from './module';
import type { SeitenleistenEintrag } from './Seitenleiste';
import { FAMILIEN, type Familie, familieVon, MODUL_SYMBOLE } from './symbole';

/** Glasur, Muster und Zeichen je Familie – dieselben Farben wie Sprungwand und Seitenkopf */
const WAND: Record<Familie, { Icon: LucideIcon; glasur: string; zeichen: string; art: OrnamentArt; winkel: number; gitter: string }> = {
  website: {
    Icon: PanelsTopLeft,
    glasur: 'bg-kobalt text-weiss',
    zeichen: 'text-tuerkis-hell',
    art: 'acht',
    winkel: 65,
    gitter: 'text-tuerkis-hell',
  },
  unterricht: {
    Icon: GraduationCap,
    glasur: 'bg-tuerkis text-weiss',
    zeichen: 'text-tuerkis-hell',
    art: 'quadrat10',
    winkel: 54,
    gitter: 'text-weiss',
  },
  religion: { Icon: BookText, glasur: 'bg-gruen-700 text-weiss', zeichen: 'text-gold', art: 'acht', winkel: 67.5, gitter: 'text-gold' },
  kommunikation: { Icon: Mail, glasur: 'bg-koralle text-weiss', zeichen: 'text-gold', art: 'acht', winkel: 67.5, gitter: 'text-gold' },
  betrieb: { Icon: Settings2, glasur: 'bg-gold text-tinte', zeichen: 'text-gold', art: 'feld36', winkel: 63, gitter: 'text-gold-tief' },
};

const STEIN =
  'relative flex min-h-18 w-full druck cursor-pointer flex-col items-center justify-center gap-1 px-1 text-center text-16 leading-tight font-bold no-underline outline-offset-2 transition duration-(--dauer-rueckmeldung) verwaltung:min-h-21';
const RUHE = 'bg-gruen-950 text-weiss hover:bg-gruen-800 hover:text-weiss';

/**
 * Leiste der Verwaltung auf dem Tablet (768 bis 1239 px, ADR 0055): eine Reihe glasierter Steine, je Familie einer. Der
 * Stein des laufenden Bereichs leuchtet in seiner Glasur, die übrigen warten im Dunkeln. Antippen öffnet die Bereiche der
 * Familie als Platte mit ihren vollen Namen; so bleibt die Fläche der Seite. Bis 900 px liegt die Reihe unter der
 * Kopfzeile, darüber steht sie links. Wartende Vorgänge zählen am Stein.
 */
export function Familienleiste({
  eintraege,
  texte,
}: {
  eintraege: SeitenleistenEintrag[];
  texte: { navName: string; kurz: Record<Familie, string>; lang: Record<Familie, string> };
}) {
  const pfad = usePathname();
  const [offen, setOffen] = useState<Familie | null>(null);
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

  const uebersicht = eintraege.find((e) => e.schluessel === 'uebersicht');
  const familien = FAMILIEN.map((f) => ({
    f,
    liste: eintraege.filter((e) => e !== uebersicht && familieVon(e.schluessel) === f),
  })).filter((x) => x.liste.length > 0);
  const istVorgang = (e: SeitenleistenEintrag) => (HANDLUNGS_MODULE as readonly string[]).includes(e.schluessel);
  const wartet = (liste: SeitenleistenEintrag[]) => liste.reduce((n, e) => n + (istVorgang(e) ? (e.zaehler ?? 0) : 0), 0);

  return (
    <nav
      ref={leiste}
      aria-label={texte.navName}
      className="relative z-(--ebene-kopf) hidden shrink-0 md:max-menu:block verwaltung:w-24 print:hidden"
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
        {familien.map(({ f, liste }) => {
          const w = WAND[f];
          const hier = liste.some((e) => aktiv(e.pfad));
          const auf = offen === f;
          const zahl = wartet(liste);
          return (
            <li key={f} className="flex-1 verwaltung:relative">
              <button
                type="button"
                aria-expanded={auf}
                aria-controls={`familie-${f}`}
                onClick={() => setOffen(auf ? null : f)}
                className={cn(STEIN, hier || auf ? w.glasur : RUHE, auf && 'z-10')}
              >
                <w.Icon aria-hidden className={cn('size-6 verwaltung:size-7', !hier && !auf && w.zeichen)} />
                {texte.kurz[f]}
                {zahl > 0 ? (
                  <span className="absolute top-1.5 right-1.5 grid min-w-6 place-items-center rounded-pill bg-weiss px-1.5 text-16 leading-6 text-tinte tabular-nums">
                    <span aria-hidden>{zahl}</span>
                    <span className="sr-only">
                      {liste
                        .filter((e) => istVorgang(e) && e.zaehler)
                        .map((e) => `${e.label}: ${e.zaehlerLabel}`)
                        .join(', ')}
                    </span>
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
                  <p className="px-5 pt-4 pb-1 font-display text-24 leading-tight font-bold">{texte.lang[f]}</p>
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
                                <span aria-hidden>{e.zaehler}</span>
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
