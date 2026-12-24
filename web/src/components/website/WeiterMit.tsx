import '@/app/gestaltung/klappe.css';
import { ArrowRight } from 'lucide-react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { funktionAn } from '@/lib/funktionen';
import { cn } from '@/lib/utils';
import { baueMenues, type Bereich } from './navigation';
import { Fliese, type FliesenTon } from './ornament/Fliese';
import { Gitter } from './ornament/Gitter';
import { Titeltext } from './Titeltext';
import { Einband } from './weiter/Einband';
import { heuteHinter } from './weiter/Heute';
import { Zieltuer } from './weiter/Zieltuer';
import { OHNE_ZEICHNUNG, TUERZIELE, type Tuerziel } from './weiter/ziele';

const GLASUR: Partial<Record<Bereich, { flaeche: string; ton: FliesenTon }>> = {
  moschee: { flaeche: 'bg-gruen-950', ton: 'gruen' },
  islam: { flaeche: 'bg-zypresse', ton: 'zypresse' },
  bildung: { flaeche: 'bg-salbei', ton: 'salbei' },
  organisationen: { flaeche: 'bg-gruen-800', ton: 'koralle' },
};
/** Eigenes Ziel einer Seite statt der nächsten im Menü, z. B. das nächste Thema (`wissen/ThemaWeiter`) */
export type WeiterZiel = { label: string; lang?: string; beschreibung: string; href: string; rel?: 'next'; einband: Tuerziel };

/**
 * Jede Seite hat genau ein Ende (Welle 21). Ohne „Weiter mit“ enden Seiten mit Formular oder Vorgang – dort lenkt nichts vom Abschluss
 * ab –, die, deren Abschluss das Wandbord ist (`weiter/Bord`), und die vier Organisationen: Dort stehen am Ende die vier Tore.
 */
const OHNE = new Set([
  'voranmeldung',
  'mitglied-werden',
  'newsletter',
  'tesbih',
  'astrolabium',
  'fliesenwerkstatt',
  'muster',
  'ramadankalender',
  'ana-teskilati',
  'kadin-teskilati',
  'genclik-teskilati',
  'kadin-genclik-teskilati',
]);

/**
 * „Weiter mit“ (ADR 0055): In osmanischen Handschriften steht unter jedem Blatt das erste Wort des nächsten (Reddâde). So
 * endet eine Bereichsseite mit dem Titel der nächsten im selben Bereich – die ganze Fläche ist ein Link, daneben die
 * Fliese der Zielseite mit einer Tür darin, darüber eine helle Fuge zur Fläche davor. Die Tür geht beim Heranrollen auf, dahinter
 * steht der Gegenstand des Ziels (`weiter/ziele.ts`) oder, was dort heute ist: der nächste Termin, die neueste Meldung
 * (`weiter/Heute`), und der Klick führt hindurch: Der Bogen im neuen Seitenkopf wächst aus der Tür
 * (`data-tor`, `tor.css`, `weiter/Kopfbogen`). Die Islam-Seiten enden stattdessen mit einem Buch, dessen Klappe sich öffnet
 * (`weiter/Einband`, `klappe.css`). Am Telefon ist es ein Streifen: Tür oder Buch schmal links, der Titel rechts daneben. Reihenfolge =
 * Reihenfolge im Menü; die letzte führt zur ersten zurück.
 * Mit `ziel` bestimmt die Seite selbst, wohin es geht.
 */
