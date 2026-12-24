'use client';

import { useEffect, useRef } from 'react';

/**
 * Nach dem Erteilen oder Widerrufen faltet sich der Bogen wieder zu; der Blick liegt dann auf dem Siegel und der Meldung, und wo eben
 * der eine Knopf war, steht nicht plötzlich der andere unter dem Finger. Ohne Browser-Programm ist der Bogen nach dem Laden ohnehin zu.
 */
export function BlattZu() {
  const ort = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const blatt = ort.current?.closest('li')?.querySelector('details');
    if (!blatt?.open) return;
    blatt.open = false;
    // Der Knopf mit dem Fokus ist weg: Er geht auf die Zeile, zu der er gehörte
    blatt.querySelector('summary')?.focus({ preventScroll: true });
  }, []);
  return <span ref={ort} hidden />;
}
