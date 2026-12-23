'use client';

import type { MouseEvent, ReactNode } from 'react';

/**
 * „Besuch vereinbaren“: Der Knopf führt zum Brief, schreibt den Betreff hinein und stellt den Zeiger ins Namensfeld. Ein schon
 * ausgefüllter Betreff bleibt. Ohne Skript oder ohne Formular (nach dem Absenden) ist es ein gewöhnlicher Sprung.
 */
export function BetreffSetzen({ betreff, className, children }: { betreff: string; className?: string; children: ReactNode }) {
  const schreibe = (e: MouseEvent) => {
    const felder = document.querySelector<HTMLFormElement>('#nachricht form')?.elements;
    const name = felder?.namedItem('name');
    const thema = felder?.namedItem('betreff');
    if (!(name instanceof HTMLInputElement)) return;
    e.preventDefault();
    if (thema instanceof HTMLInputElement && !thema.value.trim()) {
      thema.value = betreff;
      thema.dispatchEvent(new Event('input', { bubbles: true }));
    }
    name.focus({ preventScroll: true });
    name.scrollIntoView({ block: 'center' });
  };
  return (
    <a href="#nachricht" onClick={schreibe} className={className}>
      {children}
    </a>
  );
}