export async function WeiterMit({
  bereich,
  seite,
  sprache,
  ziel: eigenes,
}: {
  bereich: Bereich;
  seite: string;
  sprache: Locale;
  ziel?: WeiterZiel;
}) {
  const glasur = GLASUR[bereich];
  if (!glasur || OHNE.has(seite)) return null;
  const [tk, t, hatim, newsletter] = await Promise.all([
    getTranslations('kopf'),
    getTranslations('weiterMit'),
    funktionAn('hatim'),
    funktionAn('newsletter'),
  ]);
  const punkte = baueMenues(tk as unknown as (s: string) => string, (z) => pfadFuer(z, sprache), { hatim, newsletter }).find(
    (m) => m.schluessel === bereich,
  )?.punkte;
  const hier = punkte?.findIndex((p) => p.schluessel === seite) ?? -1;
  if (!punkte || hier < 0) return null;
  const naechste = punkte[(hier + 1) % punkte.length];
  const ziel: WeiterZiel = eigenes ?? { ...naechste, einband: TUERZIELE[naechste.schluessel] ?? OHNE_ZEICHNUNG };
  const tuer = ziel.einband;
  // Die Islam-Seiten enden mit einem Buch statt einer Tür: Der Weg führt dann nicht durch den Bogen, es gilt der normale Seitenwechsel
  const buch = bereich === 'islam';
  const heute = eigenes ? null : await heuteHinter(naechste.schluessel, sprache);
  return (
    <nav
      aria-label={t('label')}
      data-weiter={bereich}
      data-geht="weiter"
      className={cn('group glanz relative isolate overflow-clip border-t-8 border-papier text-weiss print:hidden', glasur.flaeche)}
    >
      <div
        className={cn(
          'mx-auto grid max-w-(--container-inhalt)',
          buch
            ? 'mikleb-ende'
            : 'max-md:min-h-50 max-md:grid-cols-[33vw_minmax(0,1fr)] md:min-h-[min(44svh,26rem)] md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]',
        )}
      >
        <div
          className={cn(
            'flex min-w-0 flex-col justify-center gap-1 py-4 pr-4 pl-4 md:gap-3 md:px-8 md:py-20',
            buch ? 'max-lg:order-2' : 'max-md:order-2',
          )}
        >
          <p className="text-16 font-bold md:text-20">{t('titel')}</p>
          {/* Lange Themennamen eine Stufe kleiner, sonst brechen sie in vier Zeilen; am Telefon passt das längste Wort neben die Tür */}
          <p
            className={cn(
              'font-display font-bold tracking-titel text-balance',
              ziel.label.length > 24
                ? 'text-[length:min(1.5rem,6vw)] leading-tight md:text-display-2'
                : 'text-[length:min(1.875rem,6.8vw)] leading-tight md:text-display-1',
            )}
          >
            <NextLink
              href={ziel.href}
              rel={ziel.rel}
              lang={ziel.lang}
              data-tor={buch ? undefined : '[data-kopfbogen]'}
              className="text-weiss no-underline outline-weiss after:absolute after:inset-0 hover:text-weiss"
            >
              <Titeltext>{ziel.label}</Titeltext>
            </NextLink>
          </p>
          <p className="flex items-center gap-3 text-16 leading-snug max-md:justify-between md:text-20">
            {heute ? (
              <span className="min-w-0">
                <span lang={heute.lang} className="line-clamp-2 text-18 leading-tight font-bold text-balance md:text-24">
                  {heute.zeile}
                </span>
                <span className="block pt-1 zeit">{heute.wann}</span>
              </span>
            ) : (
              ziel.beschreibung
            )}
            <ArrowRight
              aria-hidden
              className="size-6 shrink-0 motion-safe:transition motion-safe:duration-(--dauer-geste) motion-safe:ease-feder motion-safe:group-hover:translate-x-2"
            />
          </p>
        </div>
        {/* Das Bild liegt über der Fläche des Verweises und lässt Klick und Tipp durch. */}
        {buch ? (
          <div aria-hidden className="mikleb-platz pointer-events-none">
            <span className="mikleb-tisch minzbuehne">
              <Gitter art="acht" groesse={190} winkel={67.5} strich={1.5} className="size-full" />
            </span>
            <Einband ziel={tuer} />
          </div>
        ) : (
          <div aria-hidden className="ziel-wand pointer-events-none relative max-md:overflow-clip">
            {/* Die Wand steht still und reicht genau bis zum Rand des Fensters; es bewegt sich nur die Tür */}
            <Fliese
              kennung={naechste.schluessel}
              ton={tuer.wand ?? glasur.ton}
              className="absolute inset-0 size-full max-md:-inset-y-1/5 max-md:h-7/5 md:w-[calc(100%+max(0px,(100vw-var(--container-inhalt))/2))]"
            />
            <Zieltuer ziel={tuer} bild={heute?.bild} />
          </div>
        )}
      </div>
    </nav>
  );
}
