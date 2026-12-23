import { getTranslations } from 'next-intl/server';
import { type ReactNode, Suspense } from 'react';
import { cn } from '@/lib/utils';
import { LeerBild } from './leer/LeerBild';

/**
 * Scrollbarer Rahmen für breite Tabellen (Muster 7). Der Rahmen ist per Tastatur erreichbar, hat einen Namen
 * (role="region") und zeigt unter 768 px den Hinweis „Zum Weiterlesen seitlich wischen“ (DP-C2 Befund 3).
 * Mit `mobil` (H-B06) zeigt alles unter 1240 px (menu) stattdessen diese Fassung (Karten), die Tabelle ist dort
 * ausgeblendet (H-C04: erst ab Laptopbreite die Tabelle); dann entfällt auch der Wischhinweis. Nur für Server-Komponenten.
 */
export async function TabellenRahmen({
  beschriftung,
  children,
  className,
  mobil,
}: {
  beschriftung: string;
  children: ReactNode;
  className?: string;
  mobil?: ReactNode;
}) {
  const t = await getTranslations('verwaltung.shell');
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <p className={cn('text-16 text-tinte-2 md:hidden', mobil && 'hidden')}>{t('wischen')}</p>
      {mobil ? <div className="flex min-w-0 flex-col gap-3 menu:hidden">{mobil}</div> : null}
      <div
        role="region"
        aria-label={beschriftung}
        tabIndex={0}
        className={cn('relative overflow-x-auto border-b-2 border-tinte flaeche', mobil && 'max-menu:hidden', className)}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * Leerzustand einer Verwaltungsliste (K-16, ADR 0055): die Wandnische des Bereichs mit ihrem Gegenstand, daneben der Satz
 * der Liste und – nur wenn die Rolle es darf – der Knopf zum Anlegen. Papierkorb und Filter haben ihr eigenes Bild (`LeerBild`).
 */
export function ListenLeer({ text, aktion }: { text: string; aktion?: ReactNode }) {
  return (
    <div className="flex items-center gap-x-10 gap-y-6 py-8 max-sm:flex-col max-sm:items-start md:gap-x-14 md:py-12">
      <Suspense fallback={<span className="w-40 shrink-0 md:w-52" />}>
        <LeerBild />
      </Suspense>
      <div className="flex min-w-0 flex-col items-start gap-6">
        <p className="max-w-text font-display text-24 leading-tight font-bold text-balance md:text-36">{text}</p>
        {aktion}
      </div>
    </div>
  );
}

/** Eine Angabe auf der Telefonkarte: Bezeichnung links, Wert rechts; `zahl` setzt Ziffern tabular. */
export type KartenAngabe = { label: string; wert: ReactNode; zahl?: boolean };

/**
 * Zeile einer Verwaltungsliste am Telefon (H-B06, K-16, ADR 0055): Titel links, Aktionen mit 48-px-Knöpfen rechts, die
 * Angaben laufen darunter nebeneinander – dicht statt als Karte. Auf dem Tablet stehen Titel, Angaben und Aktionen in einer Reihe. Die Seite liefert Aktionen und Rechte je Zeile wie in der Tabelle.
 */
export function ListenKarte({ titel, angaben, aktionen }: { titel: ReactNode; angaben: KartenAngabe[]; aktionen: ReactNode }) {
  return (
    <li className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2 border-t-2 border-tinte pt-3 pb-1 md:grid md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto] md:items-center md:gap-x-6">
      <h2 className="min-w-0 flex-1 basis-48 text-20 leading-tight font-bold break-words">{titel}</h2>
      <div className="flex gap-2 md:order-last">{aktionen}</div>
      <dl className="flex basis-full flex-wrap gap-x-5 gap-y-1 text-16">
        {angaben.map((a) => (
          <div key={a.label} className="flex min-w-0 flex-wrap items-baseline gap-x-2">
            <dt className="text-tinte-2">{a.label}</dt>
            <dd className={cn('min-w-0 font-bold', a.zahl && 'tabular-nums')}>{a.wert}</dd>
          </div>
        ))}
      </dl>
    </li>
  );
}
