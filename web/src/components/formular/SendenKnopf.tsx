'use client';

import { ArrowRight, Send } from 'lucide-react';
import { useFormStatus } from 'react-dom';
import { LadeStern } from '@/components/website/Zustandsgrafik';
import { klassen } from '@/lib/klassen';

/**
 * Absende-Knopf mit Ladezustand (useFormStatus). Im FormWizard auch „Weiter“ (`symbol="weiter"`, `name="richtung"`).
 * Während des Sendens steht der Lade-Achtstern (B-12) vor dem Text, das Symbol weicht ihm. „Weiter“ und der Weg zurück behalten
 * ihren Text: „Wird gesendet …“ steht nur da, wenn wirklich etwas abgeschickt wird. Rückmeldung: Farbe und
 * Druck über `druck` (B-01, reduziert nur Farbe). `className` wird angehängt (FormWizard: Breite auf dem Telefon volle Breite).
 */
export function SendenKnopf({
  texte,
  symbol = 'senden',
  name,
  wert,
  className,
}: {
  texte: { senden: string; sendet: string };
  symbol?: 'senden' | 'weiter';
  name?: string;
  wert?: string;
  className?: string;
}) {
  const { pending, data } = useFormStatus();
  const weiter = symbol === 'weiter';
  /** Nur der gedrückte Knopf lädt: Bei „Zurück“ oder „Ändern“ steht ein anderer Wert im Formular */
  const laedt = pending && (!name || !data || data.get(name) === wert);
  // Eigener Name: `Symbol` würde das globale Symbol überschatten und den Knopf beim Hydrieren abbrechen.
  const Icon = weiter ? ArrowRight : Send;
  return (
    <button
      type="submit"
      name={name}
      value={wert}
      disabled={pending}
      className={klassen(
        'inline-flex min-h-14 druck cursor-pointer items-center justify-center gap-3 rounded-pill bg-gruen-700 px-8 text-20 font-bold text-weiss transition duration-(--dauer-rueckmeldung) hover:bg-gruen-800 disabled:cursor-wait disabled:opacity-80',
        className,
      )}
    >
      {weiter ? null : laedt ? <LadeStern /> : <Icon aria-hidden className="size-5" />}
      <span>{laedt && !weiter ? texte.sendet : texte.senden}</span>
      {weiter ? laedt ? <LadeStern /> : <Icon aria-hidden className="size-5" /> : null}
    </button>
  );
}
