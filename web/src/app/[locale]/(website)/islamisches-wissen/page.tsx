import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/website/PageHeader';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { AktuelleHutba } from '@/components/website/dachverband/HutbaKarte';
import { Verweisliste } from '@/components/website/dachverband/Verweisliste';
import { textMitSprache } from '@/components/website/Text';
import { wissenAnzeige } from '@/components/website/wissen/anzeige';
import { SPRACH_KENNUNG } from '@/components/website/wissen/datum';
import { LesenUndUeben } from '@/components/website/wissen/LesenUndUeben';
import { WissenErklaerung } from '@/components/website/wissen/WissenErklaerung';
import { WissenInsel } from '@/components/website/wissen/WissenInsel';
import { hatText } from '@/components/website/wissen/fertig';
import { wissenTexte } from '@/components/website/wissen/texte';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { ladeWissensInhalt, ladeWissensThemen } from '@/server/queries/wissen';

export const ensureStatic = 'navigation';

/** „Mehr beim Dachverband“ (Marktstart P7): Ziele aus dem IGMG-Netzwerk in dieser Reihenfolge. */
const WISSEN_DACHVERBAND = ['freitagspredigt', 'islamSchnellErklaert', 'derIslam', 'qalam', 'umreYoldasim', 'reisen'] as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('seo.wissen');
  return metadatenFuer({ pfad: '/islamisches-wissen', titel: t('titel'), beschreibung: t('beschreibung') });
}

/**
 * Islamisches Wissen (Blatt S14, ADR 0055): die Themen mit Text als Wand voller Nischen, in jeder ein Gegenstand und der Weg zu ihm
 * (Welle 13, 20, 21), darunter zugeklappt die Themen, die noch entstehen. Dann, was schon da ist (Welle 25): der Artikel als offenes Buch,
 * die Videos und „Zum Lesen und Üben“ mit den Wegen zu Koran, Hadith, Elifbe, Wissenskurs und Zehn Fragen; Suche und Reiter kommen erst
 * ab fünf Einträgen. Als Bruch die Freitagspredigt auf Tiefgrün mit der Erklärung zum Freitagsgebet, zuletzt „Mehr beim Dachverband“. Themen kommen aus der Tabelle wissen_thema, Artikel, Videos und Experten
 * aus dem Seiteninhalt „wissen“. Die Seite ist vollständig statisch (K-01, keine Cookies, kein Datum im Render); nur
 * `WissenInhalte` sucht und wechselt die Reiter im Browser (K-12). Videos mit YouTube-ID erscheinen nur als Link; ohne ID und
 * überall, wo noch ein Platzhalter der Gemeinde „[…]“ steht, entfällt der Eintrag bzw. die Angabe (`wissenAnzeige`).
 */
export default async function IslamischesWissenSeite() {
  const sprache = (await getLocale()) as Locale;
  const t = await getTranslations('wissen');
  const [themen, inhalt] = await Promise.all([ladeWissensThemen(), ladeWissensInhalt()]);
  const anzeige = wissenAnzeige(inhalt, sprache, {
    vorschau: (titel) => t('videos.vorschau', { titel }),
    youtube: t('videos.youtube'),
  });

  return (
    <Seitenrahmen bereich="islam" seite="islamisches-wissen" sprachZiel="/islamisches-wissen" pfad={[{ label: t('breadcrumb') }]}>
      {/* Ohne Kopfbogen: Gleich darunter steht die Wand mit den Nischen der Themen */}
      <PageHeader wand="islam" kennung={t('eyebrow')} titel={t('titel')} untertitel={t('untertitel')} kante="var(--color-zypresse)" />
      <WissenInsel
        sprache={SPRACH_KENNUNG[sprache]}
        texte={wissenTexte(t)}
        themen={themen.map((th) => ({
          schluessel: th.slug,
          label: textMitSprache(th.titel, sprache),
          href: pfadFuer({ pathname: '/islamisches-wissen/[thema]', params: { thema: th.slug } }, sprache),
          fertig: hatText(th, inhalt),
          // Noch nicht religiös geprüft (Schalter `website_wissen_vorschau`, ADR 0047): Marke „Entwurf“
          marke: th.entwurf ? t('entwurf.marke') : undefined,
        }))}
        artikel={anzeige.artikel}
        videos={anzeige.videos}
        experten={anzeige.experten}
      />
      <LesenUndUeben />
      {/* Freitagspredigt der IGMG vom {Datum} – nur Titel, Datum und Link, kein Auszug (G-06); daneben die Erklärung dazu */}
      <div className="bg-gruen-950 text-weiss">
        <div className="mx-auto grid max-w-(--container-inhalt) items-center gap-x-16 gap-y-10 px-4 py-abschnitt-klein md:gap-y-12 md:px-8 md:py-abschnitt lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <AktuelleHutba sprache={sprache} />
          <WissenErklaerung slug="friday-prayer" />
        </div>
      </div>
      {/* Weiterführende Angebote der IGMG – Server-Komponente, nur Links (K-12, K-14) */}
      <section
        aria-labelledby="wissen-dachverband"
        data-wissen="dachverband"
        className="mx-auto grid max-w-(--container-inhalt) gap-x-16 gap-y-5 px-4 py-abschnitt md:gap-y-8 md:px-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]"
      >
        <div className="flex flex-col gap-3 self-start md:gap-5 lg:sticky lg:top-10">
          <h2 id="wissen-dachverband" className="text-display-2 font-bold text-balance">
            {t('dachverband.titel')}
          </h2>
          <p className="max-w-text text-18 leading-normal text-pretty text-tinte-2 md:text-20 md:leading-einleitung">
            {t('dachverband.text')}
          </p>
        </div>
        <Verweisliste eintraege={WISSEN_DACHVERBAND} className="wischreihe [--wischbreite:70vw] max-md:gap-5 max-md:border-b-0" />
      </section>
    </Seitenrahmen>
  );
}
