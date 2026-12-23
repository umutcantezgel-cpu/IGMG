import { ArrowRight, MapPin } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { JetztGeoeffnet } from '@/components/website/fuss/JetztGeoeffnet';
import { Link } from '@/i18n/link';
import { ladeSeiteninhalt } from '@/server/queries/seiteninhalte';

/**
 * Zeile unter den Gebetszeiten (Welle 17): der Name der Moschee, ob sie gerade offen ist, und der Weg dorthin. Die Zeiten kommen aus
 * „Seiteninhalte › Kontaktdaten“, den Stand rechnet `JetztGeoeffnet` im Browser; ohne hinterlegte Zeiten steht nur der Name da.
 */
export async function MoscheeOffen() {
  const [t, tf, kontakt] = await Promise.all([getTranslations('gebetszeiten'), getTranslations('fuss'), ladeSeiteninhalt('kontakt')]);
  const zeitraeume = kontakt.oeffnungszeiten.filter((z) => z.start && z.ende).map((z) => ({ tage: z.von, start: z.start, ende: z.ende }));
  return (
    <Link
      href={{ pathname: '/kontakt', hash: 'karte' }}
      className="group flex min-h-14 items-center gap-3 border-b-2 border-tinte py-2 text-18 text-tinte no-underline hover:text-tinte md:text-20 print:hidden"
    >
      <MapPin aria-hidden className="size-6 shrink-0 text-gruen-700" />
      <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-5">
        <strong className="underline decoration-gruen-700 decoration-2 underline-offset-6 group-hover:decoration-4">{tf('ort')}</strong>
        {zeitraeume.length ? <JetztGeoeffnet zeitraeume={zeitraeume} geoeffnet={t('moscheeOffen')} geschlossen={t('moscheeZu')} /> : null}
      </span>
      <ArrowRight
        aria-hidden
        className="size-5 shrink-0 motion-safe:transition-transform motion-safe:duration-(--dauer-geste) motion-safe:ease-feder motion-safe:group-hover:translate-x-1.5"
      />
    </Link>
  );
}
