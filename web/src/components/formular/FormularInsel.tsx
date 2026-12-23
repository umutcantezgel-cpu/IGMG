'use client';

import { type InputEvent, useActionState, useEffect, useRef, useState, type ReactNode } from 'react';
import type { FormularAntwort } from '@/lib/formulare/ergebnis';

/**
 * Wer ein rot markiertes Feld ausfüllt, sieht die Markierung sofort verschwinden (geprüft wird weiter erst auf dem Server). Die
 * Felder rendert der Server; deshalb steht der Vermerk am Element und wird vor dem Absenden zurückgenommen, damit React beim
 * nächsten Fehler denselben Stand vorfindet.
 */
function behoben(e: InputEvent<HTMLFormElement>) {
  const feld = e.target as Partial<HTMLInputElement> & HTMLElement;
  const markiert = feld.closest<HTMLElement>('[aria-invalid="true"]');
  const kaestchen = feld.type === 'checkbox' || feld.type === 'radio';
  if (!markiert || !(kaestchen ? feld.checked : feld.value?.trim() && feld.validity?.valid)) return;
  markiert.setAttribute('aria-invalid', 'false');
  const text = document.getElementById(`${markiert.matches('fieldset') ? markiert.querySelector('input')?.id : markiert.id}-fehler`);
  text?.parentElement?.setAttribute('data-behoben', '');
}
function zuruecknehmen(form: HTMLFormElement) {
  form.querySelectorAll('[aria-invalid="false"]').forEach((el) => el.setAttribute('aria-invalid', 'true'));
  form.querySelectorAll('[data-behoben]').forEach((el) => el.removeAttribute('data-behoben'));
}

/**
 * Einzige Client-Insel öffentlicher Formulare (E-028, K-12): hält den Action-Zustand und zeigt die Ansicht, die die
 * Action auf dem Server gerendert hat – zuerst `children` (Felder vom Server), danach `antwort.ansicht`.
 * Bleibt an derselben Stelle im Baum, auch wenn die Seite nach dem Absenden neu rendert (z. B. „ausgebucht“) –
 * die Erfolgsmeldung bleibt dann sichtbar. Mit `geschwister` steht sie in einem Formular derselben Action (nächstes Kind anmelden). Fokus nach jeder Antwort auf `[data-fokus]`; mehrstufige Formulare rollen dabei an den
 * Anfang der Schritte (oder zu der Stelle mit `data-fokus="hier"`, der geänderten Angabe), und ab dem zweiten Schritt ist der
 * Hinweis der Vorführung nur noch eine Zeile zum Aufklappen.
 * Ohne JavaScript erscheint `ohneSkript` (Anker für `zurueckOhneSkript()`): ALTCHA läuft nur im Browser.
 * `hinweis` steht über dem Formular, solange es zu sehen ist (nicht nach dem Erfolg) – jede Seite gibt dort
 * `<FormularTestHinweis />` mit (Vorführung, ADR 0052 Nr. 9; außerhalb der Vorführung leer).
 * Next hebt verlassene Seiten auf (`<Activity>`). Eine Dankesseite mit Angaben der Familie (`geschwister`) darf dort nicht liegen
 * bleiben: Wer die Seite verlässt und wiederkommt, bekommt das leere Formular.
 */
export function FormularInsel(props: Angaben) {
  const [runde, setRunde] = useState(0);
  return <Formular key={runde} {...props} beimVerlassen={() => setRunde((r) => r + 1)} />;
}

type Angaben = {
  aktion: (vorher: FormularAntwort | null, fd: FormData) => Promise<FormularAntwort>;
  /** Hinweis, wenn JavaScript fehlt (Text aus `formulare.ohneSkript`). */
  ohneSkript: string;
  /** Auf dem Server gerendert, über dem Formular (`FormularTestHinweis`). */
  hinweis?: ReactNode;
  children?: ReactNode;
};

function Formular({ aktion, ohneSkript, hinweis, children, beimVerlassen }: Angaben & { beimVerlassen: () => void }) {
  const [antwort, absenden, laeuft] = useActionState(aktion, null);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!antwort) return;
    const ziel = ref.current?.querySelector<HTMLElement>('[data-fokus]');
    const schritte = ziel?.closest<HTMLElement>('[data-schritt]');
    if (schritte && schritte.dataset.schritt !== '0') {
      const hinweisblatt = ref.current?.querySelector<HTMLDetailsElement>('details[data-testversion]');
      hinweisblatt?.setAttribute('data-gleich', '');
      hinweisblatt?.removeAttribute('open');
    }
    ziel?.focus({ preventScroll: Boolean(schritte) });
    (ziel?.dataset.fokus === 'hier' ? ziel : schritte)?.scrollIntoView({ block: 'start' });
  }, [antwort]);
  const wegwerfen = useRef<(() => void) | undefined>(undefined);
  useEffect(() => {
    wegwerfen.current = antwort?.geschwister ? beimVerlassen : undefined;
  });
  // Räumt nur beim Verlassen auf, nicht bei der nächsten Antwort
  useEffect(() => () => wegwerfen.current?.(), []);
  if (!antwort && !children) return null;
  return (
    <div ref={ref}>
      <noscript>
        <p id="ohne-skript" className="mb-4 rounded-md border border-warnung bg-warnung-toenung p-4">
          {ohneSkript}
        </p>
      </noscript>
      {antwort?.status === 'erfolg' ? (
        antwort.geschwister ? (
          <form action={absenden} aria-busy={laeuft}>
            {antwort.ansicht}
          </form>
        ) : (
          antwort.ansicht
        )
      ) : (
        <>
          {hinweis}
          <form
            action={absenden}
            onInput={behoben}
            onSubmit={(e) => zuruecknehmen(e.currentTarget)}
            className="relative flex flex-col gap-4"
            noValidate
          >
            {antwort?.ansicht ?? children}
          </form>
        </>
      )}
    </div>
  );
}
