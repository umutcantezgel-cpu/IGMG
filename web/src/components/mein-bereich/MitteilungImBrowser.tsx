'use client';

import { useState, useSyncExternalStore } from 'react';
import { mitteilungEingeschaltet, setzeMitteilung } from './mitteilung';

type Zustand = 'pruefen' | 'an' | 'aus' | 'verweigert' | 'nicht';
export type MitteilungTexte = Record<Exclude<Zustand, 'pruefen'>, string> & { schalter: string };

function lage(): Zustand {
  if (typeof Notification === 'undefined') return 'nicht';
  if (Notification.permission === 'denied') return 'verweigert';
  return Notification.permission === 'granted' && mitteilungEingeschaltet() ? 'an' : 'aus';
}

const ohneAbo = () => () => undefined;

/**
 * „Hinweis auch als Mitteilung des Browsers“ (F-38) als Schalter: je Gerät. Die Erlaubnis des Browsers wird nur nach dem
 * Einschalten erfragt – nie beim Laden. Ausschalten löscht nur den Merker; die Erlaubnis selbst nimmt der Browser in seinen
 * Website-Einstellungen zurück. Auf dem Server und beim Hydrieren ist der Schalter gesperrt (Zustand „pruefen“); kann oder darf
 * der Browser nichts zeigen, steht statt des Schalters der Grund.
 */
export function MitteilungImBrowser({
  texte,
  zeile,
}: {
  texte: MitteilungTexte;
  /** Klasse der Schalterzeile (vom Server) */ zeile: string;
}) {
  const basis = useSyncExternalStore(ohneAbo, lage, () => 'pruefen' as Zustand);
  const [eigen, setEigen] = useState<Zustand | null>(null);
  const zustand = eigen ?? basis;

  async function umschalten() {
    if (zustand === 'an') {
      setzeMitteilung(false);
      return setEigen('aus');
    }
    if (typeof Notification === 'undefined') return setEigen('nicht');
    const erlaubnis = await Notification.requestPermission();
    if (erlaubnis === 'granted') setzeMitteilung(true);
    setEigen(erlaubnis === 'granted' ? 'an' : erlaubnis === 'denied' ? 'verweigert' : 'aus');
  }

  return (
    <div className="flex flex-col gap-1">
      {zustand === 'verweigert' || zustand === 'nicht' ? null : (
        <button
          type="button"
          role="switch"
          aria-checked={zustand === 'an'}
          disabled={zustand === 'pruefen'}
          onClick={() => void umschalten()}
          className={zeile}
        >
          {texte.schalter}
          <span aria-hidden className="schalter" />
        </button>
      )}
      <p role="status" className="min-h-6 max-w-text text-16 text-tinte-2">
        {zustand === 'pruefen' ? '' : texte[zustand]}
      </p>
    </div>
  );
}
