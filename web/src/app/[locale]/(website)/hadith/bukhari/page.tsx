import { ArrowRight } from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { Buecherregal } from '@/components/website/hadith/Buecherregal';
import { QuellenZeile } from '@/components/website/hadith/QuellenZeile';
import { PageHeader } from '@/components/website/PageHeader';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { Zustandsgrafik } from '@/components/website/Zustandsgrafik';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { funktionAn } from '@/lib/funktionen';
import { text } from '@/lib/i18n/inhalt';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { ladeHadithUebersicht } from '@/server/queries/hadith';

export const ensureStatic = 'navigation';

export async function generateMetadata(): Promise<Metadata> {
  const sprache = (await getLocale()) as Locale;
  const [t, u, schalter] = await Promise.all([getTranslations('hadith.bukhari'), ladeHadithUebersicht(), funktionAn('hadith_gesamt')]);
  const daten = await metadatenFuer({
    pfad: '/hadith/bukhari',
    titel: text(u.sammlung?.name, sprache) || t('titel'),
    beschreibung: t('untertitel', { anzahl: u.buecher.length }),
  });
  // Solange die Gesamtsammlung nicht freigeschaltet ist, steht hier nur ein Hinweis: nicht in den Suchindex
  return schalter ? daten : { ...daten, robots: { index: false, follow: true } };
}

/**
 * Sahih al-Bukhari, alle Bücher (AUFTRAG 3.3): das Verzeichnis der 97 Bücher ist ein Bücherregal auf Tiefgrün
 * (`Buecherregal`). Ohne Schalter `hadith_gesamt` (Produktion bis zur Rechtsfreigabe MN-06) ein ehrlicher Hinweis mit dem Weg
 * zur Auswahl; ohne Import ein Leerzustand.
 */
export default async function BukhariSeite() {
  const sprache = (await getLocale()) as Locale;
  const [t, th, u, schalter] = await Promise.all([
    getTranslations('hadith.bukhari'),
    getTranslations('hadith'),
    ladeHadithUebersicht(),
    funktionAn('hadith_gesamt'),
  ]);
  const name = text(u.sammlung?.name, sprache) || t('titel');
  const zahl = (n: number) => new Intl.NumberFormat(sprache).format(n);
  return (
    <Seitenrahmen
      bereich="islam"
      seite="hadith"
      sprachZiel="/hadith/bukhari"
      pfad={[{ label: th('breadcrumb'), ziel: '/hadith' }, { label: name }]}
    >
      <div className="kopf-knapp [--regalkante:var(--color-gruen-950)] md:[--regalkante:var(--color-papier)]">
        <PageHeader
          wand="islam"
          kennung={th('breadcrumb')}
          titel={name}
          untertitel={schalter && u.buecher.length ? t('untertitel', { anzahl: zahl(u.buecher.length) }) : undefined}
          kante={schalter && u.buecher.length ? 'var(--regalkante)' : undefined}
        />
      </div>
      {schalter && u.buecher.length ? (
        <nav aria-labelledby="hadith-buecher" className="overflow-x-clip bg-gruen-950 text-weiss">
          <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-5 px-4 pt-6 pb-abschnitt md:gap-14 md:px-8 md:pt-abschnitt">
            <div className="grid items-end gap-x-16 gap-y-3 md:gap-y-4 lg:grid-cols-2">
              <h2 id="hadith-buecher" className="text-display-1 font-bold">
                {t('liste')}
              </h2>
              <p className="max-w-text text-18 leading-snug text-pretty md:text-20 md:leading-normal">{t('regalText')}</p>
            </div>
            <Buecherregal buecher={u.buecher} />
          </div>
        </nav>
      ) : null}
      <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-abschnitt-klein px-4 py-abschnitt md:px-8">
        {schalter && u.buecher.length ? null : (
          <div className="flex flex-col items-start gap-5 rounded-lg bg-sand p-6 md:p-12">
            <Zustandsgrafik art="leer" />
            {schalter ? (
              <p className="max-w-text text-20 text-tinte-2">{t('leer')}</p>
            ) : (
              <>
                <h2 className="text-display-2 font-bold">{t('ausTitel')}</h2>
                <p className="max-w-text text-20 leading-einleitung text-pretty text-tinte-2">{t('ausText')}</p>
                <Link
                  href="/hadith/auswahl"
                  className="inline-flex min-h-14 druck items-center gap-3 rounded-pill bg-kobalt px-7 text-20 font-bold text-weiss no-underline transition duration-(--dauer-rueckmeldung) hover:bg-tinte hover:text-weiss"
                >
                  {t('zurAuswahl')}
                  <ArrowRight aria-hidden className="size-5" />
                </Link>
              </>
            )}
          </div>
        )}
        {u.sammlung ? <QuellenZeile /> : null}
      </div>
    </Seitenrahmen>
  );
}
