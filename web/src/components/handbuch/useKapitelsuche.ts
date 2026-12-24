import { useEffect, useState } from 'react';
import { finde } from '@/lib/handbuch/suche';
import type { Eintrag } from '@/lib/handbuch/typen';

/** Verzeichnis aller Kapitel, je Adresse einmal geholt. Klappt es nicht, darf der nächste Versuch neu fragen. */
const geholt = new Map<string, Promise<readonly Eintrag[]>>();
export function holeVerzeichnis(adresse: string): Promise<readonly Eintrag[]> {
  const da = geholt.get(adresse);
  if (da) return da;
  const neu = fetch(adresse).then((a) => {
    if (!a.ok) throw new Error(String(a.status));
    return a.json() as Promise<readonly Eintrag[]>;
  });
  geholt.set(adresse, neu);
  neu.catch(() => geholt.delete(adresse));
  return neu;
}

/**
 * Kapitel zu einer Frage, beim Tippen. Das Verzeichnis kommt erst mit dem ersten Buchstaben. `undefined`: noch nicht da. Kommt es gar
 * nicht, gibt es keine Treffer; die nächste Suche fragt neu.
 */
export function useKapitelsuche(adresse: string, frage: string, hoechstens?: number): Eintrag[] | undefined {
  const [eintraege, setEintraege] = useState<readonly Eintrag[]>();
  const [fehlt, setFehlt] = useState(false);
  const sucht = frage.trim() !== '';
  useEffect(() => {
    if (!sucht || eintraege) return;
    let da = true;
    holeVerzeichnis(adresse).then(
      (e) => da && setEintraege(e),
      () => da && setFehlt(true),
    );
    return () => {
      da = false;
    };
  }, [adresse, sucht, eintraege]);
  if (!sucht) return undefined;
  return eintraege ? finde(eintraege, frage, hoechstens) : fehlt ? [] : undefined;
}
