import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { Grusskarte, type Gruss, type KartenTexte } from '@/components/website/lichtschrift/Grusskarte';
import { HIMMEL } from '@/components/website/lichtschrift/Kartenbild';
import { Schalenband } from '@/components/website/lichtschrift/Schalenband';
import { TISCHE } from '@/components/website/lichtschrift/Schalenbild';
import { PageHeader } from '@/components/website/PageHeader';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { metadatenFuer } from '@/lib/seo/metadaten';

export const ensureStatic = 'navigation';

/**
 * Grüße in der Sprache, in der man sie verschickt; die Sprache der Seite steht zuerst. Die Kennung ist der Anker für
 * Links (`/grusskarte#kandil`).
 */
const GRUESSE: readonly Gruss[] = [
  { id: 'cuma', text: 'Hayırlı Cumalar', sprache: 'tr' },
  { id: 'kandil', text: 'Kandiliniz mübarek olsun', sprache: 'tr' },
  { id: 'ramazan', text: 'Hoş geldin Ramazan', sprache: 'tr' },
  { id: 'bayram', text: 'Bayramınız mübarek olsun', sprache: 'tr' },
  { id: 'freitag', text: 'Gesegneten Freitag', sprache: 'de' },
  { id: 'ramadan', text: 'Gesegneten Ramadan', sprache: 'de' },
  { id: 'fest', text: 'Gesegnetes Fest', sprache: 'de' },
  { id: 'eid', text: 'Eid Mubarak', sprache: 'en' },
];

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('grusskarte');
  return metadatenFuer({ pfad: '/grusskarte', titel: t('titel'), beschreibung: t('metaBeschreibung') });
}

/**
 * Grußkarte (ADR 0055): Glückwünsche zu Freitag, Kandil, Ramadan und Fest als Lichtschrift am Nachthimmel oder am Rand
 * einer Schriftschale, zum Teilen als Bild. Statisch, ohne Konto; alles geschieht im Browser.
 */
export default async function GrusskarteSeite() {
  const [t, tk, sprache] = await Promise.all([getTranslations('grusskarte'), getTranslations('kopf'), getLocale()]);
  const gruesse = GRUESSE.toSorted((a, b) => Number(b.sprache === sprache) - Number(a.sprache === sprache));
  const texte: KartenTexte = {
    vorlage: t('vorlage'),
    vorlagen: { licht: t('vorlagen.licht'), schale: t('vorlagen.schale') },
    tisch: t('tisch'),
    tische: Object.fromEntries(TISCHE.map((f) => [f, t(`tische.${f}`)])) as KartenTexte['tische'],
    gruss: t('gruss'),
    eigener: t('eigener'),
    eigenerHinweis: t('eigenerHinweis'),
    von: t('von'),
    vonHinweis: t('vonHinweis'),
    himmel: t('himmel'),
    zeiten: Object.fromEntries(HIMMEL.map((h) => [h, t(`zeiten.${h}`)])) as KartenTexte['zeiten'],
    format: t('format'),
    formate: { beitrag: t('formate.beitrag'), status: t('formate.status') },
    fliesen: t('fliesen'),
    teilen: t('teilen'),
    speichern: t('speichern'),
    dateiname: t('dateiname'),
    bild: t('bild', { text: '{text}' }),
    fehler: t('fehler'),
  };
  return (
    <Seitenrahmen
      bereich="islam"
      seite="kalender"
      sprachZiel="/grusskarte"
      pfad={[{ label: tk('islam') }, { label: tk('kalender'), ziel: '/kalender' }, { label: t('titel') }]}
    >
      <PageHeader seite="grusskarte" wand="islam" kennung={t('kennung')} titel={t('titel')} untertitel={t('untertitel')} />
      <section
        id="schale"
        aria-label={t('titel')}
        className="relative mx-auto max-w-(--container-inhalt) scroll-mt-4 px-4 pt-1 pb-abschnitt md:px-8 md:pt-14"
      >
        {/* Sprungziele der Links mit Gruß (`#kandil`): Die Karte steht im Bild, der Gruß ist gewählt */}
        {gruesse.map((g) => (
          <span key={g.id} id={g.id} aria-hidden className="absolute top-0 scroll-mt-4" />
        ))}
        <Grusskarte gruesse={gruesse} texte={texte} sprache={sprache} />
      </section>
      <Schalenband />
    </Seitenrahmen>
  );
}
