'use client';

import { Check, Save } from 'lucide-react';
import { type ComponentProps, useEffect, useState } from 'react';
import { klassen } from '@/lib/klassen';

const SCHICHT =
  'col-start-1 row-start-1 inline-flex items-center justify-center gap-2 transition duration-(--dauer-geste) ease-(--ease-feder) motion-reduce:transition-none';

/**
 * Ein Speicherknopf, der antwortet (Welle 21): im Umriss, solange nichts zu speichern ist, gefüllt, sobald etwas offen ist, nach
 * dem Speichern zwei Sekunden Häkchen und „Gespeichert“. Auslösen lässt er sich immer; während des Speicherns ist er nur über
 * `aria-disabled` gesperrt, sonst fiele der Fokus auf die Seite. Beide Worte liegen übereinander, der Knopf behält seine Breite;
 * sein Name bleibt das Wort zum Speichern, angesagt wird der Stand daneben (role=status). `gespeichert` ist der Zeitpunkt der
 * letzten Speicherung.
 */
export function Speichergriff({
  offen,
  laeuft,
  gespeichert,
  fertig,
  gross = false,
  ohneZeichen = false,
  className,
  onClick,
  children,
  ...rest
}: Omit<ComponentProps<'button'>, 'disabled'> & {
  offen: boolean;
  laeuft: boolean;
  gespeichert?: number;
  /** „Gespeichert“ */
  fertig: string;
  gross?: boolean;
  ohneZeichen?: boolean;
}) {
  const [gezeigt, setGezeigt] = useState<number>();
  useEffect(() => {
    if (!gespeichert) return;
    const uhr = setTimeout(() => setGezeigt(gespeichert), 2000);
    return () => clearTimeout(uhr);
  }, [gespeichert]);
  const voll = offen || laeuft;
  const frisch = !voll && gespeichert !== undefined && gezeigt !== gespeichert;
  return (
    <button
      type="submit"
      {...rest}
      data-offen={voll || undefined}
      aria-disabled={laeuft || undefined}
      onClick={(e) => {
        if (laeuft) e.preventDefault();
        else onClick?.(e);
      }}
      className={klassen(
        'inline-grid shrink-0 druck cursor-pointer place-items-center rounded-pill border-2 leading-tight font-bold transition-colors duration-(--dauer-rueckmeldung) aria-disabled:cursor-progress',
        gross ? 'min-h-14 px-8 text-20 gross:px-4' : 'min-h-12 px-6 text-18 gross:px-4',
        voll ? 'border-transparent bg-gruen-950 text-weiss hover:bg-gruen-800' : 'border-tinte bg-weiss text-tinte hover:bg-gruen-50',
        className,
      )}
    >
      <span className={klassen(SCHICHT, frisch && '-translate-y-2 opacity-0')}>
        {ohneZeichen ? null : <Save aria-hidden className="size-5 shrink-0" />}
        <span>{children}</span>
      </span>
      <span aria-hidden className={klassen(SCHICHT, 'whitespace-nowrap text-gruen-800', !frisch && 'translate-y-2 opacity-0')}>
        <Check className="speicherhaken size-5 shrink-0" />
        {fertig}
      </span>
    </button>
  );
}
