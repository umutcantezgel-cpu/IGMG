import { CirclePause, Clock, Lock } from 'lucide-react';
import type { RefObject } from 'react';
import type { SchreibGrund } from '@/lib/chat/regeln';

/**
 * Hinweisband über dem gesperrten Eingabefeld (GC-1): Symbol, Grund und – bei „geschlossen“ – die Wiederöffnungszeit.
 * Solange es steht, ist es die einzige Statusmeldung des Fensters; eine weitere Meldung (z. B. „gemeldet“) steht darin.
 */
export function SperrBand({
  ref,
  grund,
  text,
  wiederAb,
  zusatz = null,
}: {
  ref?: RefObject<HTMLDivElement | null>;
  grund: SchreibGrund;
  text: string;
  wiederAb: string;
  zusatz?: string | null;
}) {
  // Uhr für Zeitfenster und Stummschaltung, Pause für Pausen, sonst Schloss
  const klasse = 'mt-0.5 size-6 shrink-0';
  return (
    <div ref={ref} role="status" tabIndex={-1} className="flex items-start gap-3 bg-gold px-4 py-3 text-tinte">
      {grund === 'geschlossen' || grund === 'stumm' ? (
        <Clock aria-hidden className={klasse} />
      ) : grund === 'pausiert' || grund === 'notfallpause' ? (
        <CirclePause aria-hidden className={klasse} />
      ) : (
        <Lock aria-hidden className={klasse} />
      )}
      <p className="flex flex-col text-18">
        <span className="font-bold text-tinte">{text}</span>
        {grund === 'geschlossen' ? <span className="text-16">{wiederAb}</span> : null}
        {zusatz ? <span className="text-16">{zusatz}</span> : null}
      </p>
    </div>
  );
}
