'use client';

import '@/app/gestaltung/handbuch.css';
import { X } from 'lucide-react';
import { type MouseEvent, type ReactNode, useRef, useState } from 'react';
import { ruhig } from '@/lib/gestaltung/takt';
import type { Kapiteltexte } from './texte';

const inSicht = (e: Element) => {
  const r = e.getBoundingClientRect();
  return r.top >= 0 && r.bottom <= innerHeight;
};

/** Schritt und Ziffer heben sich gemeinsam; noch einmal getippt, legen sie sich wieder */
function hebe(wurzel: HTMLElement, bild: string, nr: string, hin: 'bild' | 'schritt', mitTaste: boolean) {
  const schritt = wurzel.querySelector<HTMLElement>(`[data-fuer="${bild}"] > [data-schritt="${nr}"]`);
  const ziffer = wurzel.querySelector<HTMLElement>(`[data-bild="${bild}"] [data-ziffer="${nr}"]`);
  const war = ziffer?.hasAttribute('data-hervor') && !mitTaste;
  for (const e of wurzel.querySelectorAll('[data-hervor]')) e.removeAttribute('data-hervor');
  if (war) return;
  schritt?.setAttribute('data-hervor', '');
  ziffer?.setAttribute('data-hervor', '');
  const ziel = hin === 'bild' ? ziffer : schritt;
  if (ziel && !inSicht(ziel)) ziel.scrollIntoView({ block: 'center', behavior: ruhig() ? 'auto' : 'smooth' });
  if (mitTaste) schritt?.querySelector<HTMLElement>('.hb-nummer')?.focus({ preventScroll: true });
}

/**
 * Antwortet auf Tipper in Kapiteln, die der Server oder das Blatt gezeichnet hat: Schritt hebt Ziffer, Ziffer hebt Schritt, das Bild wird
 * groß. Ein Lauscher für alles darin; die Kapitel selbst bleiben ohne Browser-Code. `beiSchritt` darf einen Tipp selbst
 * beantworten (im Blatt rollt dann die Seite zu ihrer Stelle) und liefert dafür `true`.
 */
export function Kapitelhand({
  children,
  texte,
  beiSchritt,
  className,
}: {
  children: ReactNode;
  texte: Pick<Kapiteltexte, 'schliessen'>;
  beiSchritt?: (nr: number, bild: string) => boolean;
  className?: string;
}) {
  const wurzel = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const flaeche = useRef<HTMLDivElement>(null);
  const [name, setName] = useState('');

  const vergroessere = (figur: HTMLElement) => {
    const aufnahme = figur.querySelector('.hb-aufnahme');
    if (!aufnahme) return;
    // Eine Kopie genügt: Das Bild ist schon geladen, und die Ziffern sitzen in Prozent
    const kopie = aufnahme.cloneNode(true) as HTMLElement;
    kopie.dataset.bild = figur.dataset.bild;
    for (const e of kopie.querySelectorAll('[data-hervor]')) e.removeAttribute('data-hervor');
    flaeche.current?.replaceChildren(kopie);
    setName(figur.querySelector('img')?.alt ?? '');
    dialog.current?.showModal();
  };

  const tippe = (e: MouseEvent<HTMLDivElement>) => {
    const ort = e.target as Element;
    const w = wurzel.current;
    if (!w || ort.closest('a, summary, dialog')) return;
    const ziffer = ort.closest<HTMLElement>('[data-ziffer]');
    const figur = ort.closest<HTMLElement>('[data-bild]');
    if (figur && ziffer) return hebe(w, figur.dataset.bild!, ziffer.dataset.ziffer!, 'schritt', false);
    if (figur) return ort.closest('.hb-blattrand') ? vergroessere(figur) : undefined;
    const schritt = ort.closest<HTMLElement>('[data-schritt]');
    const bild = schritt?.closest<HTMLElement>('[data-fuer]')?.dataset.fuer;
    // Wer Text markiert, tippt nicht
    if (!schritt || !bild || ort.closest('[data-eigen]') || !getSelection()?.isCollapsed) return;
    if (beiSchritt?.(Number(schritt.dataset.schritt), bild)) return;
    // `detail` 0: mit der Taste ausgelöst, dann bleibt der Fokus sicher am Schritt
    hebe(w, bild, schritt.dataset.schritt!, 'bild', e.detail === 0);
  };

  /** Im großen Bild führt eine Ziffer zurück zu ihrem Schritt */
  const tippeGross = (e: MouseEvent<HTMLDialogElement>) => {
    const ort = e.target as Element;
    const ziffer = ort.closest<HTMLElement>('[data-ziffer]');
    if (ort === dialog.current) return dialog.current?.close();
    if (!ziffer || !wurzel.current) return;
    const bild = ziffer.closest<HTMLElement>('[data-bild]')!.dataset.bild!;
    dialog.current?.close();
    hebe(wurzel.current, bild, ziffer.dataset.ziffer!, 'schritt', true);
  };

  return (
    <div ref={wurzel} onClick={tippe} className={className}>
      {children}
      <dialog ref={dialog} aria-label={name} onClick={tippeGross} onClose={() => flaeche.current?.replaceChildren()} className="hb-gross">
        <div ref={flaeche} className="hb-grossbild" />
        <button type="button" onClick={() => dialog.current?.close()} className="hb-grosszu druck">
          <X aria-hidden className="size-6" />
          <span className="sr-only">{texte.schliessen}</span>
        </button>
      </dialog>
    </div>
  );
}
