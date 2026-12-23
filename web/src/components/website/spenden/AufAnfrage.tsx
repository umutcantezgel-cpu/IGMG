import { ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/link';

/**
 * Ohne gültige IBAN: Die Gemeinde nennt die Bankverbindung auf Anfrage. Text neben dem Spendenstein mit dem Weg zur
 * Kontaktseite – keine Bankdaten, kein QR-Code, keine Platzhalter „[…]“.
 */
export async function AufAnfrage() {
  const t = await getTranslations('spenden');
  return (
    <section aria-labelledby="spenden-platzhalter" data-spenden="platzhalter" className="contents">
      <h2 id="spenden-platzhalter" className="text-display-1 font-bold text-balance md:max-lg:text-display-2">
        {t('platzhalter.titel')}
      </h2>
      <p className="max-w-text text-24 leading-snug text-pretty">{t('platzhalter.text')}</p>
      <div className="flex flex-col items-start gap-4">
        <p className="text-20">{t('platzhalter.kontakt')}</p>
        <Link
          href="/kontakt"
          className="inline-flex min-h-14 druck items-center gap-3 rounded-pill bg-weiss px-7 text-20 font-bold text-tinte no-underline outline-weiss transition duration-(--dauer-rueckmeldung) hover:bg-gold hover:text-tinte max-md:w-full max-md:justify-center"
        >
          {t('platzhalter.kontaktLink')}
          <ArrowRight aria-hidden className="size-5" />
        </Link>
      </div>
    </section>
  );
}
