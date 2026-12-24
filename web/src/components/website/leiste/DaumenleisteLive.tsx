'use client';
'use no memo';

import { BookOpen, CalendarDays, GraduationCap, Menu } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { SPEICHER } from '@/components/website/quran/leser-typen';
import { berlinerDatum, naechstesGebet } from '@/lib/gebetszeiten/naechstes';
import type { Gebet, GebetszeitTag } from '@/lib/gebetszeiten/typen';
import { klassen } from '@/lib/klassen';
import { beobachteRollstand } from '@/lib/rollstand';
import { useGebetstage } from '@/lib/gebetszeiten/useGebetstage';

const ZEICHEN = { termine: CalendarDays, koran: BookOpen, lernen: GraduationCap };
/** Knopf „Menü“ im Seitenkopf (`MobilMenue`): Die Daumenleiste öffnet dasselbe Menü, nicht ein zweites. */
export const MENUE_KNOPF = 'menue-knopf';

type Fach = { zeichen: keyof typeof ZEICHEN; label: string; href: string; hier: boolean };

const FACH =
  'flex min-h-15 min-w-0 flex-col items-center justify-center gap-0.5 rounded-pill px-0.5 text-16 leading-tight font-bold no-underline outline-weiss druck transition-colors duration-(--dauer-rueckmeldung)';
/** Schon unter dem Finger gefärbt; `hover` gilt auch, solange der Verweis unterwegs ist (`data-geht-hin`) */
const FARBE = 'text-weiss hover:bg-gruen-800 hover:text-weiss active:bg-gruen-800';

/** Unter 352 px bleiben die Zeichen, die Wörter hört nur der Screenreader; mit großer Schrift sind es nur drei Fächer, mit Wort */
const SCHMAL = 'max-[22rem]:sr-only gross:not-sr-only';

/**
 * Sichtbar, sobald der Seitenkopf vorbei ist – auf den Seiten der Leiste selbst (`gleich`) von Anfang an – und wieder fort, wenn
 * der Fuß zu Ende geht (der Name am Horizont bleibt frei).
 */
function useSichtbar(gleich: boolean) {
  const [sichtbar, setSichtbar] = useState(gleich);
  useEffect(() => {
    const fuss = [...document.querySelectorAll('footer')].find((f) => f.checkVisibility());
    return beobachteRollstand(gleich ? null : '260px', setSichtbar, fuss && { von: fuss, abstand: '220px' });
  }, [gleich]);
  return sichtbar;
}

const nie = () => () => {};
/** In der Selbstvorstellung steckt die Seite in einem Rahmen: Dort gehört der untere Rand dem Vortrag */
const imRahmen = () => window.self !== window.top;
const ja = () => true;

function beiSpeicher(neu: () => void) {
  window.addEventListener('storage', neu);
  return () => window.removeEventListener('storage', neu);
}
/** Hat das Gerät eine Lesestelle im Koran (`Weiterlesen`)? */
function hatLesestelle(): boolean {
  try {
    return window.localStorage.getItem(SPEICHER.weiterlesen) !== null;
  } catch {
    return false;
  }
}

/**
 * Insel der Daumenleiste; ohne Skript und ab 768 px gibt es sie nicht. Verborgen ist sie auch für die Tastatur fort.
 * Beim Seitenwechsel ist sie für den Browser dieselbe Leiste: Sie steht, und die Kapsel gleitet ins neue Fach (`kopfzeile.css`).
 */
export function DaumenleisteLive({
  tage: mitgebracht,
  namen,
  gebetszeiten,
  faecher,
  texte,
}: {
  tage: GebetszeitTag[];
  namen: Record<Gebet, string>;
  gebetszeiten: { href: string; hier: boolean; zusatz: string };
  faecher: Fach[];
  texte: { name: string; menue: string; gemerkt: string };
}) {
  const { jetzt, tage } = useGebetstage(mitgebracht);
  const sichtbar = useSichtbar(gebetszeiten.hier || faecher.some((f) => f.hier));
  const gerahmt = useSyncExternalStore(nie, imRahmen, ja);
  const gemerkt = useSyncExternalStore(beiSpeicher, hatLesestelle, () => false);
  const index = jetzt ? tage.findIndex((t) => t.datum === berlinerDatum(jetzt)) : -1;
  const heute = tage[index];
  const morgen = tage[index + 1] ?? null;
  const naechstes =
    jetzt && heute
      ? naechstesGebet({ datum: heute.datum, zeiten: heute }, morgen ? { datum: morgen.datum, zeiten: morgen } : null, jetzt, true)
      : null;
  const zeit = naechstes ? (naechstes.morgen ? morgen : heute)?.[naechstes.gebet] : undefined;
  if (!naechstes || !zeit || gerahmt) return null;
  const kapsel = <span aria-hidden className="daumenkapsel" />;
  return (
    <nav aria-label={texte.name} data-da={sichtbar ? '' : undefined} className="daumenleiste md:hidden print:hidden">
      <ul className="daumenfaecher grid gap-0.5">
        <li>
          {gebetszeiten.hier ? kapsel : null}
          <Link
            href={gebetszeiten.href}
            aria-current={gebetszeiten.hier ? 'page' : undefined}
            data-taglicht
            className={klassen(FACH, 'daumengold text-tinte hover:text-tinte')}
          >
            <span className="sr-only">{gebetszeiten.zusatz} </span>
            <span className="font-display text-20 leading-none tabular-nums">{zeit}</span>
            <span className="max-w-full truncate">{namen[naechstes.gebet]}</span>
          </Link>
        </li>
        {faecher.map(({ zeichen, label, href, hier }) => {
          const Zeichen = ZEICHEN[zeichen];
          return (
            <li key={zeichen} className={zeichen === 'koran' ? undefined : 'gross:hidden'}>
              {hier ? kapsel : null}
              <Link href={href} aria-current={hier ? 'page' : undefined} className={klassen(FACH, FARBE)}>
                <Zeichen aria-hidden className="size-6 shrink-0" />
                <span className={SCHMAL}>{label}</span>
                {zeichen === 'koran' && gemerkt ? (
                  <>
                    <span className="sr-only">, {texte.gemerkt}</span>
                    <span aria-hidden className="daumenband" />
                  </>
                ) : null}
              </Link>
            </li>
          );
        })}
        <li>
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => document.getElementById(MENUE_KNOPF)?.click()}
            className={klassen(FACH, FARBE, 'w-full cursor-pointer')}
          >
            <Menu aria-hidden className="size-6 shrink-0" />
            <span className={SCHMAL}>{texte.menue}</span>
          </button>
        </li>
      </ul>
    </nav>
  );
}
