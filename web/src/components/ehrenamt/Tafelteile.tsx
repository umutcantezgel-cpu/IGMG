import '@/app/gestaltung/tafel.css';
import type { ComponentProps, CSSProperties, ReactNode } from 'react';
import type { Speise } from '@/lib/ehrenamt/symbole';
import { klassen } from '@/lib/klassen';

/**
 * Die Teile der gemeinsamen Tafel (Welle 30): Tuch, Platz, Gedeck, Tischkarte. Ohne Hooks, ohne Übersetzung und ohne Zeichnungen,
 * deshalb auch in Client-Komponenten. Die Speisen selbst liegen im `Speisenvorrat` auf derselben Seite.
 */
type Stand = 'voll' | 'eigen' | 'leer';

/**
 * Ein Teller. Unten liegt immer der leere, darüber der volle: Wechselt `stand`, gleitet der volle vom Tischrand herein oder wieder
 * hinaus, ohne ein Skript und ohne dass beim Laden etwas zappelt. `neu`: kommt als wievielter neu auf den Tisch.
 */
export function Teller({ speise, stand, neu, children }: { speise: Speise; stand: Stand; neu?: number; children?: ReactNode }) {
  const frisch = neu === undefined ? {} : { 'data-neu': true, style: { '--i': neu } as CSSProperties };
  return (
    <span className="tafel-teller" data-teller={stand} {...frisch}>
      <svg viewBox="-100 -100 200 200" className="tafel-leer">
        <use href={`#tafel-${speise}-form`} className="tafel-wurf" />
        <use href={`#tafel-${speise}-leer`} />
      </svg>
      <span className="tafel-kommt">
        <svg viewBox="-100 -100 200 200">
          <use href={`#tafel-${speise}-form`} className="tafel-wurf" />
          {stand === 'eigen' ? (
            <>
              <use href={`#tafel-${speise}-form`} className="tafel-gold" />
              <use href={`#tafel-${speise}-form`} className="tafel-gold" />
            </>
          ) : null}
          <use href={`#tafel-${speise}`} />
        </svg>
        {children}
      </span>
    </span>
  );
}

/**
 * Alle Teller einer Speise: zuerst die der anderen, dann der eigene mit goldenem Rand, dann die leeren. `vergeben` zählt die anderen,
 * ohne den eigenen. `eigener` ist das Wort am eigenen Teller („Sie“) oder nur `true`. `schonDa` (Verwaltung): so viele Teller lagen
 * vor der letzten Änderung da, die übrigen kommen nacheinander. Rein dekorativ, der Stand steht immer auch als Satz auf der Tischkarte.
 */
export function Gedeck({
  speise,
  teller,
  vergeben,
  eigener,
  schonDa,
  className,
}: {
  speise: Speise;
  teller: number;
  vergeben: number;
  eigener?: ReactNode;
  schonDa?: number;
  className?: string;
}) {
  const andere = Math.min(vergeben, teller - (eigener ? 1 : 0));
  return (
    <span aria-hidden className={klassen('tafel-gedeck', className)} data-zahl={teller}>
      {Array.from({ length: teller }, (_, i) => {
        const stand = i < andere ? 'voll' : eigener && i === andere ? 'eigen' : 'leer';
        return (
          <Teller key={i} speise={speise} stand={stand} neu={schonDa !== undefined && i >= schonDa ? i - schonDa : undefined}>
            {stand === 'eigen' && eigener !== true ? <span className="tafel-fahne">{eigener}</span> : null}
          </Teller>
        );
      })}
    </span>
  );
}

/** Karte aus Papier, leicht aufgestellt. Alles, was man lesen oder antippen soll, steht hier und nie auf dem Karo; auch nachts hell. */
export function Tischkarte({ className, ...rest }: ComponentProps<'div'>) {
  return <div data-taglicht className={klassen('tafel-karte', className)} {...rest} />;
}

/** Ein Platz am Tuch: oben das Gedeck, darunter die Tischkarte (Tablet: nebeneinander) */
export function Tafelplatz({ als: Als = 'li', className, ...rest }: ComponentProps<'li'> & { als?: 'li' | 'div' }) {
  return <Als className={klassen('tafel-platz', className)} {...(rest as object)} />;
}

/**
 * Das lange Sofratuch: am Telefon hochkant, ab 1024 px quer, mit Fransen an den Enden. Es wächst mit dem Inhalt; Kinder sind
 * `Tafelplatz`. `data-aus` (die Tafel fällt aus) räumt das Geschirr optisch ab, `data-dicht` stellt am Telefon Speisen zu zweit
 * nebeneinander: `alle` oder nur die ohne Knopf (`fertig`, Klasse `tafel-fertig`).
 */
export function Tafeltuch({
  als: Als = 'ul',
  className,
  ...rest
}: ComponentProps<'ul'> & { als?: 'ul' | 'div'; 'data-aus'?: boolean; 'data-dicht'?: 'alle' | 'fertig' }) {
  return <Als className={klassen('tafel-tuch', className)} {...(rest as object)} />;
}
