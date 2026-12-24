import '@/app/gestaltung/garten.css';
import type { ReactNode } from 'react';
import NextLink from 'next/link';
import { klassen } from '@/lib/klassen';
import { BILDER, KNOTEN, type Bild } from './zeichnung';

/** Fläche aus einem wiederholten Knotenbild; die Bilder selbst stehen einmal im Vorrat (`GartenVorrat`). */
function Geknuepft({ bild, className }: { bild: Bild; className?: string }) {
  return (
    <svg aria-hidden="true" className={className}>
      <rect width="100%" height="100%" fill={`url(#garten-${bild})`} />
    </svg>
  );
}

function GartenVorrat() {
  return (
    <svg aria-hidden="true" className="absolute size-0">
      <defs>
        {Object.entries(BILDER).map(([name, b]) => (
          <pattern key={name} id={`garten-${name}`} width={b.b * KNOTEN} height={b.h * KNOTEN} patternUnits="userSpaceOnUse">
            <g transform={`scale(${KNOTEN})`} shapeRendering="crispEdges">
              {b.pfade.map(([farbe, d]) => (
                <path key={farbe} d={d} style={{ fill: farbe }} />
              ))}
            </g>
          </pattern>
        ))}
      </defs>
    </svg>
  );
}

/** Wasserlauf: ab lg längs oder quer, auf dem Telefon immer quer. Beim Rollen fließt er (`garten-fliesst`, garten.css). */
function Wasser({ laengs, className }: { laengs?: boolean; className?: string }) {
  return (
    <div aria-hidden className={klassen('relative h-14 overflow-clip bg-minze', laengs && 'lg:h-auto lg:w-14', className)}>
      <Geknuepft
        bild="wasser"
        className={klassen('garten-wasser absolute -inset-x-24 inset-y-1 h-full w-[calc(100%+12rem)]', laengs && 'lg:hidden')}
      />
      {laengs ? (
        <Geknuepft
          bild="wasser-laengs"
          className="garten-wasser-laengs absolute inset-x-1 -inset-y-24 h-[calc(100%+12rem)] w-full max-lg:hidden"
        />
      ) : null}
    </div>
  );
}

/** Becken, wo sich die Läufe treffen */
function Becken({ className }: { className: string }) {
  return (
    <div aria-hidden className={klassen('relative z-10 max-lg:hidden', className)}>
      <span className="absolute top-1/2 left-1/2 size-36 -translate-1/2 bg-gold sternform" />
      <span className="absolute top-1/2 left-1/2 size-30 -translate-1/2 bg-gruen-950 sternform" />
      <span className="absolute top-1/2 left-1/2 size-26 -translate-1/2 bg-minze sternform" />
      <span className="absolute top-1/2 left-1/2 size-10 -translate-1/2 bg-papier sternform" />
    </div>
  );
}

export type Beetlink = { titel: string; text?: string; href: string };

/** Verzeichnis eines Beets. Ohne Vorabladen: Die Seite zeigt über hundert Ziele auf einmal. */
export function Beetliste({ links, spalten }: { links: readonly Beetlink[]; spalten?: boolean }) {
  return (
    <ul className={klassen('grid gap-x-8', spalten && 'sm:grid-cols-2')}>
      {links.map((l) => (
        <li key={l.href} className="border-t-2 border-weiss/30">
          <NextLink
            href={l.href}
            prefetch={false}
            className="group flex min-h-12 flex-col py-2.5 text-weiss no-underline outline-weiss hover:text-weiss"
          >
            <span
              data-titelwort
              className="self-start text-24 leading-tight font-bold decoration-2 underline-offset-4 group-hover:underline"
            >
              {l.titel}
            </span>
            {l.text ? <span className="text-18 leading-snug">{l.text}</span> : null}
          </NextLink>
        </li>
      ))}
    </ul>
  );
}

/** Kurze Wege ohne Erklärung, mehrere in einer Zeile */
export function Beetwege({ links }: { links: readonly Beetlink[] }) {
  return (
    <ul className="flex flex-wrap gap-x-6">
      {links.map((l) => (
        <li key={l.href}>
          <NextLink
            href={l.href}
            prefetch={false}
            className="flex min-h-12 items-center text-18 font-bold text-weiss underline decoration-weiss/50 underline-offset-4 outline-weiss hover:text-weiss hover:decoration-weiss hover:decoration-2"
          >
            {l.titel}
          </NextLink>
        </li>
      ))}
    </ul>
  );
}

