'use client';

import { lazy, Suspense, useState, useSyncExternalStore } from 'react';
import { FORTSCHRITT_SCHLUESSEL, leseFortschritt, UEBUNGS_ARTEN, type UebungsArt } from '@/lib/elifbe/uebung';
import type { UebenDaten, UebenTexte } from './uebenTypen';

const Uebungen = lazy(() => import('./Uebungen').then((m) => ({ default: m.Uebungen })));

/**
 * Wer durch das Tor in „Mein Bereich“ kommt (`#uebung`), steht gleich in der Übung, die auf diesem Gerät zuletzt lief, sonst in einer
 * gemischten Runde (Welle 20). Wer aus einer Lektion kommt (`#lektion-1`), übt ihre Silben (Welle 26). Alle anderen wählen selbst.
 */
const TOR = /^#(uebung|lektion-\d+)$/;
function ausDemTor(): UebungsArt | 'alle' | `lektion-${string}` | null {
  const tor = TOR.exec(location.hash)?.[1];
  if (!tor) return null;
  if (tor !== 'uebung') return tor as `lektion-${string}`;
  try {
    return leseFortschritt(localStorage.getItem(FORTSCHRITT_SCHLUESSEL)).zuletzt ?? 'alle';
  } catch {
    return 'alle';
  }
}
function abonniereAdresse(rueckruf: () => void) {
  addEventListener('hashchange', rueckruf);
  return () => removeEventListener('hashchange', rueckruf);
}

const NUR_LESEN: UebungsArt[] = ['lesen'];

/** Glasur je Übungsart; `alle` ist die große goldene Platte. Alle Paare tragen Text (≥ 4,5:1). */
const PLATTE: Record<UebungsArt | 'alle', string> = {
  alle: 'bg-gold text-tinte hover:bg-tinte hover:text-gold',
  erkennen: 'bg-zypresse text-weiss hover:bg-tinte',
  zuordnen: 'bg-koralle text-weiss hover:bg-tinte',
  lesen: 'bg-gruen-950 text-weiss hover:bg-tinte',
  nachspuren: 'bg-minze text-tinte hover:bg-tinte hover:text-weiss',
};

/** Bild jeder Platte aus den Übungsdaten: Buchstabe, verbundene Form, Silbe, Buchstabe zum Nachfahren. */
function bilder(daten: UebenDaten): Record<UebungsArt | 'alle', string> {
  const b = (slug: string) => daten.buchstaben.find((x) => x.slug === slug);
  return {
    alle: ['elif', 'be', 'cim'].map((s) => b(s)?.zeichen ?? '').join(' '),
    erkennen: b('sin')?.zeichen ?? '',
    zuordnen: b('he')?.formen.mitte ?? '',
    lesen: daten.silben.find((s) => s.buchstabe === 'be')?.text ?? '',
    nachspuren: b('vav')?.zeichen ?? '',
  };
}

/**
 * Einstieg in die Übungen (B-18): Auswahl der Übungsart; die Übungsmaschine (`Uebungen`, Lazy-Chunk ≤ 10 kB gz) lädt
 * erst nach dem Klick (Interaktion nur über dynamischen Import nach einer Nutzeraktion). Den Fortschritt
 * zeigt die Sternwand auf der Bühne (`Fortschrittswand`). Jede Übungsart ist eine eigene Platte in kräftiger
 * Farbe, das Bild darauf ist arabische Schrift aus den Übungsdaten (dekorativ, der Name der Übung steht zuerst im DOM).
 */
export function UebenStart({ daten, texte }: { daten: UebenDaten; texte: UebenTexte }) {
  const [gewaehlt, setGewaehlt] = useState<{ arten: UebungsArt[] | null }>({ arten: null });
  const tor = useSyncExternalStore(abonniereAdresse, ausDemTor, () => null);
  const lektion = daten.lektionen.find((l) => `lektion-${l.slug}` === tor);
  const vomTor = (): UebungsArt[] | null => {
    if (tor === 'alle') return [...UEBUNGS_ARTEN];
    const art = UEBUNGS_ARTEN.find((a) => a === tor);
    return art ? [art] : null;
  };
  // Die Lektion geht vor: Next hält die Seite im Hintergrund, und dort kann noch eine andere Übung offen sein
  const arten = lektion ? NUR_LESEN : (gewaehlt.arten ?? vomTor());

  function zurueck() {
    // Zur Auswahl: Die Adresse führt nicht noch einmal in die Übung
    if (TOR.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
    setGewaehlt({ arten: null });
  }

  if (arten) {
    return (
      <Suspense
        fallback={
          <p role="status" className="min-h-40 text-18 text-tinte-2">
            {texte.laden}
          </p>
        }
      >
        <Uebungen
          key={lektion?.slug}
          arten={arten}
          daten={
            lektion ? { ...daten, silben: lektion.silben.map(([text, umschrift, buchstabe]) => ({ text, umschrift, buchstabe })) } : daten
          }
          texte={texte}
          zurueck={zurueck}
          lektion={lektion}
        />
      </Suspense>
    );
  }

  const wahl: { schluessel: UebungsArt | 'alle'; titel: string; text: string; arten: UebungsArt[] }[] = [
    { schluessel: 'alle', titel: texte.alle, text: texte.alleText, arten: [...UEBUNGS_ARTEN] },
    ...UEBUNGS_ARTEN.map((a) => ({ schluessel: a, ...texte.arten[a], arten: [a] })),
  ];

  const bild = bilder(daten);

  return (
    <section aria-labelledby="ueben-wahl" className="flex flex-col gap-6">
      <h2 id="ueben-wahl" className="text-display-2">
        {texte.wahl}
      </h2>
      <ul className="grid grid-cols-2 gap-2 overflow-hidden rounded-lg lg:grid-cols-4 lg:grid-rows-2">
        {wahl.map((w) => (
          <li key={w.schluessel} className={w.schluessel === 'alle' ? 'grid max-lg:col-span-2 lg:col-span-2 lg:row-span-2' : 'grid'}>
            <button
              type="button"
              onClick={() => setGewaehlt({ arten: w.arten })}
              className={`group flex druck flex-col justify-between gap-2 p-5 text-left outline-offset-[-0.5rem] outline-current transition duration-(--dauer-rueckmeldung) md:p-7 ${PLATTE[w.schluessel]}`}
            >
              <span className="order-2 flex flex-col gap-1">
                <span
                  className={`font-display leading-tight font-bold ${w.schluessel === 'alle' ? 'text-display-1' : 'text-20 sm:text-24 md:text-36'}`}
                >
                  {w.titel}
                </span>
                <span className="text-18 leading-snug md:text-20 md:leading-snug">{w.text}</span>
              </span>
              <span
                aria-hidden
                lang="ar"
                dir="rtl"
                className={`order-1 self-end motion-safe:transition-transform motion-safe:duration-(--dauer-wechsel) motion-safe:group-hover:-translate-y-1 ${
                  w.schluessel === 'alle' ? 'text-buehne leading-[1.6]' : 'buchstabe-gross md:text-ziffer md:leading-[1.6]'
                }`}
              >
                {bild[w.schluessel]}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
