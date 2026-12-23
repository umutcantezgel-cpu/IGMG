/**
 * React setzt ein Formular nach seiner Action zurück (`form.reset()`). Textfelder und Häkchen bekommen dabei den neuen Stand,
 * Auswahlfelder springen auf den Wert vom ersten Laden – nach „Einmalig → Wöchentlich“ und Speichern stand wieder „Einmalig“ da,
 * und das nächste Speichern hätte es geschrieben. Ein Lauscher je Seite macht deshalb die getroffene Wahl kurz vor dem
 * Zurücksetzen zum Ausgangswert. Formulare, die nach dem Absenden für die nächste Person leer sein sollen, tragen `data-leert`.
 */
export function behalteAuswahl(): () => void {
  const merke = (e: Event) => {
    const form = e.target;
    if (!(form instanceof HTMLFormElement) || form.dataset.leert !== undefined) return;
    for (const feld of form.elements) {
      if (!(feld instanceof HTMLSelectElement)) continue;
      for (const o of feld.options) o.defaultSelected = o.selected;
    }
  };
  document.addEventListener('reset', merke, true);
  return () => document.removeEventListener('reset', merke, true);
}
