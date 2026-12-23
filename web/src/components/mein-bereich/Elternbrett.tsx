'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { GESEHEN, istNeu, leseGesehen, raeumeEntwuerfe } from '@/components/chat/entwurf';
import { klassen } from '@/lib/klassen';
import { type Brett, briefzeit } from './tagesfolge';

/** Gelesen wird auf der Chatseite: Wer mit „Zurück“ wiederkommt (auch aus dem Seitenspeicher), sieht den neuen Stand. */
function lausche(melde: () => void) {
  const fremd = (e: StorageEvent) => {
    if (e.key === GESEHEN || e.key === null) melde();
  };
  addEventListener('storage', fremd);
  addEventListener('pageshow', melde);
  return () => {
    removeEventListener('storage', fremd);
    removeEventListener('pageshow', melde);
  };
}

/**
 * Samstagsbrett der Eltern (Welle 20, B1): eine Leiste wie das Brett neben der Haustür. Darin steckt, was in der nächsten Stunde dran ist,
 * und je Elternkanal ein Umschlag. Kam seit dem letzten Öffnen auf diesem Gerät etwas, rückt er einmal heraus. Auf ihm steht nur wann –
 * nie was und nie von wem; ob jemand gelesen hat, weiß nur dieses Gerät. Fächer ohne Inhalt gibt es nicht.
 */
export function Elternbrett({ brett: { briefe, worte }, dran, jetzt }: { brett: Brett; dran?: string[]; jetzt: number }) {
  const gesehen = useSyncExternalStore(lausche, leseGesehen, () => null);
  useEffect(() => raeumeEntwuerfe(), []);
  if (!briefe.length && !dran?.length) return null;
  return (
    <div className="elternbrett">
      {dran?.length ? (
        <div className="brettfach">
          <p className="brettzettel">
            <span className="text-16 leading-snug">
              {worte.dran}
              <span className="sr-only">: </span>
            </span>
            {dran.map((titel, i) => (
              <span key={titel} className="font-display text-20 leading-tight font-bold text-balance hyphens-auto">
                {titel}
                {i < dran.length - 1 ? <span className="sr-only">, </span> : null}
              </span>
            ))}
          </p>
        </div>
      ) : null}
      {briefe.map((b) => {
        const neu = gesehen !== null && istNeu(gesehen, b.kennung, b.letzte, jetzt);
        const zeit = briefzeit(b, jetzt, worte);
        return (
          <div key={b.kennung} className="brettfach">
            <a href={b.href} data-neu={neu || undefined} className="elternbrief">
              <span aria-hidden className="briefsiegel sternform" />
              {/* Beide Fassungen liegen übereinander, nur eine ist da: Erst der Browser weiß, ob es Neues gibt, und dabei darf nichts rücken */}
              <span className="grid">
                {[true, false].map((fassung) => (
                  <span
                    key={String(fassung)}
                    className={klassen('col-start-1 row-start-1 flex flex-col gap-0.5', fassung !== neu && 'invisible')}
                  >
                    <span className="font-display text-20 leading-tight font-bold text-balance">{fassung ? worte.neu : worte.kanal}</span>
                    {b.gruppe ? <span className="text-16 leading-snug font-bold">{b.gruppe}</span> : null}
                    <span className="text-16 leading-snug">{fassung ? zeit : `${worte.zuletzt} ${zeit}`}</span>
                  </span>
                ))}
              </span>
            </a>
          </div>
        );
      })}
    </div>
  );
}
