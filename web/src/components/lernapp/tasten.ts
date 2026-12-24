import { type RefObject, useEffect } from 'react';

/** Ziffer 1–6 der Taste, auch auf Tastaturen mit anderer Belegung (arabische Ziffern, französische Reihe); sonst 0 */
export function zifferVon(e: Pick<KeyboardEvent, 'key' | 'code' | 'shiftKey'>): number {
  if (/^[1-6]$/.test(e.key)) return Number(e.key);
  return e.shiftKey ? 0 : Number(/^(?:Digit|Numpad)([1-6])$/.exec(e.code)?.[1] ?? 0);
}

const TEXTFELD = 'input:not([type=radio], [type=checkbox], [type=hidden]):not(:disabled), textarea:not(:disabled)';

/**
 * Tasten der ganzen Aufgabe (Welle 23, A3), solange noch nichts den Fokus hat, was sie selbst versteht: Ziffern wählen die
 * Platte mit dieser Zahl, wenn genau eine Auswahl da ist; bei genau einem Textfeld springt der erste Buchstabe hinein (der
 * Browser schreibt ihn dort, weil der Fokus vor der Eingabe wechselt). Hat die Aufgabe schon geantwortet (`preventDefault` in
 * ihrer eigenen Tastenregel), bleibt es dabei – am `window`, also nach React.
 */
export function useAufgabenTasten(form: RefObject<HTMLFormElement | null>, aktiv: boolean): void {
  useEffect(() => {
    if (!aktiv) return;
    function taste(e: KeyboardEvent) {
      const f = form.current;
      if (!f || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
      const ziel = e.target instanceof Element ? e.target : document.body;
      if (ziel.matches(`${TEXTFELD}, select, [contenteditable]`) || document.querySelector('dialog[open]')) return;
      const nr = zifferVon(e);
      if (nr) {
        const gruppen = [...f.querySelectorAll('fieldset:not(:disabled)')].filter((g) => g.querySelector('input[type=radio]'));
        const wahl = gruppen.length === 1 ? gruppen[0]!.querySelectorAll<HTMLInputElement>('input[type=radio]')[nr - 1] : undefined;
        if (!wahl) return;
        e.preventDefault();
        wahl.focus({ preventScroll: true });
        wahl.click();
        // Nur was unter dem Rand oder der klebenden Leiste liegt, rückt nach: Die Wahl muss man sehen (WCAG 2.4.11)
        wahl.closest('label')?.scrollIntoView({ block: 'nearest' });
      } else if (/^\p{L}$/u.test(e.key)) {
        const felder = f.querySelectorAll<HTMLElement>(TEXTFELD);
        if (felder.length === 1) felder[0]!.focus();
      }
    }
    window.addEventListener('keydown', taste);
    return () => window.removeEventListener('keydown', taste);
  }, [form, aktiv]);
}
