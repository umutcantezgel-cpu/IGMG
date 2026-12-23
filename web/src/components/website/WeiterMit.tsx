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

/** Seiten mit Formular oder Vorgang: dort lenkt nichts vom Abschluss ab */
const OHNE = new Set(['voranmeldung', 'mitglied-werden', 'newsletter']);

/**
 * „Weiter mit“ (ADR 0055): In osmanischen Handschriften steht unter jedem Blatt das erste Wort des nächsten (Reddâde). So
 * endet eine Bereichsseite mit dem Titel der nächsten im selben Bereich – die ganze Fläche ist ein Link, daneben die
 * Fliese der Zielseite mit einer Tür darin, darüber eine helle Fuge zur Fläche davor. Die Tür geht beim Heranrollen auf, dahinter
 * steht der Gegenstand des Ziels (`weiter/ziele.ts`), und der Klick führt hindurch: Der Bogen im neuen Seitenkopf wächst aus der Tür
 * (`data-tor`, `tor.css`, `weiter/Kopfbogen`). Die Islam-Seiten enden stattdessen mit einem Buch, dessen Klappe sich öffnet
 * (`weiter/Einband`, `klappe.css`). Reihenfolge = Reihenfolge im Menü; die letzte führt zur ersten zurück.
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
          buch ? 'mikleb-ende' : 'md:min-h-[min(44svh,26rem)] md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]',
        )}
      >
        <div
          className={cn(
            'flex flex-col justify-center gap-2 px-4 pt-8 pb-12 md:gap-3 md:px-8',
            buch ? 'max-lg:order-2 md:max-lg:pb-20 lg:py-20' : 'max-md:order-2 md:py-20',
          )}
        >
          <p className="text-20 font-bold">{t('titel')}</p>
          {/* Lange Themennamen eine Stufe kleiner, sonst brechen sie in vier Zeilen */}
          <p
            className={cn(
              'font-display font-bold tracking-titel text-balance',
              ziel.label.length > 24 ? 'text-display-2' : 'text-display-1',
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
          <p className="flex items-center gap-3 text-20">
            {ziel.beschreibung}
            <ArrowRight
              aria-hidden
              className="size-6 shrink-0 motion-safe:transition motion-safe:duration-(--dauer-geste) motion-safe:ease-feder motion-safe:group-hover:translate-x-2"
            />
          </p>
        </div>
        {/* Telefon: das Bild zuerst und groß, der Titel darunter auf der Glasur. Es liegt über der Fläche des Verweises und lässt Klick und Tipp durch. */}
        {buch ? (
          <div aria-hidden className="mikleb-platz pointer-events-none">
            <span className="mikleb-tisch minzbuehne">
              <Gitter art="acht" groesse={190} winkel={67.5} strich={1.5} className="size-full" />
            </span>
            <Einband ziel={tuer} />
          </div>
        ) : (
          <div aria-hidden className="ziel-wand pointer-events-none relative max-md:h-80 max-md:overflow-clip">
            {/* Die Wand steht still und reicht genau bis zum Rand des Fensters; es bewegt sich nur die Tür */}
            <Fliese
              kennung={naechste.schluessel}
              ton={tuer.wand ?? glasur.ton}
              className="absolute inset-0 size-full max-md:-inset-y-1/5 max-md:h-7/5 md:w-[calc(100%+max(0px,(100vw-var(--container-inhalt))/2))]"
            />
            <Zieltuer ziel={tuer} />
          </div>
        )}
      </div>
    </nav>
  );
}
