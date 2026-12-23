'use client';

import '@/app/gestaltung/ablegen.css';
import { type ReactNode, useSyncExternalStore } from 'react';
import { abonniere, alsApp, geraet, type Geraet, istAbgelegt, kannAblegen, legeAb } from '@/lib/pwa/ablegen';

const nein = () => false;

/**
 * Streifen „Auf das Telefon legen“ (Welle 20, D3): Auf Android legt ein echter Knopf die Seite ab, sobald der Browser es anbietet,
 * sonst stehen die zwei Schritte des Geräts da; am Rechner die beider Geräte. Kein Fenster, keine Erinnerung.
 */
export function Ablegestreifen({
  texte,
  kopf,
  schritte,
  bild,
}: {
  texte: { knopf: string; fertig: string };
  kopf: ReactNode;
  schritte: Record<'iphone' | 'android', ReactNode>;
  bild: ReactNode;
}) {
  const g = useSyncExternalStore<Geraet>(abonniere, geraet, () => 'rechner');
  const mitKnopf = useSyncExternalStore(abonniere, kannAblegen, nein);
  const fertig = useSyncExternalStore(abonniere, istAbgelegt, nein);
  const app = useSyncExternalStore(abonniere, alsApp, nein);
  if (app) return null;
  return (
    <section aria-labelledby="aufs-telefon" className="ablegen bg-gruen-100 text-tinte">
      <div className="ablegen-inhalt">
        <div className="ablegen-text">
          {kopf}
          {fertig ? null : mitKnopf ? (
            <button
              type="button"
              onClick={legeAb}
              className="inline-flex min-h-16 druck cursor-pointer items-center justify-center self-start rounded-pill bg-gruen-950 px-8 text-20 font-bold text-weiss transition-colors duration-(--dauer-rueckmeldung) hover:bg-gruen-800"
            >
              {texte.knopf}
            </button>
          ) : (
            <div className="ablegen-wege">
              {g === 'android' ? null : schritte.iphone}
              {g === 'iphone' ? null : schritte.android}
            </div>
          )}
          <p role="status" className="text-20 font-bold empty:hidden">
            {fertig ? texte.fertig : ''}
          </p>
        </div>
        {bild}
      </div>
    </section>
  );
}
