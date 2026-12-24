import { useSyncExternalStore } from 'react';
import type { Gebet } from '@/lib/gebetszeiten/typen';

/**
 * Der Entwurf, der mit in die Anfrage geht (Welle 26): Die Werkstatt oben schreibt ihn, das Blatt vor dem Formular liest ihn. Er lebt
 * nur in diesem Fenster; gesendet wird, was im Formular steht.
 */
export type Entwurfstand = { name: string; zeile: string; ton: number; licht: Gebet };

let stand: Entwurfstand | null = null;
const hoerer = new Set<() => void>();

export function setzeEntwurf(neu: Entwurfstand | null) {
  stand = neu;
  hoerer.forEach((f) => f());
}
const abonniere = (f: () => void) => {
  hoerer.add(f);
  return () => void hoerer.delete(f);
};
export const useEntwurf = () =>
  useSyncExternalStore(
    abonniere,
    () => stand,
    () => null,
  );

/** Was zuletzt von hier ins Formular kam: Nur das ersetzt der nächste Stand, eigene Sätze bleiben stehen */
const zuletzt = new Map<string, string>();

/** Trägt den Entwurf in ein Feld der Anfrage ein; alle Schritte des Formulars stehen schon im Dokument */
export function insFormular(feld: 'mosqueName' | 'additionalInfo', wert: string, bestimmt = false) {
  const el = document.querySelector<HTMLInputElement | HTMLTextAreaElement>(`#anfrage [name="${feld}"]`);
  if (!el) return;
  const alt = zuletzt.get(feld) ?? '';
  let neu = el.value;
  if (alt && neu.includes(alt)) neu = neu.replace(alt, () => wert);
  else if (feld === 'additionalInfo' && neu.trim()) neu = `${neu.trimEnd()}\n${wert}`;
  else if (!neu.trim() || (bestimmt && wert)) neu = wert;
  else return;
  zuletzt.set(feld, wert);
  if (neu === el.value) return;
  el.value = neu;
  el.dispatchEvent(new Event('input', { bubbles: true }));
}
