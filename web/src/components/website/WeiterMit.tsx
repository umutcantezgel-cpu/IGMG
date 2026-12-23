import { ArrowRight } from 'lucide-react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { Hausfluegel } from '@/components/konto/Tuerszene';
import { funktionAn } from '@/lib/funktionen';
import { cn } from '@/lib/utils';
import { baueMenues, type Bereich } from './navigation';
import { Fliese, type FliesenTon } from './ornament/Fliese';
import { Titeltext } from './Titeltext';

const GLASUR: Partial<Record<Bereich, { flaeche: string; ton: FliesenTon }>> = {
  moschee: { flaeche: 'bg-gruen-950', ton: 'gruen' },
  islam: { flaeche: 'bg-zypresse', ton: 'zypresse' },
  bildung: { flaeche: 'bg-salbei', ton: 'salbei' },
  organisationen: { flaeche: 'bg-gruen-800', ton: 'koralle' },
};
/** Seiten mit Formular oder Vorgang: dort lenkt nichts vom Abschluss ab */
const OHNE = new Set(['voranmeldung', 'mitglied-werden', 'newsletter']);

/**
 * „Weiter mit“ (ADR 0055): In osmanischen Handschriften steht unter jedem Blatt das erste Wort des nächsten (Reddâde). So
 * endet eine Bereichsseite mit dem Titel der nächsten im selben Bereich – die ganze Fläche ist ein Link, daneben die
 * Fliese der Zielseite mit einer Tür darin, darüber eine helle Fuge zur Fläche davor. Die Tür geht beim Heranrollen auf, und
 * der Klick führt hindurch (`data-tor`, `tor.css`). Reihenfolge = Reihenfolge im Menü; die letzte führt zur ersten zurück.
 */
export async function WeiterMit({ bereich, seite, sprache }: { bereich: Bereich; seite: string; sprache: Locale }) {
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
  const ziel = punkte[(hier + 1) % punkte.length];
  return (
    <nav
      aria-label={t('label')}
      data-weiter={bereich}
      className={cn('group relative isolate overflow-clip border-t-8 border-papier text-weiss print:hidden', glasur.flaeche)}
    >
      <div className="mx-auto grid max-w-(--container-inhalt) md:min-h-[min(44svh,26rem)] md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="flex flex-col justify-center gap-2 px-4 pt-8 pb-12 max-md:order-2 md:gap-3 md:px-8 md:py-20">
          <p className="text-20 font-bold">{t('titel')}</p>
          <p className="font-display text-display-1 font-bold tracking-titel text-balance">
            <NextLink
              href={ziel.href}
              data-tor=""
              className="text-weiss no-underline outline-weiss after:absolute after:inset-0 hover:text-weiss"
            >
              <Titeltext>{ziel.label}</Titeltext>
            </NextLink>
          </p>
          <p className="flex items-center gap-3 text-20">
            {ziel.beschreibung}
            <ArrowRight
              aria-hidden
              className="size-6 shrink-0 motion-safe:transition motion-safe:duration-(--dauer-geste) motion-safe:ease-eintritt motion-safe:group-hover:translate-x-2"
            />
          </p>
        </div>
        {/* Telefon: die Fliese zuerst und als großer Ausschnitt, der Titel darunter auf der Glasur */}
        <div aria-hidden className="weiter-wand relative max-md:h-80 max-md:overflow-clip">
          <div className="absolute inset-0 gleitet-herein max-md:-inset-x-1/4 max-md:-inset-y-1/5 md:-right-[50vw]">
            <Fliese
              kennung={ziel.schluessel}
              ton={glasur.ton}
              className="size-full motion-safe:transition-transform motion-safe:duration-(--dauer-moment) motion-safe:ease-eintritt motion-safe:group-hover:scale-105"
            />
          </div>
          <div data-tuer="" data-taglicht="" className="weiter-tor">
            <span className="weiter-stein bogenform" />
            <div className="weiter-tuer bogenform">
              <div className="haustuer-flucht">
                <span className="bogenform" />
                <span className="bogenform" />
                <span className="bogenform" />
                <span className="sternform" />
              </div>
              <Hausfluegel seite="links" id="weiter" />
              <Hausfluegel seite="rechts" id="weiter" />
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}
