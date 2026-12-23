'use client';

import { useEffect, useState, useSyncExternalStore, type RefObject } from 'react';

/** Werte eines Formulars nach Feldnamen; mehrfach vorhandene Felder stehen untereinander */
export type Feldwerte = Readonly<Record<string, string>>;
type Stand = {
  /** Es gibt Änderungen, die noch nicht gespeichert sind */
  offen: boolean;
  /** Was gerade im Formular steht; `null`, solange es nicht gelesen wurde (Server, Hydrierung) */
  werte: Feldwerte | null;
};
export type Formstand = {
  abonniere: (rueckruf: () => void) => () => void;
  stand: () => Stand;
  verbinde: (form: HTMLFormElement) => () => void;
  /** Gespeichert: Was abgesendet wurde, ist der neue Ausgangsstand */
  uebernimm: () => void;
};

const LEER: Stand = { offen: false, werte: null };
/**
 * Woran eine Eingabe zu erkennen ist. Der Texteditor setzt Einfügen, Ausschneiden, Ablegen und das Rückgängig aus dem Browsermenü
 * (`beforeinput`) selbst um und hält das `input` dazu zurück.
 */
const EINGABEN = ['input', 'change', 'paste', 'cut', 'drop', 'beforeinput'] as const;

function lies(form: HTMLFormElement): Feldwerte {
  const werte: Record<string, string> = {};
  for (const [name, wert] of new FormData(form)) {
    if (typeof wert !== 'string' || name.startsWith('$ACTION')) continue;
    werte[name] = name in werte ? `${werte[name]}\n${wert}` : wert;
  }
  return werte;
}

/**
 * Beobachtet ein Formular von außen: Eingaben, Klicks auf Knöpfe, Ziehen am Griff und – für die versteckten Felder von Texteditor
 * und Bild – die Knoten selbst. Solange niemand etwas angefasst hat, gilt jeder Stand als Ausgangsstand; ein nachgeladener Editor
 * meldet so keine Änderung. Wer den Stand braucht, liest ihn mit `useFormwerte` oder `useUngespeichert`; das Formular selbst wird
 * beim Tippen nicht neu gerechnet.
 *
 * React setzt ein Formular nach seiner Action zurück (`form.reset()`). Auswahlfelder springen dabei auf den Wert vom ersten Laden,
 * auch gesteuerte: Nach „Einmalig → Wöchentlich“ und Speichern stand wieder „Einmalig“ da, und das nächste Speichern hätte es
 * geschrieben. Deshalb hält der Beobachter das Zurücksetzen auf; im Formular steht, was gespeichert wurde.
 */
function baueFormstand(): Formstand {
  const hoerer = new Set<() => void>();
  let stand = LEER;
  let form: HTMLFormElement | null = null;
  let ausgang: string | null = null;
  let letzter = '';
  let beruehrt = false;
  /** Inhalt beim letzten Absenden, und ob danach weitergeschrieben wurde */
  let gesendet: string | null = null;
  let nachgelegt = false;
  let bild = 0;

  const pruefe = () => {
    bild = 0;
    if (!form) return;
    const werte = lies(form);
    const text = JSON.stringify(werte);
    if (!beruehrt || ausgang === null) ausgang = text;
    const offen = text !== ausgang;
    if (stand.werte && offen === stand.offen && text === letzter) return;
    letzter = text;
    stand = { offen, werte };
    hoerer.forEach((h) => h());
  };
  const bald = () => {
    if (!bild) bild = requestAnimationFrame(pruefe);
  };
  const beruehre = () => {
    beruehrt = true;
    nachgelegt = true;
    bald();
  };
  const klick = (e: Event) => {
    if (e.target instanceof Element && e.target.closest('button:not([type=submit])')) beruehre();
  };
  // Eine Reihe am Griff ziehen (`Zuggriff`) endet weder mit einem Klick noch mit einem `input`
  const greife = (e: Event) => {
    if (e.target instanceof Element && e.target.closest('[data-griff]')) beruehre();
  };
  const taste = (e: Event) => {
    if (e.target instanceof HTMLElement && e.target.isContentEditable) beruehre();
  };
  const sende = () => {
    if (form) gesendet = JSON.stringify(lies(form));
    nachgelegt = false;
  };
  const behalte = (e: Event) => e.preventDefault();

  return {
    abonniere: (rueckruf) => {
      hoerer.add(rueckruf);
      return () => hoerer.delete(rueckruf);
    },
    stand: () => stand,
    verbinde: (neu) => {
      form = neu;
      const waechter = new MutationObserver(bald);
      waechter.observe(neu, { subtree: true, childList: true, attributes: true, attributeFilter: ['value', 'checked'] });
      for (const art of EINGABEN) neu.addEventListener(art, beruehre);
      neu.addEventListener('click', klick);
      neu.addEventListener('pointerdown', greife);
      neu.addEventListener('keydown', taste);
      neu.addEventListener('submit', sende);
      neu.addEventListener('reset', behalte);
      bald();
      return () => {
        waechter.disconnect();
        for (const art of EINGABEN) neu.removeEventListener(art, beruehre);
        neu.removeEventListener('click', klick);
        neu.removeEventListener('pointerdown', greife);
        neu.removeEventListener('keydown', taste);
        neu.removeEventListener('submit', sende);
        neu.removeEventListener('reset', behalte);
        cancelAnimationFrame(bild);
        bild = 0;
        form = null;
      };
    },
    uebernimm: () => {
      if (nachgelegt && gesendet !== null) ausgang = gesendet;
      else beruehrt = false;
      bald();
    },
  };
}

/** Stand eines Formulars. `gespeichert`: Zeitpunkt der letzten erfolgreichen Speicherung (Antwort der Server Action). */
export function useFormstand(formRef: RefObject<HTMLFormElement | null>, gespeichert?: number): Formstand {
  const [formstand] = useState(baueFormstand);
  useEffect(() => (formRef.current ? formstand.verbinde(formRef.current) : undefined), [formRef, formstand]);
  useEffect(() => {
    if (gespeichert) formstand.uebernimm();
  }, [gespeichert, formstand]);
  return formstand;
}

export const useUngespeichert = (formstand: Formstand): boolean =>
  useSyncExternalStore(
    formstand.abonniere,
    () => formstand.stand().offen,
    () => false,
  );

/** Werte des Formulars beim Schreiben; bis zum ersten Lesen gilt `anfang` */
export const useFormwerte = (formstand: Formstand, anfang: Feldwerte): Feldwerte =>
  useSyncExternalStore(
    formstand.abonniere,
    () => formstand.stand().werte,
    () => null,
  ) ?? anfang;
