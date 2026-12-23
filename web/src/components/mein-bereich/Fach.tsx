import { ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';
import { klassen } from '@/lib/klassen';

export type FachAngaben = {
  /** Sprungziel (`#passwort`) und Kennung des Fachs */
  id: string;
  titel: string;
  /** Symbol im Griff des Schlüssels */
  zeichen: ReactNode;
  /** Farbe des Griffs, z. B. `bg-zypresse text-weiss` */
  griff: string;
  /** Der Stand in einer Zeile: aktiv, zwei Geräte … */
  stand: ReactNode;
  text?: ReactNode;
};

/**
 * Ein Fach der Konto-Einstellungen: Die Zeile ist ein Schlüssel – Griff mit Zeichen, goldener Schaft, Bart –, das Formular klappt
 * darunter auf (`details`, ohne Browser-Programm). Die `id` steht im Fach und nicht außen: Nur so öffnet der Browser es beim Sprung
 * auf `#id` von selbst. `offen` setzt der Aufrufer bei Fehlern und Rückmeldungen. Ohne Hooks, für Server und Browser.
 */
export function Fach({
  id,
  titel,
  zeichen,
  griff,
  stand,
  text,
  offen = false,
  children,
}: FachAngaben & { offen?: boolean; children: ReactNode }) {
  return (
    <section aria-labelledby={`${id}-titel`} className="bundstueck">
      {/* `open` darf schon vor dem Hydrieren stehen: Der Browser öffnet das Fach beim Sprung selbst */}
      <details data-fach={id} open={offen || undefined} suppressHydrationWarning className="klappblatt">
        <summary className="bundzeile">
          <span className="bundtitel">
            <h2 id={`${id}-titel`} className="min-w-0 text-20 leading-tight font-bold hyphens-auto md:text-24">
              {titel}
            </h2>
            <ChevronDown aria-hidden className="bundpfeil" />
          </span>
          <span aria-hidden className="bundschaft">
            <span className={klassen('bundgriff sternform', griff)}>{zeichen}</span>
            <span className="bundbart" />
          </span>
          <span className="bundstand">{stand}</span>
        </summary>
        <div id={id} className="bundinhalt">
          {text ? <div className="mb-5 max-w-text text-18 text-pretty text-tinte-2">{text}</div> : null}
          {children}
        </div>
      </details>
    </section>
  );
}

/** Stand mit Punkt: an oder aus */
export function Standpunkt({ an, children }: { an: boolean; children: ReactNode }) {
  return (
    <span className="flex items-baseline gap-2">
      <span aria-hidden className={klassen('size-2.5 shrink-0 rounded-pill', an ? 'bg-salbei' : 'border-2 border-rand')} />
      {children}
    </span>
  );
}
