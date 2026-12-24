'use client';

import { type ComponentProps, useEffect, useRef, useState } from 'react';
import type { Zeitmeister } from './Zeitmeister';

/** Lädt die Uhr erst, wenn jemand die Frage aufklappt: Vorher geht keine Anfrage hinaus. Jedes Öffnen misst neu. */
export function ZeitmeisterBeiTipp(props: ComponentProps<typeof Zeitmeister>) {
  const huelle = useRef<HTMLDivElement>(null);
  const [Teil, setTeil] = useState<typeof Zeitmeister | null>(null);
  const [offen, setOffen] = useState(false);
  useEffect(() => {
    const klappe = huelle.current?.closest('details');
    if (!klappe) return;
    const beiKlappe = () => {
      setOffen(klappe.open);
      if (klappe.open) void import('./Zeitmeister').then((m) => setTeil(() => m.Zeitmeister));
    };
    if (klappe.open) beiKlappe();
    klappe.addEventListener('toggle', beiKlappe);
    return () => klappe.removeEventListener('toggle', beiKlappe);
  }, []);
  return (
    <div ref={huelle} className="min-h-36 noscript:hidden">
      {Teil && offen ? <Teil {...props} /> : null}
    </div>
  );
}