export function Beettitel({ children, id, klein }: { children: ReactNode; id: string; klein?: boolean }) {
  return (
    <h2
      id={id}
      className={klassen(
        'pb-4 font-bold',
        klein ? 'text-24' : 'font-display leading-none tracking-titel lg:text-30 2xl:text-36',
        // Ein langes Wort (tr „Organizasyonlar“) ragte am Telefon über das Beet hinaus
        !klein && (typeof children === 'string' && children.length > 14 ? 'text-36 md:text-48' : 'text-48'),
      )}
    >
      {children}
    </h2>
  );
}

const BEET = 'relative overflow-clip px-5 text-weiss md:px-8';
const UFER = 'absolute inset-x-0 h-18 w-full';

/**
 * Die ganze Website als Garten von oben (ADR 0055): vier Beete für die vier Bereiche, dazwischen Wasserläufe in Form eines H
 * wie auf dem Wagner-Gartenteppich. In den Beeten stehen gewöhnliche Listen von Links, in der Reihenfolge des Menüs; Wasser,
 * Bäume und Rand sind Schmuck. Auf dem Telefon liegen die Beete untereinander.
 */
export function Garten({
  label,
  moschee,
  islam,
  bildung,
  organisationen,
}: {
  label: string;
  moschee: ReactNode;
  islam: ReactNode;
  bildung: ReactNode;
  organisationen: ReactNode;
}) {
  return (
    <nav aria-label={label} className="relative mx-auto max-w-[120rem] bg-gruen-950 py-16 lg:px-16">
      <GartenVorrat />
      <Geknuepft bild="rand" className="absolute inset-x-1 top-1 h-14 w-[calc(100%-0.5rem)]" />
      <Geknuepft bild="rand" className="absolute inset-x-1 bottom-1 h-14 w-[calc(100%-0.5rem)]" />
      <Geknuepft bild="rand-laengs" className="absolute inset-y-15 left-1 h-[calc(100%-7.5rem)] w-14 max-lg:hidden" />
      <Geknuepft bild="rand-laengs" className="absolute inset-y-15 right-1 h-[calc(100%-7.5rem)] w-14 max-lg:hidden" />
      {['top-1 right-1', 'right-1 bottom-1'].map((ecke) => (
        <Geknuepft key={ecke} bild="rand" className={klassen('absolute size-14 bg-gruen-950', ecke)} />
      ))}
      <div className="relative border-gold bg-gruen-950 max-lg:border-y-4 lg:grid lg:grid-cols-[minmax(0,10fr)_auto_minmax(0,13fr)_auto_minmax(0,10fr)] lg:grid-rows-[1fr_auto_auto] lg:border-4">
        <div className={klassen(BEET, 'bg-gruen-700 py-10 max-lg:pb-28 lg:col-start-1 lg:row-span-3 lg:row-start-1 lg:pr-24')}>
          {moschee}
          <Geknuepft bild="ufer" className={klassen(UFER, 'bottom-0 lg:hidden')} />
          <Geknuepft bild="ufer-gedreht" className="absolute inset-y-0 right-0 h-full w-18 max-lg:hidden" />
        </div>
        <Wasser laengs className="lg:col-start-2 lg:row-span-3 lg:row-start-1" />
        <div className={klassen(BEET, 'bg-zypresse py-10 pb-28 max-lg:pt-28 lg:col-start-3 lg:row-start-1')}>
          <Geknuepft bild="ufer-unten" className={klassen(UFER, 'top-0 lg:hidden')} />
          {islam}
          <Geknuepft bild="ufer" className={klassen(UFER, 'bottom-0')} />
        </div>
        <Wasser className="lg:col-start-3 lg:row-start-2" />
        <Becken className="lg:col-start-2 lg:row-start-2" />
        <Becken className="lg:col-start-4 lg:row-start-2" />
        <div className={klassen(BEET, 'bg-salbei pt-28 pb-10 max-lg:pb-28 lg:col-start-3 lg:row-start-3')}>
          <Geknuepft bild="ufer-unten" className={klassen(UFER, 'top-0')} />
          {bildung}
          <Geknuepft bild="ufer" className={klassen(UFER, 'bottom-0 lg:hidden')} />
        </div>
        <Wasser laengs className="lg:col-start-4 lg:row-span-3 lg:row-start-1" />
        <div className={klassen(BEET, 'bg-gruen-800 py-10 max-lg:pt-28 lg:col-start-5 lg:row-span-3 lg:row-start-1 lg:pl-24')}>
          <Geknuepft bild="ufer-unten" className={klassen(UFER, 'top-0 lg:hidden')} />
          <Geknuepft bild="ufer-links" className="absolute inset-y-0 left-0 h-full w-18 max-lg:hidden" />
          {organisationen}
        </div>
      </div>
    </nav>
  );
}
