import '@/app/gestaltung/serlevha.css';
import type { ReactNode } from 'react';
import { Gitter } from '@/components/website/ornament/Gitter';
import { klassen } from '@/lib/klassen';

/** Lange Texte (viele Hadithe) stehen kleiner – religiöse Texte werden nie gekürzt. */
function arabischGroesse(laenge: number): string {
  if (laenge <= 160) return 'text-arabisch-1';
  if (laenge <= 420) return 'text-arabisch-2';
  return 'text-arabisch-3';
}

/**
 * Serlevha (ADR 0055): Handschriften beginnen mit einer reich gerahmten Doppelseite. Zwei `SerlevhaBlatt` liegen am
 * Rechner wie ein aufgeschlagenes Buch nebeneinander, am Telefon untereinander; ein einzelnes steht für sich.
 */
export function Serlevha({ children, doppelt }: { children: ReactNode; doppelt: boolean }) {
  return <div className={klassen('serlevha', doppelt ? 'serlevha-doppelt' : 'max-w-(--container-lesen)')}>{children}</div>;
}

/**
 * Ein Blatt: Muster und Gold nur im Rahmen, das Schriftfeld bleibt leeres Papier. Oben im Rahmen der Titel, unten die
 * Quelle. Koranverse stehen in `--font-quran`, alles andere Arabisch in `--font-arabic`.
 */
export function SerlevhaBlatt({
  id,
  titel,
  arabisch,
  laenge,
  koran = false,
  uebersetzung,
  quelle,
  link,
}: {
  id: string;
  titel: string;
  arabisch: ReactNode;
  laenge: number;
  koran?: boolean;
  uebersetzung: ReactNode;
  quelle: string;
  link: ReactNode;
}) {
  return (
    <article aria-labelledby={id} className={klassen('serlevha-blatt', koran ? 'bg-zypresse' : 'bg-gruen-950')}>
      <Gitter art="acht" groesse={84} winkel={67.5} strich={1.6} className="absolute inset-0 size-full text-gold/55" />
      <h3 id={id} className="serlevha-schild font-display text-20 leading-tight font-bold md:text-24">
        {titel}
      </h3>
      <figure className="serlevha-feld">
        <blockquote
          lang="ar"
          dir="rtl"
          className={klassen('text-center text-balance text-tinte', koran ? 'font-quran' : 'font-arabic', arabischGroesse(laenge))}
        >
          {arabisch}
        </blockquote>
        {uebersetzung}
        {link}
      </figure>
      <p className="serlevha-schild text-18">
        <cite className="font-bold not-italic">{quelle}</cite>
      </p>
    </article>
  );
}
