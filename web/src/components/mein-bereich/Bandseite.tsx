import '@/app/gestaltung/handbuch.css';
import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import { type Bandtexte, Buchband, Einband } from '@/components/handbuch/Buchband';
import { holeKapiteltexte } from '@/components/handbuch/holeTexte';
import { pfadFuer, type Ziel } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { adressenIn, adressenVon } from '@/lib/handbuch/buecher';
import { aufnahmenIn, wegeFuer } from '@/lib/handbuch/mein-bereich';
import type { Band } from '@/lib/handbuch/typen';
import type { Konto } from '@/lib/rechte/gemeinde';
import { MeinBereichRahmen } from './MeinBereichRahmen';

/** Ein Band des Handbuchs in „Mein Bereich“. Der Einband ist der Kopf der Seite; hat das Konto nur diesen, führt er zur Übersicht. */
export async function Bandseite({ konto, band, baende, seite }: { konto: Konto; band: Band; baende: readonly Band[]; seite: Ziel }) {
  const sprache = (await getLocale()) as Locale;
  const allein = baende.length === 1;
  const [t, f, wege] = await Promise.all([
    getTranslations('bereichshilfe'),
    getFormatter(),
    wegeFuer(konto, baende, sprache, [...adressenIn(band.vorspann), ...adressenVon(band.kapitel)]),
  ]);
  const regal = pfadFuer('/mein-bereich/hilfe', sprache);
  const texte: Bandtexte = {
    zurueck: allein ? t('zumBereich') : t('band.zurueck'),
    inhalt: t('band.inhalt'),
    drucken: t('band.drucken'),
    stand: t('band.stand', {
      datum: f.dateTime(new Date(`${band.stand}T12:00:00Z`), { day: 'numeric', month: 'long', year: 'numeric' }),
    }),
    vorher: t('band.vorher'),
    nachher: t('band.nachher'),
    heft: t('band.heft'),
    entwurf: t('blatt.entwurf'),
    nurDeutsch: t('blatt.nurDeutsch'),
  };
  return (
    <MeinBereichRahmen
      konto={konto}
      aktuell="hilfe"
      titel={band.titel}
      sprachZiel={seite}
      kopf={
        <div className="mx-auto max-w-(--container-inhalt) px-4 pt-4 md:px-8 md:pt-8 print:p-0">
          <Einband band={band} zurueck={allein ? pfadFuer('/mein-bereich', sprache) : regal} texte={texte} />
        </div>
      }
    >
      <Buchband
        band={band}
        regal={regal}
        texte={texte}
        imHaus
        r={{
          aufnahmen: aufnahmenIn(band.kapitel, sprache),
          texte: holeKapiteltexte(t, sprache),
          wege,
          nurDeutsch: band.nurDeutsch && { ui: sprache },
        }}
      />
    </MeinBereichRahmen>
  );
}
