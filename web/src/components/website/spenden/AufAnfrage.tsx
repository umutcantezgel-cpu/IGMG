import { ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Fliese } from '@/components/website/ornament/Fliese';
import { Link } from '@/i18n/link';

/**
 * Ohne gültige IBAN: Die Gemeinde nennt die Bankverbindung auf Anfrage. Dieselbe große Fläche wie sonst die IBAN, mit dem
 * Weg zur Kontaktseite – keine Bankdaten, kein QR-Code, keine Platzhalter „[…]“.
 */
export async function AufAnfrage() {
  const t = await getTranslations('spenden');
  return (
    <section
      aria-labelledby="spenden-platzhalter"
      data-spenden="platzhalter"
      className="grid overflow-clip bg-tuerkis text-weiss lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]"
    >
      {/* Textkante auf der Inhaltsbreite: Die Spalte misst 60 % der Seite */}
      <div className="flex flex-col items-start gap-6 px-4 py-abschnitt md:px-8 lg:pr-16 lg:pl-[max(2rem,calc((100%/0.6-var(--container-inhalt))/2+2rem))]">
        <h2 id="spenden-platzhalter" className="text-display-1 font-bold text-balance">
          {t('platzhalter.titel')}
        </h2>
        <p className="max-w-text text-24 leading-snug text-pretty">{t('platzhalter.text')}</p>
        <div className="flex flex-col items-start gap-4">
          <p className="text-20">{t('platzhalter.kontakt')}</p>
          <Link
            href="/kontakt"
            className="inline-flex min-h-14 druck items-center gap-3 rounded-pill bg-weiss px-7 text-20 font-bold text-tinte no-underline outline-weiss transition duration-(--dauer-rueckmeldung) hover:bg-gold hover:text-tinte"
          >
            {t('platzhalter.kontaktLink')}
            <ArrowRight aria-hidden className="size-5" />
          </Link>
        </div>
      </div>
      <div aria-hidden className="relative min-h-48 lg:min-h-full">
        <Fliese kennung="spenden" ton="tuerkis" className="absolute inset-0 size-full" />
      </div>
    </section>
  );
}
