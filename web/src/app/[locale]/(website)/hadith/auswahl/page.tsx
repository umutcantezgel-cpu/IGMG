import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { HadithListe } from '@/components/website/hadith/HadithListe';
import { MurakkaLeer, WegInDieSammlung } from '@/components/website/hadith/Murakka';
import { QuellenZeile } from '@/components/website/hadith/QuellenZeile';
import { PageHeader } from '@/components/website/PageHeader';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import type { Locale } from '@/i18n/routing';
import { funktionAn } from '@/lib/funktionen';
import { hadithSicht } from '@/lib/hadith/anzeige';
import { text } from '@/lib/i18n/inhalt';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { ladeHadithAuswahl, ladeHadithUebersicht } from '@/server/queries/hadith';

export const ensureStatic = 'navigation';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('hadith.auswahl');
  return metadatenFuer({ pfad: '/hadith/auswahl', titel: t('titel'), beschreibung: t('untertitel') });
}

/**
 * Auswahl (AUFTRAG 3.3): kuratierte Liste `hadith_auswahl` („auswahl“) in fester Reihenfolge, je Hadith ein Blatt des Albums
 * (Murakka, Welle 10). Leer → ehrlicher Zustand im selben Album mit den ersten Büchern der Sammlung. Wege zu den Büchern
 * erscheinen nur mit freigeschalteter Gesamtsammlung.
 */
export default async function HadithAuswahlSeite() {
  const sprache = (await getLocale()) as Locale;
  const [t, th, auswahl, uebersicht, schalter] = await Promise.all([
    getTranslations('hadith.auswahl'),
    getTranslations('hadith'),
    ladeHadithAuswahl(),
    ladeHadithUebersicht(),
    funktionAn('hadith_gesamt'),
  ]);
  const name = text(auswahl.sammlung?.name, sprache) || th('bukhari.titel');
  const sicht = hadithSicht(schalter, uebersicht.buecher.length);
  // Nur mit freigeschalteter Gesamtsammlung führen Wege zu den Büchern
  const buecher = sicht.buecherVerlinken ? uebersicht.buecher : [];
  return (
    <Seitenrahmen
      bereich="islam"
      seite="hadith"
      sprachZiel="/hadith/auswahl"
      pfad={[{ label: th('breadcrumb'), ziel: '/hadith' }, { label: t('titel') }]}
    >
      <PageHeader seite="hadith-auswahl" wand="islam" kennung={th('breadcrumb')} titel={t('titel')} untertitel={t('untertitel')} />
      <div className="mx-auto max-w-(--container-inhalt) px-4 pt-2 pb-abschnitt md:px-8 md:pt-abschnitt">
        {auswahl.hadithe.length ? (
          <div className="flex max-w-seitenkopf flex-col gap-abschnitt-klein">
            <HadithListe hadithe={auswahl.hadithe} sammlungName={name} beschriftung={t('liste')} imBuch={sicht.buecherVerlinken} album />
          </div>
        ) : (
          <MurakkaLeer buecher={buecher} />
        )}
      </div>
      {buecher.length ? <WegInDieSammlung buecher={buecher} anzahl={new Intl.NumberFormat(sprache).format(buecher.length)} /> : null}
      {auswahl.sammlung ? (
        <div className="mx-auto max-w-(--container-inhalt) px-4 py-abschnitt-klein md:px-8">
          <QuellenZeile />
        </div>
      ) : null}
    </Seitenrahmen>
  );
}
