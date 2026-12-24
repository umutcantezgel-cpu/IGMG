import '@/app/gestaltung/bau.css';
import { ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/link';

/**
 * Nach dem letzten Meilenstein steht die Tür des Bogens offen (Welle 25). Ihr Licht fällt aus der Bühne darüber bis hierher, und darin
 * steht der Weg hinein; kein Kasten, nur das Licht. Darunter leiser der Weg zu einem Besuch.
 */
export async function Einlass() {
  const [t, tk] = await Promise.all([getTranslations('projekte.einlass'), getTranslations('kopf')]);
  return (
    <div className="bau-einlass">
      <span aria-hidden className="bau-strahl" />
      <div data-taglicht="" className="bau-eintritt">
        <h3 className="mb-2 text-display-2 font-bold text-balance">
          {t('titel')} <span className="block font-medium">{t('satz')}</span>
        </h3>
        <Link
          href="/moschee-entdecken"
          className="inline-flex min-h-14 druck items-center gap-3 rounded-pill bg-gruen-950 px-7 text-20 font-bold text-weiss no-underline transition duration-(--dauer-rueckmeldung) hover:bg-gruen-800 hover:text-weiss"
        >
          {tk('raum')}
          <ArrowRight aria-hidden className="size-6" />
        </Link>
        <Link href="/kontakt" className="bau-besuch">
          {t('besuch')}
          <ArrowRight aria-hidden className="size-6 shrink-0" />
        </Link>
      </div>
    </div>
  );
}
