'use client';

import { Ellipsis, House, type LucideIcon, School, Thermometer } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { klassen } from '@/lib/klassen';
import { meldeKindFehlend } from '@/server/actions/unterricht';

export type Grund = 'krank' | 'familie' | 'schule' | 'sonstiges';
export type FehlmeldungTexte = {
  datum: string;
  grund: string;
  gruende: Record<Grund, string>;
  /** „{name} für {tag} abmelden“: Beide Platzhalter füllt das Formular */
  senden: string;
  gesendet: string;
  fehler: string;
  /** Kennzeichen eines Termins, für den schon eine Abmeldung vorliegt */
  schonGemeldet: string;
  /** Kein Termin wählbar (keiner geplant oder alle schon abgemeldet) */
  keinTermin: string;
};

/** Ein wählbarer Termin; Datum und Uhrzeit sind auf dem Server fertig formatiert (nie die Browsersprache). */
export type FehlTermin = { datum: string; tag: string; zeit: string; gemeldet: boolean };

export const GRUENDE: { grund: Grund; Icon: LucideIcon }[] = [
  { grund: 'krank', Icon: Thermometer },
  { grund: 'familie', Icon: House },
  { grund: 'schule', Icon: School },
  { grund: 'sonstiges', Icon: Ellipsis },
];
/** Große Taste um ein unsichtbares Radiofeld */
export const TASTE =
  'relative isolate flex cursor-pointer flex-col rounded-md border-2 border-rand bg-weiss text-center transition-colors duration-(--dauer-rueckmeldung) hover:border-gruen-700 has-checked:border-gruen-950 has-checked:bg-gruen-950 has-checked:text-weiss has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-gruen-950 has-disabled:cursor-not-allowed has-disabled:border-dashed has-disabled:bg-sand has-disabled:text-tinte-2';

/**
 * „Kind fehlt“ (AUFTRAG 3.5): einen der nächsten Termine und den Grund wählen (Sichtabnahme EK-1: Radiogruppe statt
 * Datumsfeld – das native Feld formatiert nach der Browsersprache, nicht nach der Seite). Tage und Gründe sind große Tasten;
 * das Radiofeld liegt unsichtbar über der ganzen Fläche. Schon abgemeldete Termine stehen gesperrt da. Die Abmeldung belegt die Anwesenheit der Lehrkraft mit „entschuldigt“ vor (B-23). Danach lädt die
 * Seite die Liste neu.
 */
export function FehlmeldungFormular({
  lernendeId,
  vorname,
  termine,
  texte,
}: {
  lernendeId: string;
  vorname: string;
  termine: FehlTermin[];
  texte: FehlmeldungTexte;
}) {
  const router = useRouter();
  const [meldung, setMeldung] = useState<{ text: string; fehler: boolean } | null>(null);
  const [sendet, setSendet] = useState(false);
  const [gewaehlt, setGewaehlt] = useState<string | null>(null);
  const frei = termine.filter((x) => !x.gemeldet);
  // Gewählt bleibt, solange der Termin frei ist; nach einer Abmeldung (neu geladen) rückt der nächste freie nach
  const wahl = frei.some((x) => x.datum === gewaehlt) ? gewaehlt : (frei[0]?.datum ?? null);

  async function senden(fd: FormData) {
    setSendet(true);
    setMeldung(null);
    const r = await meldeKindFehlend({
      lernendeId,
      datum: String(fd.get('datum') ?? ''),
      grund: (fd.get('grund') as Grund | null) ?? 'sonstiges',
    }).catch(() => null);
    setSendet(false);
    if (r?.ok && r.wert) {
      setMeldung({ text: texte.gesendet, fehler: false });
      router.refresh();
    } else setMeldung({ text: texte.fehler, fehler: true });
  }

  const status = (
    <p role="status" className={klassen('text-16 font-bold', meldung?.fehler ? 'text-fehler' : 'text-gruen-800')}>
      {meldung?.text}
    </p>
  );

  if (!frei.length) {
    return (
      <div className="flex flex-col gap-2">
        <p className="text-tinte-2">{texte.keinTermin}</p>
        {status}
      </div>
    );
  }

  return (
    <form action={senden} className="flex flex-col gap-6">
      <fieldset>
        <legend className="mb-2 text-18 font-bold">{texte.datum}</legend>
        <div className="grid grid-cols-3 gap-2 gross:grid-cols-1">
          {termine.map((x) => (
            <label key={x.datum} className={klassen(TASTE, 'min-h-20 items-center justify-center gap-1 px-1 py-3')}>
              <input
                type="radio"
                name="datum"
                value={x.datum}
                required
                disabled={x.gemeldet}
                checked={wahl === x.datum}
                onChange={() => setGewaehlt(x.datum)}
                className="absolute inset-0 z-1 size-full cursor-[inherit] opacity-0"
              />
              <span className="zeit text-20 leading-tight whitespace-nowrap max-[23rem]:text-16">{x.tag}</span>
              <span className="text-16 leading-tight tabular-nums">{x.gemeldet ? texte.schonGemeldet : x.zeit}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-18 font-bold">{texte.grund}</legend>
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
          {GRUENDE.map(({ grund, Icon }, i) => (
            <label key={grund} className={klassen(TASTE, 'group/grund min-h-24 items-center justify-center gap-2 px-2 py-3')}>
              {/* Unter Zeichen und Wort: Ein Tipp irgendwo auf die Taste wählt sie */}
              <input
                type="radio"
                name="grund"
                value={grund}
                defaultChecked={i === 0}
                className="absolute inset-0 -z-1 size-full cursor-pointer opacity-0"
              />
              <span
                aria-hidden
                className="grid size-11 place-items-center bg-minze text-tinte transition-colors duration-(--dauer-rueckmeldung) sternform group-has-checked/grund:bg-gold"
              >
                <Icon className="size-5" strokeWidth={2.25} />
              </span>
              <span className="text-18 leading-tight font-bold">{texte.gruende[grund]}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={sendet}
          className="inline-flex min-h-14 druck cursor-pointer items-center justify-center rounded-pill bg-gruen-950 px-8 text-20 font-bold text-weiss transition duration-(--dauer-rueckmeldung) hover:bg-gruen-800 disabled:cursor-wait disabled:opacity-60 max-sm:w-full"
        >
          {texte.senden.replace('{name}', vorname).replace('{tag}', termine.find((x) => x.datum === wahl)?.tag ?? '')}
        </button>
        {status}
      </div>
    </form>
  );
}
