'use client';

import { BookOpen, CalendarDays, GraduationCap, Menu } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { berlinerDatum, naechstesGebet } from '@/lib/gebetszeiten/naechstes';
import type { Gebet, GebetszeitTag } from '@/lib/gebetszeiten/typen';
import { klassen } from '@/lib/klassen';
import { useJetzt } from '@/lib/zeit/useJetzt';

const ZEICHEN = { termine: CalendarDays, koran: BookOpen, lernen: GraduationCap };
/** Knopf „Menü“ im Seitenkopf (`MobilMenue`): Die Daumenleiste öffnet dasselbe Menü, nicht ein zweites. */
export const MENUE_KNOPF = 'menue-knopf';

type Fach = { zeichen: keyof typeof ZEICHEN; label: string; href: string; hier: boolean };

const FACH =
  'flex min-h-15 min-w-0 flex-col items-center justify-center gap-0.5 rounded-pill px-1 text-16 leading-tight font-bold no-underline outline-weiss druck transition-colors duration-(--dauer-rueckmeldung)';

/** Unter 352 px bleiben die Zeichen, die Wörter hört nur der Screenreader */
const SCHMAL = 'max-[22rem]:sr-only';

/** Sichtbar, sobald der Seitenkopf vorbei ist, und wieder fort, wenn der Fuß zu Ende geht (der Name am Horizont bleibt frei). */
function useSichtbar() {
  const [sichtbar, setSichtbar] = useState(false);
  useEffect(() => {
    // In der Selbstvorstellung steckt die Seite in einem Rahmen: Dort gehört der untere Rand dem Vortrag
    if (window.self !== window.top) return;
    let rahmen = 0;
    const pruefe = () => {
      cancelAnimationFrame(rahmen);
      rahmen = requestAnimationFrame(() => {
        const rest = document.documentElement.scrollHeight - window.innerHeight - window.scrollY;
        setSichtbar(window.scrollY > 260 && rest > 220);
      });
    };
    pruefe();
    window.addEventListener('scroll', pruefe, { passive: true });
    window.addEventListener('resize', pruefe);
    return () => {
      cancelAnimationFrame(rahmen);
      window.removeEventListener('scroll', pruefe);
      window.removeEventListener('resize', pruefe);
    };
  }, []);
  return sichtbar;
}

/** Insel der Daumenleiste; ohne Skript und ab 768 px gibt es sie nicht. Verborgen ist sie auch für die Tastatur fort. */
export function DaumenleisteLive({
  tage,
  namen,
  gebetszeiten,
  faecher,
  texte,
}: {
  tage: GebetszeitTag[];
  namen: Record<Gebet, string>;
  gebetszeiten: { href: string; hier: boolean; zusatz: string };
  faecher: Fach[];
  texte: { name: string; menue: string };
}) {
  const jetzt = useJetzt();
  const sichtbar = useSichtbar();
  const index = jetzt ? tage.findIndex((t) => t.datum === berlinerDatum(jetzt)) : -1;
  const heute = tage[index];
  const morgen = tage[index + 1] ?? null;
  const naechstes =
    jetzt && heute
      ? naechstesGebet({ datum: heute.datum, zeiten: heute }, morgen ? { datum: morgen.datum, zeiten: morgen } : null, jetzt, true)
      : null;
  const zeit = naechstes ? (naechstes.morgen ? morgen : heute)?.[naechstes.gebet] : undefined;
  if (!naechstes || !zeit) return null;
  return (
    <nav aria-label={texte.name} data-da={sichtbar ? '' : undefined} className="daumenleiste md:hidden print:hidden">
      <ul className="grid grid-cols-5 gap-0.5">
        <li>
          <Link
            href={gebetszeiten.href}
            aria-current={gebetszeiten.hier ? 'page' : undefined}
            className={klassen(FACH, 'bg-gold text-tinte hover:text-tinte')}
          >
            <span className="sr-only">{gebetszeiten.zusatz} </span>
            <span className="font-display text-20 leading-none tabular-nums">{zeit}</span>
            <span className="max-w-full truncate">{namen[naechstes.gebet]}</span>
          </Link>
        </li>
        {faecher.map(({ zeichen, label, href, hier }) => {
          const Zeichen = ZEICHEN[zeichen];
          return (
            <li key={zeichen}>
              <Link
                href={href}
                aria-current={hier ? 'page' : undefined}
                className={klassen(FACH, 'text-weiss hover:bg-gruen-800 hover:text-weiss', hier && 'bg-gruen-800')}
              >
                <Zeichen aria-hidden className="size-6 shrink-0" />
                <span className={SCHMAL}>{label}</span>
              </Link>
            </li>
          );
        })}
        <li>
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => document.getElementById(MENUE_KNOPF)?.click()}
            className={klassen(FACH, 'w-full cursor-pointer text-weiss hover:bg-gruen-800')}
          >
            <Menu aria-hidden className="size-6 shrink-0" />
            <span className={SCHMAL}>{texte.menue}</span>
          </button>
        </li>
      </ul>
    </nav>
  );
}
