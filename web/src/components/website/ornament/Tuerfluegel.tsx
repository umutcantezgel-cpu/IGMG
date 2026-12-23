import { Holzfeld } from './Holzfeld';

/**
 * Türflügel (ADR 0055): zwei Flügel nach dem Vorbild osmanischer Holztüren mit dem 72°-Muster. Beim Öffnen des Dialogs
 * gleiten sie auseinander (B-03, Übergänge in kopfzeile.css), der Inhalt steht dahinter schon fertig. Rein dekorativ, nie im Weg.
 */
export function Tuerfluegel() {
  return (
    <div aria-hidden className="tuerfluegel pointer-events-none absolute inset-0 z-10 overflow-clip">
      {(['links', 'rechts'] as const).map((seite) => (
        <span key={seite} data-seite={seite} className="absolute inset-y-0 block w-[calc(50%+1px)] overflow-clip bg-gruen-950 p-3">
          <span className="relative block size-full overflow-clip border-3 border-gold">
            <Holzfeld id={`tuer-${seite}`} groesse={170} className="absolute inset-0 size-full" />
          </span>
          <span className="absolute top-1/2 size-9 -translate-y-1/2 bg-papier sternform" />
        </span>
      ))}
    </div>
  );
}
