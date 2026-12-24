'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { GEGENSTAND } from '@/components/mein-bereich/Gegenstaende';
import { Gitter } from '@/components/website/ornament/Gitter';
import { cn } from '@/lib/utils';
import { DINGE } from './dinge';

type Bild = { ding: string; glasur: string };
const KORB: Bild = { ding: 'korb', glasur: 'bg-gruen-950 text-gold' };
const LUPE: Bild = { ding: 'lupe', glasur: 'bg-salbei text-weiss' };

/** Je Bereich der Gegenstand, mit dem dort gearbeitet wird; der längste passende Pfad gewinnt. */
const BILDER: readonly (readonly [pfad: string, bild: Bild])[] = [
  ['eingaenge', { ding: 'faecher', glasur: 'bg-zypresse text-minze' }],
  ['postfach', { ding: 'benachrichtigungen', glasur: 'bg-gruen-950 text-gold' }],
  ['tickets', { ding: 'werkzeug', glasur: 'bg-minze text-gruen-700' }],
  ['ehrenamt', { ding: 'werkzeug', glasur: 'bg-minze text-gruen-700' }],
  ['newsletter', { ding: 'benachrichtigungen', glasur: 'bg-zypresse text-minze' }],
  ['neuigkeiten', { ding: 'unterricht', glasur: 'bg-gold text-gold-tief' }],
  ['seiten', { ding: 'unterricht', glasur: 'bg-gold text-gold-tief' }],
  ['veranstaltungen', { ding: 'veranstaltungen', glasur: 'bg-koralle text-gold' }],
  ['besondere-tage', { ding: 'veranstaltungen', glasur: 'bg-salbei text-weiss' }],
  ['ankuendigungen', { ding: 'trommel', glasur: 'bg-zypresse text-minze' }],
  ['wissen', { ding: 'lesezeichen', glasur: 'bg-zypresse text-minze' }],
  ['weiterleitungen', { ding: 'lernweg', glasur: 'bg-gold text-gold-tief' }],
  ['freigaben', { ding: 'siegel', glasur: 'bg-gruen-950 text-gold' }],
  ['kurse', { ding: 'lesezeichen', glasur: 'bg-zypresse text-minze' }],
  ['gruppen', { ding: 'gruppe', glasur: 'bg-salbei text-weiss' }],
  ['lernende', { ding: 'kinder', glasur: 'bg-gold text-gold-tief' }],
  ['koran', { ding: 'quran', glasur: 'bg-gruen-700 text-gold' }],
  ['hatim', { ding: 'quran', glasur: 'bg-gruen-700 text-gold' }],
  ['medien', { ding: 'rahmen', glasur: 'bg-koralle text-gold' }],
  ['rezitationen', { ding: 'mikrofon', glasur: 'bg-gruen-950 text-gold' }],
  ['anzeige', { ding: 'bildschirm', glasur: 'bg-gold text-gold-tief' }],
  ['gemeinde-konten', { ding: 'konto', glasur: 'bg-zypresse text-minze' }],
  ['benutzer', { ding: 'konto', glasur: 'bg-zypresse text-minze' }],
  ['audit', { ding: 'verwaltung', glasur: 'bg-gruen-950 text-gold' }],
  ['lernapp', { ding: 'lernweg', glasur: 'bg-gold text-gold-tief' }],
];
/** Suchparameter, die nur die Ansicht wechseln, nicht filtern */
const KEINE_FILTER = new Set(['ansicht', 'seite', 'meldung', 'gespeichert', 'geloescht', 'reiter']);

/**
 * Bild einer leeren Liste (ADR 0055): eine Wandnische wie in „Mein Bereich“ mit dem Gegenstand des Bereichs. Im Papierkorb
 * steht der leere Korb, hinter einem Filter die Lupe. Dekorativ – der Satz daneben trägt die Bedeutung.
 */
export function LeerBild({ klein = false, bereich: fest }: { klein?: boolean; /** fester Bereich statt der Adresse */ bereich?: string }) {
  const pfad = usePathname();
  const sp = useSearchParams();
  const bereich = fest ?? pfad.split('/verwaltung/')[1] ?? '';
  const gefiltert = [...sp].some(([k, v]) => v !== '' && !KEINE_FILTER.has(k));
  const { ding, glasur } =
    sp.get('ansicht') === 'papierkorb'
      ? KORB
      : gefiltert
        ? LUPE
        : (BILDER.find(([p]) => bereich === p || bereich.startsWith(`${p}/`))?.[1] ?? { ding: 'gruppe', glasur: 'bg-salbei text-weiss' });
  return (
    <span aria-hidden className={cn('block shrink-0', klein ? 'w-28' : 'w-40 md:w-52')}>
      <span className={cn('nische bogenform', glasur)}>
        <Gitter art="acht" groesse={klein ? 60 : 92} winkel={67.5} strich={1.6} className="absolute inset-0 size-full opacity-35" />
        <span className="nische-licht" />
        <svg viewBox="0 -6 120 126" className="nische-ding">
          {DINGE[ding] ?? GEGENSTAND[ding]}
        </svg>
      </span>
      <span className="nische-brett" />
    </span>
  );
}
