import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Musterblatt } from '@/components/website/muster/Musterblatt';
import { PageHeader } from '@/components/website/PageHeader';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { Entstehung } from '@/components/website/werkstatt/Entstehung';
import { Werkstatt, type WerkstattTexte } from '@/components/website/werkstatt/Werkstatt';
import { GLASUREN, type Glasur } from '@/lib/ornament/werkstatt';
import { metadatenFuer } from '@/lib/seo/metadaten';

export const ensureStatic = 'navigation';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('werkstatt');
  return metadatenFuer({ pfad: '/fliesenwerkstatt', titel: t('titel'), beschreibung: t('metaBeschreibung') });
}

/**
 * Fliesenwerkstatt (ADR 0055): das Sternmuster der Website zum Selberlegen – für Kinder, Unterricht und alle, die Muster
 * mögen. Statisch, ohne Konto; alles geschieht im Browser.
 */
export default async function FliesenwerkstattSeite() {
  const [t, tk] = await Promise.all([getTranslations('werkstatt'), getTranslations('kopf')]);
  const texte: WerkstattTexte = {
    wand: t('wand'),
    bedienung: t('bedienung'),
    farbe: t('farbe'),
    glasuren: Object.fromEntries(GLASUREN.map((g) => [g, t(`glasuren.${g}`)])) as Record<Glasur, string>,
    arten: { stern: t('arten.stern'), kern: t('arten.kern'), feld: t('arten.feld') },
    ort: t('ort', { art: '{art}', reihe: '{reihe}', platz: '{platz}', farbe: '{farbe}' }),
    weise: t('weise'),
    weisen: { spiegeln: t('weisen.spiegeln'), einzeln: t('weisen.einzeln'), tauschen: t('weisen.tauschen') },
    weisenText: { spiegeln: t('weisenText.spiegeln'), einzeln: t('weisenText.einzeln'), tauschen: t('weisenText.tauschen') },
    form: t('form'),
    spitz: t('spitz'),
    weit: t('weit'),
    wort: t('wort'),
    wortHinweis: t('wortHinweis'),
    neu: t('neu'),
    zurueck: t('zurueck'),
    leeren: t('leeren'),
    bild: t('bild'),
    ausmalen: t('ausmalen'),
    link: t('link'),
    linkKopiert: t('linkKopiert'),
    linkFehler: t('linkFehler'),
    dateiname: t('dateiname'),
    ausmalTitel: t('ausmalTitel'),
  };
  return (
    <Seitenrahmen
      bereich="bildung"
      seite="fliesenwerkstatt"
      sprachZiel="/fliesenwerkstatt"
      pfad={[{ label: tk('bildung') }, { label: t('titel') }]}
    >
      <div className="kopf-knapp">
        <PageHeader
          wand="bildung"
          kennung={t('kennung')}
          titel={t('titel')}
          untertitel={t('untertitel')}
          bild={
            <figure className="flex flex-col gap-2 max-md:pt-2 md:gap-4">
              <Musterblatt
                id="kopfblatt"
                art="quadrat10"
                winkel={54}
                breite={300}
                bild={[520, 440]}
                grund="tuerkis"
                farben={['kobalt', 'papier', 'gold']}
                className="aspect-5/2 rounded-lg md:aspect-13/11"
              />
              <figcaption className="text-16 leading-snug font-bold text-balance md:text-18">{t('lupe')}</figcaption>
            </figure>
          }
        />
      </div>
      <section aria-label={t('wand')} className="mx-auto max-w-(--container-inhalt) px-4 pt-2 pb-abschnitt md:px-8 md:pt-14">
        <Werkstatt texte={texte} />
      </section>
      <Entstehung />
    </Seitenrahmen>
  );
}
