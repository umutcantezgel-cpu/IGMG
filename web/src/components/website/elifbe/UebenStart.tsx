'use client';

import { lazy, Suspense, useState, useSyncExternalStore } from 'react';
import { FORTSCHRITT_SCHLUESSEL, leseFortschritt, UEBUNGS_ARTEN, type UebungsArt } from '@/lib/elifbe/uebung';
import type { UebenDaten, UebenTexte } from './uebenTypen';

const Uebungen = lazy(() => import('./Uebungen').then((m) => ({ default: m.Uebungen })));

/**
 * Wer durch das Tor in „Mein Bereich“ kommt (`#uebung`), steht gleich in der Übung, die auf diesem Gerät zuletzt lief, sonst in einer
 * gemischten Runde (Welle 20). Alle anderen wählen selbst.
 */
function ausDemTor(): UebungsArt | 'alle' | null {
  if (location.hash !== '#uebung') return null;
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
  const arten = gewaehlt.arten ?? (tor === 'alle' ? [...UEBUNGS_ARTEN] : tor ? [tor] : null);

  function zurueck() {
    // Zur Auswahl: Die Adresse führt nicht noch einmal in die Übung
    if (location.hash === '#uebung') history.replaceState(null, '', location.pathname + location.search);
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
        <Uebungen arten={arten} daten={daten} texte={texte} zurueck={zurueck} />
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
