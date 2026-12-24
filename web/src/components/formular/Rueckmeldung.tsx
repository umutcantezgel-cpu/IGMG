import '@/app/gestaltung/formular.css';
import '@/app/gestaltung/platz.css';
import { CircleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { Gitter } from '@/components/website/ornament/Gitter';
import { Zustandsgrafik } from '@/components/website/Zustandsgrafik';
import { cn } from '@/lib/utils';
import { feldId } from './Felder';

/**
 * Rückmeldung nach dem Absenden (K-07, FormWizard.dc.html), auf dem Server gerendert (E-028): Fehler-Zusammenfassung
 * mit Sprungverweisen bzw. Erfolg, beide treten auf (`tritt-auf`). `data-fokus` – `FormularInsel` setzt den Fokus nach jeder Antwort dorthin.
 * `felder` ordnet Feldnamen ihre Beschriftung zu, `texte.fehler` übersetzt Fehlerschlüssel.
 */
export function FehlerZusammenfassung({
  fehler,
  feldFehler,
  felder,
  texte,
}: {
  fehler: string;
  feldFehler?: Record<string, string>;
  felder: Record<string, string>;
  texte: { fehler: Record<string, string>; zusammenfassung: string };
}) {
  const liste = Object.entries(feldFehler ?? {});
  return (
    <div
      data-fokus
      tabIndex={-1}
      role="alert"
      className="tritt-auf flex items-start gap-4 rounded-md border-2 border-fehler bg-fehler-toenung p-5 outline-none"
    >
      <CircleAlert aria-hidden className="mt-0.5 size-6 shrink-0 text-fehler" />
      <div className="flex min-w-0 flex-col gap-1">
        <p className="text-20 font-bold text-fehler">{texte.fehler[fehler] ?? texte.zusammenfassung}</p>
        {liste.length ? (
          <ul className="list-disc pl-5 text-18">
            {liste.map(([feld, schluessel]) => {
              const name = feld.split('.')[0];
              return (
                <li key={feld}>
                  <a href={`#${feldId(name)}`} className="text-tinte underline">
                    {/* Nach einer Frage („Worum geht es?“) kein Doppelpunkt */}
                    {(felder[name] ?? name).replace(/[^?]$/, '$&:')} {texte.fehler[schluessel] ?? texte.fehler.ungueltig}
                  </a>
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>
    </div>
  );
}

/** Kurze Erfolgsmeldung (einstufige Formulare, z. B. Veranstaltungsanmeldung in der Seitenspalte). */
export function Erfolg({ text }: { text: string }) {
  return (
    <div
      data-fokus
      tabIndex={-1}
      role="status"
      className="tritt-auf flex items-center gap-4 rounded-md bg-gruen-950 p-5 text-20 font-bold text-weiss outline-none"
    >
      <Zustandsgrafik art="erfolg" groesse={64} />
      <p>{text}</p>
    </div>
  );
}

/**
 * Erfolgsansicht mehrstufiger Formulare (FormWizard.dc.html:16–24): tiefgrüne Tafel mit goldenem Gitter, Zustandsgrafik „erfolg“ (B-11,
 * tritt mit `tritt-auf` auf), Überschrift, Text, optional „So geht es weiter“ und Verweise (erster gefüllt, weitere
 * umrandet).
 */
export function ErfolgsAnsicht({
  titel,
  text,
  weiter,
  verweise = [],
  aktion,
  wand,
  bild,
}: {
  titel: string;
  text: string;
  weiter?: { titel: string; schritte: string[] };
  verweise?: { href: string; label: string }[];
  /** erster Knopf vor den Verweisen, z. B. „Geschwisterkind anmelden“; die Verweise sind dann alle umrandet */
  aktion?: ReactNode;
  /** fertige Fliesenwand (`FormularMosaik fertig`); ohne sie steht das goldene Gitter hinter dem Text */
  wand?: ReactNode;
  /** Gegenstand statt Zeichen und Wand, z. B. die geschlossene Schultasche; ab lg rechts neben dem Text */
  bild?: ReactNode;
}) {
  return (
    <section
      data-fokus
      data-formular-fertig
      tabIndex={-1}
      role="status"
      aria-labelledby="formular-erfolg"
      className={cn(
        'tritt-auf relative isolate flex flex-col items-start gap-5 overflow-clip rounded-lg bg-gruen-950 p-6 text-weiss outline-none md:p-14',
        bild && 'lg:min-h-96 lg:justify-center lg:pr-112',
      )}
    >
      {wand ? <div className="erfolg-wand w-60 max-w-full rounded-md bg-papier p-1.5 md:w-80">{wand}</div> : null}
      <div className={cn(wand && 'erfolg-gitter')}>
        <Gitter
          art="acht"
          groesse={151}
          winkel={67.5}
          strich={1.4}
          className="absolute inset-0 -z-10 size-full platte-auslauf text-gold opacity-80"
        />
        {bild ? null : <Zustandsgrafik art="erfolg" groesse={128} />}
      </div>
      {bild ? <div className="w-44 lg:absolute lg:right-20 lg:bottom-14 lg:w-80">{bild}</div> : null}
      <h2 id="formular-erfolg" className="max-w-einleitung text-display-2 font-bold text-balance">
        {titel}
      </h2>
      <p className="max-w-text text-20 text-pretty md:text-24">{text}</p>
      {weiter ? (
        <div className="max-w-text border-t-2 border-gold pt-4">
          <h3 className="mb-2 text-24 font-bold">{weiter.titel}</h3>
          <ol className="flex list-decimal flex-col gap-2 pl-6 text-18">
            {weiter.schritte.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </div>
      ) : null}
      {aktion}
      {verweise.length ? (
        <div className="flex flex-wrap gap-3">
          {verweise.map((v, i) => (
            <a
              key={v.href}
              href={v.href}
              className={
                i === 0 && !aktion
                  ? 'inline-flex min-h-14 druck items-center rounded-pill border-2 border-weiss bg-weiss px-7 text-20 font-bold text-tinte no-underline outline-weiss transition duration-(--dauer-rueckmeldung) hover:bg-gruen-100 hover:text-tinte'
                  : 'inline-flex min-h-14 druck items-center rounded-pill border-2 border-weiss px-7 text-20 font-bold text-weiss no-underline outline-weiss transition duration-(--dauer-rueckmeldung) hover:bg-weiss hover:text-tinte'
              }
            >
              {v.label}
            </a>
          ))}
        </div>
      ) : null}
    </section>
  );
}
