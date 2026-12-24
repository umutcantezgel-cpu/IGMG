'use client';

import { ArrowLeft } from 'lucide-react';
import { useEffect, useSyncExternalStore } from 'react';
import { lernwegGemerkt, merkeLernweg } from './lernweg-merker';

/** Merkt sich in „Mein Bereich“, ob es einen Lernweg gibt, zu dem die Übungsseite zurückführen kann. Rendert nichts. */
export function MerkeLernweg({ an }: { an: boolean }) {
  useEffect(() => merkeLernweg(an), [an]);
  return null;
}

const ohneAenderung = () => () => {};

/**
 * „Mein Lernweg“ über der Übung (Welle 21, D6): Wer durch das Tor auf dem Lernweg hierherkam, findet zurück. Alle anderen sehen nichts –
 * die Seite bleibt statisch, erst der Browser weiß es.
 */
export function Lernwegrueckweg({ href, text }: { href: string; text: string }) {
  if (!useSyncExternalStore(ohneAenderung, lernwegGemerkt, () => false)) return null;
  return (
    <a
      href={href}
      className="mb-4 inline-flex min-h-12 druck items-center gap-2 rounded-pill border-2 border-gruen-950 px-5 text-18 font-bold text-gruen-950 no-underline transition-colors duration-(--dauer-rueckmeldung) hover:bg-gruen-950 hover:text-weiss"
    >
      <ArrowLeft aria-hidden className="size-5 shrink-0" />
      {text}
    </a>
  );
}
