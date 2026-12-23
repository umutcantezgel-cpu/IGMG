'use client';

import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useSyncExternalStore, type ReactNode } from 'react';
import { HADITH_STELLE, leseStelle } from './lesestelle';

const lies = () => {
  try {
    return window.localStorage.getItem(HADITH_STELLE);
  } catch {
    return null;
  }
};
const abonniere = (neu: () => void) => {
  window.addEventListener('storage', neu);
  return () => window.removeEventListener('storage', neu);
};

/** Verweis zur gemerkten Stelle; markiert den Rücken dieses Buchs im Regal desselben Abschnitts (`data-gelesen`). */
export function LesebandInsel({
  texte,
  pfadBuch,
  pfadTeil,
  band,
}: {
  texte: { titel: string; stelle: string; stelleBuch: string };
  /** Adressmuster vom Server (`__b__`, `__t__`) */
  pfadBuch: string;
  pfadTeil: string;
  band: ReactNode;
}) {
  const s = leseStelle(useSyncExternalStore(abonniere, lies, () => null));
  const buch = s?.buch;
  const link = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const ruecken = link.current?.closest('[data-regal]')?.querySelector(`[data-buch="${buch}"]`);
    ruecken?.setAttribute('data-gelesen', '');
    return () => ruecken?.removeAttribute('data-gelesen');
  }, [buch]);
  if (!s) return null;
  const pfad = (s.teil > 1 ? pfadTeil.replace('__t__', String(s.teil)) : pfadBuch).replace('__b__', String(s.buch));
  return (
    <Link ref={link} href={`${pfad}#h-${s.nummer}`} prefetch={false} className="leseband-weg group">
      {band}
      <span className="flex flex-col">
        <span className="text-18 leading-snug">{texte.titel}</span>
        <span className="font-display text-24 leading-tight font-bold md:text-30">
          {(s.hadith ? texte.stelle : texte.stelleBuch).replace('{buch}', String(s.buch)).replace('{hadith}', String(s.hadith))}
        </span>
      </span>
      <ArrowRight aria-hidden className="size-6 shrink-0 motion-safe:transition motion-safe:group-hover:translate-x-1" />
    </Link>
  );
}
