import '@/app/gestaltung/trauer.css';
import { ExternalLink } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import type { Locale } from '@/i18n/routing';
import { netzwerkZiel } from '@/lib/dachverband/netzwerk';
import { angabe } from '@/lib/inhalt/platzhalter';
import { telefonHref } from '@/lib/telefon';
import type { SeitenInhalt } from '@/server/queries/seiteninhalte';

const WEG =
  'trauer-weg flex not-print:min-h-14 flex-wrap items-baseline gap-x-4 border-t-2 border-tinte py-3 text-tinte no-underline hover:bg-gruen-100';

/**
 * Wen man anruft: Notfallnummer und Telefon der Gemeinde, sobald sie gepflegt sind (Platzhalter „[…]“ erscheinen nicht), sonst
 * die E-Mail mit fertigem Betreff. Darunter die Bestattungshilfe für Mitglieder, mit dem Text der Dachverbandsseite.
 */
export async function Erreichen({ kontakt }: { kontakt: SeitenInhalt<'kontakt'> }) {
  const sprache = (await getLocale()) as Locale;
  const [t, td] = await Promise.all([getTranslations('todesfall'), getTranslations('dachverband')]);
  const nummern = [
    { name: t('gemeinde.notfall'), nummer: angabe(kontakt.notfallTelefon) },
    { name: t('gemeinde.anrufen'), nummer: angabe(kontakt.telefon) },
  ].flatMap(({ name, nummer }) => {
    const href = telefonHref(nummer);
    return nummer && href ? [{ name, nummer, href }] : [];
  });
  const ukba = netzwerkZiel('ukba', sprache);
  return (
    <section aria-labelledby="trauer-erreichen" className="flex flex-col">
      <h2 id="trauer-erreichen" className="pb-3 text-18 font-bold text-tinte-2">
        {t('gemeinde.titel')}
      </h2>
      {nummern.map((n) => (
        <a key={n.href} href={n.href} className={WEG}>
          <span className="min-w-28 text-18">{n.name}</span>
          <span className="zeit text-30 font-bold md:text-36">{n.nummer}</span>
        </a>
      ))}
      <a href={`mailto:${kontakt.email}?subject=${encodeURIComponent(t('gemeinde.betreff'))}`} className={WEG}>
        <span className="min-w-28 text-18">{t('gemeinde.schreiben')}</span>
        <span className="text-20 font-bold wrap-anywhere md:text-24">{kontakt.email}</span>
      </a>
      <div className="flex flex-col gap-1 border-t-2 border-tinte py-4 lg:border-b-2">
        <p className="text-18 font-bold">{t('ukba')}</p>
        <p className="max-w-text text-18 text-pretty">{td('ziele.ukba.beschreibung')}</p>
        <a
          href={ukba.href}
          hrefLang={ukba.zielSprache}
          rel="noopener noreferrer"
          target="_blank"
          className="inline-flex items-center gap-2 self-start text-18 font-bold text-gruen-800 underline decoration-minze decoration-2 underline-offset-6 not-print:min-h-12"
        >
          {td('ziele.ukba.titel')}
          <ExternalLink aria-hidden className="size-4.5 shrink-0" />
        </a>
      </div>
    </section>
  );
}
