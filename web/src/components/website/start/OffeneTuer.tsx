import '@/app/gestaltung/start.css';
import { ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Text } from '@/components/website/Text';
import { Zieltuer } from '@/components/website/weiter/Zieltuer';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import type { SeitenInhalt } from '@/server/queries/seiteninhalte';

/**
 * Schluss der Startseite (Welle 21): Oben steht das Tor, unten die offene Tür – die Einladung der Gemeinde vor Ort, mit genau
 * einem Weg. Text der Einladung aus dem Seiteninhalt „kontakt“, Tür wie am Ende der übrigen Seiten (`weiter/Zieltuer`); dahinter
 * liegt der Gebetsraum. Sie geht beim Heranrollen auf.
 */
export async function OffeneTuer({ kontakt, sprache }: { kontakt: SeitenInhalt<'kontakt'>; sprache: Locale }) {
  const t = await getTranslations('kontakt');
  return (
    <section aria-labelledby="offene-tuer" className="offene-tuer goldbuehne relative overflow-clip text-tinte">
      {/* Die Höhe trägt das Raster: Die Tür rechnet in Containerhöhen, aus einer Mindesthöhe der Wand allein würde null */}
      <div className="offene-tuer-raster mx-auto grid max-w-(--container-inhalt) px-4 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:px-8">
        <div className="flex flex-col items-start justify-center gap-5 pt-abschnitt pb-8 md:gap-6 md:pb-abschnitt">
          <h2 id="offene-tuer" className="text-display-1 font-bold text-balance">
            {t('besuch.titel')}
          </h2>
          <Text feld={kontakt.besuchstext} sprache={sprache} als="p" platzhalter className="max-w-text text-24 leading-snug text-pretty" />
          <Link
            href={{ pathname: '/kontakt', hash: 'kontakt-besuch' }}
            className="group mt-2 inline-flex min-h-14 druck items-center gap-3 rounded-pill bg-gruen-950 px-7 text-20 font-bold text-weiss no-underline transition duration-(--dauer-rueckmeldung) hover:bg-gruen-800 hover:text-weiss"
          >
            {t('besuch.vereinbaren')}
            <ArrowRight aria-hidden className="size-5 motion-safe:transition motion-safe:group-hover:translate-x-1" />
          </Link>
        </div>
        <div aria-hidden className="offene-tuer-wand ziel-wand pointer-events-none relative">
          <Zieltuer ziel={{ ding: 'gebetsraum', tuer: 'tanne', raum: 'lampe' }} />
        </div>
      </div>
    </section>
  );
}
