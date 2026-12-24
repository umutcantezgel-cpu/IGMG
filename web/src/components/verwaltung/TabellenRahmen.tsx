import { ArrowRight } from 'lucide-react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { type ReactNode, Suspense } from 'react';
import { cn } from '@/lib/utils';
import { Listenweg } from './bewegung/Listenweg';
import { LeerBild } from './leer/LeerBild';
import { Zeilenmenue } from './register/Zeilenmenue';

/**
 * Scrollbarer Rahmen für breite Tabellen (Muster 7). Der Rahmen ist per Tastatur erreichbar, hat einen Namen
 * (role="region") und zeigt unter 768 px den Hinweis „Zum Weiterlesen seitlich wischen“ (DP-C2 Befund 3).
 * Mit `mobil` (H-B06) zeigt alles unter 1240 px (menu) stattdessen diese Fassung (Karten), die Tabelle ist dort
 * ausgeblendet (H-C04: erst ab Laptopbreite die Tabelle); dann entfällt auch der Wischhinweis. Mit `folge` (Kennungen der
 * Zeilen, die sie als `data-wandert` tragen) rücken die Zeilen nach einem Filter an ihren Platz. Nur für Server-Komponenten.
 */
export async function TabellenRahmen({
  beschriftung,
  children,
  className,
  mobil,
  folge,
}: {
  beschriftung: string;
  children: ReactNode;
  className?: string;
  mobil?: ReactNode;
  folge?: string;
}) {
  const t = await getTranslations('verwaltung.shell');
  const huelle = 'flex min-w-0 flex-col gap-2';
  const inhalt = (
    <>
      <p className={cn('text-16 text-tinte-2 md:hidden', mobil && 'hidden')}>{t('wischen')}</p>
      {mobil ? <div className="flex min-w-0 flex-col gap-3 menu:hidden">{mobil}</div> : null}
      <div
        role="region"
        aria-label={beschriftung}
        tabIndex={0}
        className={cn('griffspalte relative overflow-x-auto border-b-2 border-tinte flaeche', mobil && 'max-menu:hidden', className)}
      >
        {children}
      </div>
    </>
  );
  return folge === undefined ? (
    <div className={huelle}>{inhalt}</div>
  ) : (
    <Listenweg folge={folge} className={huelle}>
      {inhalt}
    </Listenweg>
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

/**
 * Eine Angabe in der ruhigen Zeile unter dem Titel. Die Bezeichnung hört nur die Hilfstechnik; mit `zeigen` steht sie auch
 * da, wenn der Wert allein nicht spricht. `zahl` setzt Ziffern tabular.
 */
export type KartenAngabe = { label: string; wert: ReactNode; zahl?: boolean; zeigen?: boolean };

/** Liste der Telefonzeilen: Linie oben und unten, die Bilder links stehen Kante an Kante wie ein Fliesenband. */
export function Listenreihe({ geordnet = false, children }: { geordnet?: boolean; children: ReactNode }) {
  const Liste = geordnet ? 'ol' : 'ul';
  return <Liste className="listenreihe">{children}</Liste>;
}

/**
 * Zeile einer Verwaltungsliste am Telefon und Tablet (ADR 0055, Welle 14): Mit `href` öffnet die ganze Zeile – der Titel ist
 * der Link, seine Fläche reicht über die Zeile. Darunter eine ruhige Zeile mit den Angaben. Löschen und Seltenes liegen im
 * Drei-Punkte-Menü (`menue`); `aktionen` sind die wenigen Knöpfe, die sofort zu sehen sein müssen (z. B. „Bestätigen“).
 */
export function ListenKarte({
  id,
  name,
  titel,
  href,
  oeffnen,
  bild,
  angaben,
  menue,
  aktionen,
  ebene = 2,
  wandert,
  anker,
}: {
  /** Kennung des Eintrags, für das Menü */
  id?: string;
  /** Titel als Text, für das Menü */
  name?: string;
  titel: ReactNode;
  href?: string;
  /** Name des Links mit Tätigkeit und Titel, z. B. „Bearbeiten: Sommerfest“ */
  oeffnen?: string;
  /** Fliese, Tageszahl oder Zeichen links; füllt die Höhe der Zeile */
  bild?: ReactNode;
  angaben: KartenAngabe[];
  menue?: ReactNode;
  aktionen?: ReactNode;
  /** Ebene der Überschrift: 3, wenn die Liste selbst unter einer h2 steht */
  ebene?: 2 | 3;
  /** Kennung für den Weg an einen neuen Platz (`folge` im Rahmen) */
  wandert?: string;
  /** Sprungziel: Wer hierher geführt wird, findet die Zeile auf hellem Minzgrund */
  anker?: string;
}) {
  const Titel = ebene === 3 ? 'h3' : 'h2';
  return (
    <li id={anker} className="listenzeile" data-wandert={wandert}>
      {bild ? <span className="listenzeile-bild">{bild}</span> : null}
      <div className="listenzeile-text">
        <Titel className="min-w-0 text-20 leading-tight font-bold break-words hyphens-auto">
          {href ? (
            <NextLink href={href} aria-label={oeffnen} className="listenzeile-link">
              {titel}
            </NextLink>
          ) : (
            titel
          )}
        </Titel>
        <dl className="listenzeile-angaben">
          {angaben.map((a, i) => (
            <div key={`${a.label}-${i}`}>
              <dt className={a.zeigen ? undefined : 'sr-only'}>{a.label}</dt>
              <dd className={cn('min-w-0', a.zahl && 'tabular-nums')}>{a.wert}</dd>
            </div>
          ))}
        </dl>
        {aktionen ? <div className="listenzeile-knoepfe">{aktionen}</div> : null}
      </div>
      {menue && id ? (
        <Zeilenmenue id={`zeile-${id}`} name={name ?? ''}>
          {menue}
        </Zeilenmenue>
      ) : href ? (
        <ArrowRight aria-hidden className="listenzeile-pfeil" />
      ) : null}
    </li>
  );
}
