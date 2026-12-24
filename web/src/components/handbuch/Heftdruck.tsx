'use client';

import '@/app/gestaltung/handbuch.css';
import { Printer } from 'lucide-react';

/** Druckt den Band als Heft. Bilder laden sonst erst beim Rollen: Hier warten sie nicht, damit im Heft keines fehlt. */
export function Heftdruck({ text }: { text: string }) {
  const drucke = async () => {
    const bilder = [...document.querySelectorAll<HTMLImageElement>('.hb-band .hb-aufnahme > img')];
    for (const b of bilder) b.loading = 'eager';
    await Promise.race([Promise.allSettled(bilder.map((b) => b.decode())), new Promise((f) => setTimeout(f, 6000))]);
    window.print();
  };
  return (
    <button type="button" onClick={() => void drucke()} className="hb-druckknopf druck">
      <Printer aria-hidden className="size-5" />
      {text}
    </button>
  );
}
